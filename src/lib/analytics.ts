import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase, isSupabaseConfigured } from './supabase';
import { trackTikTokEvent } from './tiktokPixel';
import { trackMetaEvent } from './metaPixel';
import { referrerHostOf, shortText } from './referrerHost';
import { normalizeReferralCode } from './affiliateStats';
import type { WhatsAppPlacement } from './whatsappClicks';

const HEARTBEAT_SECONDS = 20;
const VISITOR_ID_KEY = 'albasse_visitor_id';
const REFERRAL_CODE_KEY = 'albasse_referral_code';
const REFERRAL_CODE_DAYS = 30;

export const TRAFFIC_SOURCES = [
  'TikTok',
  'Facebook',
  'Instagram',
  'Google',
  'WhatsApp',
  'Accès direct',
  'Publicité / campagne',
  'Autre',
] as const;

export type TrafficSource = (typeof TRAFFIC_SOURCES)[number];

let sessionId: string | null = null;
let elapsedSeconds = 0;
let pageViews = 1;
let heartbeatTimer: ReturnType<typeof setInterval> | null = null;
let currentUserId: string | null = null;
let currentReferrerSource: TrafficSource | null = null;
let currentVisitorId: string | null = null;
let initPromise: Promise<void> | null = null;

// Renvoie l'id de session, en la creant si besoin (independant du minutage
// de l'effet App.tsx) : evite qu'une commande passee tres vite se retrouve
// sans session_id, et donc sans attribution affilie/source.
export async function getCurrentSessionId(userId: string | null = null): Promise<string | null> {
  if (!sessionId) await initAnalyticsSession(userId);
  return sessionId;
}

export function getCurrentReferrerSource(): string | null {
  return currentReferrerSource;
}

function generateUUID(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

async function getOrCreateVisitorId(): Promise<string> {
  try {
    const existing = await AsyncStorage.getItem(VISITOR_ID_KEY);
    if (existing) return existing;
    const created = generateUUID();
    await AsyncStorage.setItem(VISITOR_ID_KEY, created);
    return created;
  } catch {
    return generateUUID();
  }
}

// Capture le code de parrainage (?ref=CODE) present dans l'URL et le memorise
// 30 jours (meme au-dela de la session en cours), pour attribuer une vente
// meme si le client revient plus tard sans le lien. Le code est nettoye (majuscules,
// sans espaces) : « amin123 » et « AMIN123 » sont le meme affilie.
async function getOrCaptureReferralCode(): Promise<string | null> {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return null;

  try {
    const params = new URLSearchParams(window.location.search);
    const refFromUrl = normalizeReferralCode(params.get('ref'));
    if (refFromUrl) {
      const expiresAt = Date.now() + REFERRAL_CODE_DAYS * 24 * 60 * 60 * 1000;
      await AsyncStorage.setItem(REFERRAL_CODE_KEY, JSON.stringify({ code: refFromUrl, expiresAt }));
      return refFromUrl;
    }

    const stored = await AsyncStorage.getItem(REFERRAL_CODE_KEY);
    if (!stored) return null;
    const parsed = JSON.parse(stored) as { code: string; expiresAt: number };
    if (Date.now() > parsed.expiresAt) {
      await AsyncStorage.removeItem(REFERRAL_CODE_KEY);
      return null;
    }
    return normalizeReferralCode(parsed.code);
  } catch {
    return null;
  }
}

function matchPlatform(text: string): TrafficSource | null {
  if (/tiktok|musically|ugc\.trill/i.test(text)) return 'TikTok';
  if (/facebook|fb\.com|instagram\.com\/.*fbclid/i.test(text)) return 'Facebook';
  if (/instagram/i.test(text)) return 'Instagram';
  if (/google/i.test(text)) return 'Google';
  if (/whatsapp|wa\.me/i.test(text)) return 'WhatsApp';
  return null;
}

// Le nom court que Meta met dans le lien de la publicité (utm_source) : fb = Facebook, an = Audience Network, msg = Messenger, ig = Instagram.
// Cherché sur le mot entier : « fb » seul ne doit pas reconnaître n'importe quel texte.
function matchUtmSource(utmSource: string): TrafficSource | null {
  const value = utmSource.trim();
  if (/^(fb|facebook|an|msg|meta)$/i.test(value)) return 'Facebook';
  if (/^(ig|instagram)$/i.test(value)) return 'Instagram';
  if (/^(wa|whatsapp)$/i.test(value)) return 'WhatsApp';
  return matchPlatform(value);
}

interface DetectedAttribution {
  source: TrafficSource;
  utmSource: string | null;
  utmMedium: string | null;
  utmCampaign: string | null;
}

// Durée, pages vues et compte de la visite : via la fonction track_session_heartbeat (add-session-heartbeat.sql). Un visiteur anonyme ne peut
// pas modifier directement sa ligne (la lecture est réservée aux admins) : l'ancienne mise à jour ne changeait rien, sans erreur.
// Une base où le script n'est pas lancé (fonction absente) garde l'ancienne méthode.
async function sendSessionBeat(fields: { duration?: number; pageViews?: number; userId?: string }): Promise<void> {
  if (!sessionId) return;
  const { error } = await supabase.rpc('track_session_heartbeat', {
    p_session_id: sessionId,
    p_duration: fields.duration ?? null,
    p_page_views: fields.pageViews ?? null,
    p_user_id: fields.userId ?? null,
  });
  if (!error) return;
  if ((error as { code?: string }).code !== 'PGRST202') return;
  const legacy: Record<string, unknown> = {};
  if (fields.duration !== undefined) {
    legacy.duration_seconds = fields.duration;
    legacy.last_seen_at = new Date().toISOString();
  }
  if (fields.pageViews !== undefined) legacy.page_views = fields.pageViews;
  if (fields.userId !== undefined) legacy.user_id = fields.userId;
  if (Object.keys(legacy).length > 0) await supabase.from('visitor_sessions').update(legacy).eq('id', sessionId);
}

// une base où add-source-report.sql n'est pas encore lancé ne connaît pas les nouvelles colonnes : on réessaie alors sans elles
const missingColumn = (error: { code?: string; message?: string } | null, names: string[]): boolean =>
  !!error && (error.code === 'PGRST204' || names.some((n) => (error.message ?? '').includes(n)));

function detectAttribution(): DetectedAttribution {
  if (Platform.OS !== 'web' || typeof document === 'undefined') {
    return { source: 'Autre', utmSource: null, utmMedium: null, utmCampaign: null };
  }

  try {
    const params = new URLSearchParams(window.location.search);
    const utmSource = params.get('utm_source');
    const utmMedium = params.get('utm_medium');
    const utmCampaign = params.get('utm_campaign');

    // Trafic explicitement identifie comme publicite/campagne payante.
    // Une publicité Facebook, Instagram ou WhatsApp compte dans « Facebook » / « Instagram » / « WhatsApp » (le détail par campagne garde utm_medium = paid) ;
    // les autres publicités restent dans « Publicité / campagne ».
    if (utmMedium && /paid|cpc|ads?|sponsor/i.test(utmMedium)) {
      const platform = utmSource ? matchUtmSource(utmSource) : null;
      return { source: platform === 'Facebook' || platform === 'Instagram' || platform === 'WhatsApp' ? platform : 'Publicité / campagne', utmSource, utmMedium, utmCampaign };
    }

    if (utmSource) {
      const platform = matchUtmSource(utmSource);
      return { source: platform ?? 'Autre', utmSource, utmMedium, utmCampaign };
    }

    const ref = document.referrer;
    if (!ref) return { source: 'Accès direct', utmSource: null, utmMedium: null, utmCampaign: null };

    const platform = matchPlatform(ref);
    if (platform) return { source: platform, utmSource: null, utmMedium: null, utmCampaign: null };

    return { source: 'Autre', utmSource: null, utmMedium: null, utmCampaign: null };
  } catch {
    return { source: 'Accès direct', utmSource: null, utmMedium: null, utmCampaign: null };
  }
}

export function initAnalyticsSession(userId: string | null): Promise<void> {
  if (!isSupabaseConfigured || sessionId) return Promise.resolve();
  if (initPromise) return initPromise;

  initPromise = (async () => {
    currentUserId = userId;
    currentVisitorId = await getOrCreateVisitorId();

    const attribution = detectAttribution();
    currentReferrerSource = attribution.source;
    const referralCode = await getOrCaptureReferralCode();

    // L'id est genere cote client (et non via .select() apres insert) car la
    // lecture de visitor_sessions est reservee aux admins par RLS : une
    // visiteuse normale ne pourrait pas relire la ligne qu'elle vient de creer.
    const newSessionId = generateUUID();
    const base = {
      id: newSessionId,
      user_id: userId,
      visitor_id: currentVisitorId,
      referrer_source: attribution.source,
      utm_medium: attribution.utmMedium,
      utm_campaign: attribution.utmCampaign,
      referral_code: referralCode,
    };
    const extra = {
      referrer_host: Platform.OS === 'web' && typeof document !== 'undefined' ? referrerHostOf(document.referrer) : null,
      utm_source: shortText(attribution.utmSource),
    };
    let { error } = await supabase.from('visitor_sessions').insert({ ...base, ...extra });
    if (missingColumn(error, ['referrer_host', 'utm_source'])) ({ error } = await supabase.from('visitor_sessions').insert(base));

    if (error) {
      console.error('Erreur creation session visiteur:', error);
      return;
    }
    sessionId = newSessionId;
    elapsedSeconds = 0;
    pageViews = 1;

    heartbeatTimer = setInterval(async () => {
      if (!sessionId) return;
      elapsedSeconds += HEARTBEAT_SECONDS;
      await sendSessionBeat({ duration: elapsedSeconds });
    }, HEARTBEAT_SECONDS * 1000);
  })();

  return initPromise;
}

export async function attachUserToSession(userId: string) {
  currentUserId = userId;
  if (!isSupabaseConfigured || !sessionId) return;
  await sendSessionBeat({ userId });
}

export async function trackPageView() {
  if (!isSupabaseConfigured || !sessionId) return;
  pageViews += 1;
  await sendSessionBeat({ pageViews });
}

export async function trackProductView(productId: string) {
  trackTikTokEvent('ViewContent', { content_id: productId, content_type: 'product' });
  trackMetaEvent('ViewContent', { content_ids: [productId], content_type: 'product' });
  if (!isSupabaseConfigured) return;
  await supabase.from('product_views').insert({
    session_id: sessionId,
    user_id: currentUserId,
    product_id: productId,
  });
}

// Le panier n'existe plus : un clic « Commander », sur le site (vers la page de commande) ou sur WhatsApp.
export async function trackAddToCart(productId: string, channel: 'site' | 'whatsapp' = 'site') {
  trackTikTokEvent('AddToCart', { content_id: productId, content_type: 'product' });
  trackMetaEvent('AddToCart', { content_ids: [productId], content_type: 'product' });
  if (!isSupabaseConfigured) return;
  const base = { session_id: sessionId, user_id: currentUserId, product_id: productId };
  const { error } = await supabase.from('cart_events').insert({ ...base, channel });
  if (missingColumn(error, ['channel'])) await supabase.from('cart_events').insert(base);
}

// Un clic sur un bouton WhatsApp du site (lib/whatsappClicks.ts, table whatsapp_clicks). À appeler SANS attendre (void …) juste avant
// d'ouvrir WhatsApp : le lien doit s'ouvrir tout de suite, sinon le navigateur du téléphone peut le bloquer. Facebook et TikTok reçoivent
// l'événement « Contact » (seulement avec l'accord cookies, comme les autres événements) : ils apprennent qui écrit à la boutique.
// Le client n'est pas noté ici : la visite (session_id) suffit pour savoir d'où il vient. Table absente (script pas lancé) : rien n'est compté.
export async function trackWhatsAppClick(placement: WhatsAppPlacement, productId?: string | null) {
  const product = productId || null;
  trackTikTokEvent('Contact', product ? { content_id: product, content_type: 'product', description: placement } : { description: placement });
  trackMetaEvent('Contact', product ? { content_name: placement, content_ids: [product], content_type: 'product' } : { content_name: placement });
  if (!isSupabaseConfigured) return;
  try {
    const sid = sessionId ?? (await getCurrentSessionId(currentUserId));
    await supabase.from('whatsapp_clicks').insert({ session_id: sid, placement, product_id: product });
  } catch {
    // le clic n'est pas compté, WhatsApp s'est ouvert quand même
  }
}

export function stopAnalyticsSession() {
  if (heartbeatTimer) clearInterval(heartbeatTimer);
  heartbeatTimer = null;
}

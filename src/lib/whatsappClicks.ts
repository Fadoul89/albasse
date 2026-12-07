// Clics sur les boutons WhatsApp du site (7 décembre 2026, demande du patron : « compte les clics WhatsApp »).
// Les clients commandent surtout par WhatsApp : sans ce compte, le site montrait « 0 commande » alors que les pubs font vendre.
// Chaque clic est noté (table whatsapp_clicks, add-whatsapp-clicks.sql) avec le bouton cliqué et, par la visite, d'où vient le client
// (Facebook, TikTok…). Le pixel Facebook et le pixel TikTok reçoivent aussi l'événement « Contact » (avec l'accord cookies du visiteur).
// Ici : des fonctions pures, sans réseau (tests/shop/whatsapp-clicks.test.ts). L'envoi est dans analytics.ts (trackWhatsAppClick).
import { isObject, num as numOrNull, text as textOrNull } from './visitStats';

const num = (v: unknown): number => Math.max(0, Math.round(numOrNull(v) ?? 0));
const text = (v: unknown): string => (textOrNull(v) ?? '').trim();

// Les boutons WhatsApp que les CLIENTS touchent pour écrire à la boutique (pas les partages « envoyer à un ami », pas l'admin).
export const WHATSAPP_PLACEMENTS = ['produit', 'bas_de_page', 'contact', 'offre', 'zara', 'hors_ville', 'menu', 'banniere'] as const;
export type WhatsAppPlacement = (typeof WHATSAPP_PLACEMENTS)[number];

export const PLACEMENT_LABELS: Record<WhatsAppPlacement, string> = {
  produit: 'Fiche article (« Commander sur WhatsApp »)',
  bas_de_page: 'Bas de page',
  contact: 'Page Contact',
  offre: "Fenêtre de l'offre",
  zara: 'Zara (assistante)',
  hors_ville: "Commande hors de N'Djamena",
  menu: 'Publicité du menu ☰',
  banniere: 'Bannière publicitaire',
};

export function isWhatsAppPlacement(value: unknown): value is WhatsAppPlacement {
  return typeof value === 'string' && (WHATSAPP_PLACEMENTS as readonly string[]).includes(value);
}

// Une adresse qui ouvre WhatsApp (une image de pub du menu ou de la bannière peut y mener) : wa.me, api.whatsapp.com, whatsapp://
export function isWhatsAppUrl(url: unknown): boolean {
  if (typeof url !== 'string') return false;
  const u = url.trim().toLowerCase();
  return /^whatsapp:\/\//.test(u) || /^(https?:\/\/)?(www\.)?(wa\.me|api\.whatsapp\.com|chat\.whatsapp\.com)(\/|\?|$)/.test(u);
}

export interface WhatsAppCount<K extends string = string> {
  key: K;
  clicks: number;
}

export interface WhatsAppProductCount {
  productId: string;
  name: string;
  clicks: number;
}

export interface WhatsAppReport {
  clicks: number;
  visitors: number;
  placements: (WhatsAppCount<WhatsAppPlacement> & { label: string })[];
  sources: WhatsAppCount[];
  products: WhatsAppProductCount[];
}

const byClicks = <T extends { clicks: number }>(a: T, b: T) => b.clicks - a.clicks;

// Le résultat de admin_whatsapp_clicks (la base compte). Illisible (script pas encore lancé, fonction refusée) : null, la page n'affiche rien.
export function parseWhatsAppReport(data: unknown): WhatsAppReport | null {
  if (!isObject(data)) return null;
  const rawPlacements = Array.isArray(data.placements) ? data.placements : null;
  const rawSources = Array.isArray(data.sources) ? data.sources : null;
  if (!rawPlacements || !rawSources) return null;

  const placements = rawPlacements
    .filter(isObject)
    .filter((p) => isWhatsAppPlacement(p.placement))
    .map((p) => ({ key: p.placement as WhatsAppPlacement, label: PLACEMENT_LABELS[p.placement as WhatsAppPlacement], clicks: num(p.clicks) }))
    .filter((p) => p.clicks > 0)
    .sort(byClicks);
  const sources = rawSources
    .filter(isObject)
    .map((s) => ({ key: text(s.source) || 'Autre', clicks: num(s.clicks) }))
    .filter((s) => s.clicks > 0)
    .sort(byClicks);
  const products = (Array.isArray(data.products) ? data.products : [])
    .filter(isObject)
    .map((p) => ({ productId: text(p.product_id), name: text(p.name) || 'Article supprimé', clicks: num(p.clicks) }))
    .filter((p) => p.productId && p.clicks > 0)
    .sort(byClicks);

  return { clicks: num(data.clicks), visitors: num(data.visitors), placements, sources, products };
}

// « 1 clic », « 12 clics »
export function clicksLabel(n: number): string {
  return `${n} clic${n > 1 ? 's' : ''}`;
}

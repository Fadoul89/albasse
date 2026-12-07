// Clics WhatsApp (7 décembre 2026) : src/lib/whatsappClicks.ts (fonctions pures), les 8 boutons WhatsApp branchés sur trackWhatsAppClick,
// et add-whatsapp-clicks.sql d'accord avec le site (mêmes boutons, droits explicites). Aucun réseau.
// Lancer : node --import ./tests/zara/register.mjs tests/shop/whatsapp-clicks.test.ts
import { readFileSync } from 'node:fs';
import {
  WHATSAPP_PLACEMENTS,
  PLACEMENT_LABELS,
  isWhatsAppPlacement,
  isWhatsAppUrl,
  parseWhatsAppReport,
  clicksLabel,
} from '../../src/lib/whatsappClicks.ts';

let ok = 0;
const check = (label: string, cond: unknown, detail?: unknown) => {
  if (cond) { ok++; console.log('OK   ', label); } else { console.log('ECHEC', label, detail === undefined ? '' : JSON.stringify(detail)); process.exitCode = 1; }
};
const read = (p: string) => readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8');

// --- adresses WhatsApp
check('wa.me avec numéro et message : WhatsApp', isWhatsAppUrl('https://wa.me/23560605151?text=Bonjour'));
check('wa.me sans https, api.whatsapp.com, whatsapp:// : WhatsApp', isWhatsAppUrl('wa.me/23560605151') && isWhatsAppUrl('https://api.whatsapp.com/send?phone=235') && isWhatsAppUrl('whatsapp://send?text=x') && isWhatsAppUrl('  HTTPS://WA.ME/235  '));
check('le site, Facebook, un faux domaine : pas WhatsApp', !isWhatsAppUrl('https://www.albasseshopping.com/produit/x') && !isWhatsAppUrl('https://facebook.com') && !isWhatsAppUrl('https://wa.me.example.com/') && !isWhatsAppUrl('https://notwa.me/235'));
check('vide ou pas du texte : pas WhatsApp', !isWhatsAppUrl('') && !isWhatsAppUrl(null) && !isWhatsAppUrl(undefined) && !isWhatsAppUrl(42));

// --- boutons
check('8 boutons, chacun avec un nom en français', WHATSAPP_PLACEMENTS.length === 8 && WHATSAPP_PLACEMENTS.every((p) => PLACEMENT_LABELS[p] && PLACEMENT_LABELS[p].length > 3));
check('isWhatsAppPlacement : les 8, rien d\'autre', WHATSAPP_PLACEMENTS.every(isWhatsAppPlacement) && !isWhatsAppPlacement('facebook') && !isWhatsAppPlacement('') && !isWhatsAppPlacement(null));
check('« 1 clic », « 12 clics », « 0 clic »', clicksLabel(1) === '1 clic' && clicksLabel(12) === '12 clics' && clicksLabel(0) === '0 clic');

// --- lecture du rapport de la base
const raw = {
  clicks: 6,
  visitors: '4',
  placements: [{ placement: 'bas_de_page', clicks: 1 }, { placement: 'produit', clicks: 2 }, { placement: 'inconnu', clicks: 9 }, { placement: 'contact', clicks: 0 }],
  sources: [{ source: 'TikTok', clicks: 1 }, { source: 'Facebook', clicks: '3' }, { source: '', clicks: 2 }],
  products: [{ product_id: 'p2', name: 'Montre luxury', clicks: 1 }, { product_id: 'p1', name: 'Sandal class 100% cuir', clicks: 2 }, { product_id: 'p3', name: null, clicks: 1 }, { product_id: null, name: 'x', clicks: 5 }],
};
const r = parseWhatsAppReport(raw);
check('rapport lu : totaux (texte numérique accepté)', r?.clicks === 6 && r?.visitors === 4, r);
check('par bouton : rangés du plus cliqué au moins cliqué, avec leur nom ; bouton inconnu et 0 clic écartés',
  JSON.stringify(r?.placements) === JSON.stringify([{ key: 'produit', label: PLACEMENT_LABELS.produit, clicks: 2 }, { key: 'bas_de_page', label: PLACEMENT_LABELS.bas_de_page, clicks: 1 }]), r?.placements);
check('par source : Facebook 3, Autre 2 (source vide), TikTok 1', JSON.stringify(r?.sources) === JSON.stringify([{ key: 'Facebook', clicks: 3 }, { key: 'Autre', clicks: 2 }, { key: 'TikTok', clicks: 1 }]), r?.sources);
check('articles : les plus demandés d\'abord ; article sans nom = « Article supprimé » ; sans identifiant écarté',
  JSON.stringify(r?.products.map((p) => [p.productId, p.name, p.clicks])) === JSON.stringify([['p1', 'Sandal class 100% cuir', 2], ['p2', 'Montre luxury', 1], ['p3', 'Article supprimé', 1]]), r?.products);
check('rapport vide (aucun clic) : 0 et listes vides', JSON.stringify(parseWhatsAppReport({ clicks: 0, visitors: 0, placements: [], sources: [], products: [] })) === JSON.stringify({ clicks: 0, visitors: 0, placements: [], sources: [], products: [] }));
check('script pas lancé ou réponse illisible : null (la page n\'affiche rien)', parseWhatsAppReport(null) === null && parseWhatsAppReport('erreur') === null && parseWhatsAppReport([]) === null && parseWhatsAppReport({ clicks: 3 }) === null);
check('nombres négatifs ou à virgule : arrondis, jamais sous 0', parseWhatsAppReport({ clicks: -2, visitors: 2.6, placements: [], sources: [] })?.clicks === 0 && parseWhatsAppReport({ clicks: -2, visitors: 2.6, placements: [], sources: [] })?.visitors === 3);

// --- les 8 boutons du site sont branchés (le compteur est appelé sans attendre, juste avant d'ouvrir WhatsApp)
const wired: [string, string, RegExp][] = [
  ['produit', 'src/screens/ProductScreen.tsx', /trackAddToCart\(product\.id, 'whatsapp'\);\s*void trackWhatsAppClick\('produit', product\.id\);/],
  ['bas_de_page', 'src/components/StoreFooter.tsx', /void trackWhatsAppClick\('bas_de_page'\);\s*Linking\.openURL\(`https:\/\/wa\.me\//],
  ['contact', 'src/screens/ContactScreen.tsx', /void trackWhatsAppClick\('contact'\);\s*Linking\.openURL\(`https:\/\/wa\.me\//],
  ['offre (bouton vert)', 'src/components/SmartPromotionPopup.tsx', /const openWhatsapp = \(\) => \{\s*void trackWhatsAppClick\('offre', promotion\.product_id\);\s*return Linking\.openURL\(whatsappUrl\);/],
  ['offre (bouton principal sans ciblage)', 'src/components/SmartPromotionPopup.tsx', /void trackWhatsAppClick\('offre', promotion\.product_id\);\s*await Linking\.openURL\(action\.url\);/],
  ['zara (bouton d\'une réponse)', 'src/components/AssistantPanel.tsx', /case 'whatsapp':[\s\S]{0,200}void trackWhatsAppClick\('zara'\);\s*Linking\.openURL\(action\.payload/],
  ['zara (bouton du haut)', 'src/components/AssistantPanel.tsx', /void trackWhatsAppClick\('zara'\);\s*Linking\.openURL\(WHATSAPP_URL\);/],
  ['hors_ville', 'src/screens/CheckoutScreen.tsx', /void trackWhatsAppClick\('hors_ville', item\.product\.id\);\s*Linking\.openURL\(\s*outsideOrderUrl\(/],
  ['menu', 'src/components/SideMenu.tsx', /if \(target\.kind === 'external' && isWhatsAppUrl\(target\.url\)\) void trackWhatsAppClick\('menu'\);/],
  ['banniere', 'src/components/SideAdBanner.tsx', /if \(isWhatsAppUrl\(item\.link\)\) void trackWhatsAppClick\('banniere'\);\s*Linking\.openURL\(item\.link!\);/],
];
for (const [name, file, re] of wired) check(`bouton « ${name} » branché (${file})`, re.test(read(file)));
const placementsUsed = new Set(wired.map(([n]) => n.split(' ')[0]));
check('chacun des 8 boutons a au moins un branchement', WHATSAPP_PLACEMENTS.every((p) => placementsUsed.has(p)), [...placementsUsed]);

// --- l'envoi (analytics.ts) : Facebook et TikTok « Contact », puis la base ; jamais de nom ni de numéro
const analytics = read('src/lib/analytics.ts');
const fn = analytics.slice(analytics.indexOf('export async function trackWhatsAppClick'), analytics.indexOf('export function stopAnalyticsSession'));
check('trackWhatsAppClick : événement « Contact » pour Facebook et TikTok', /trackMetaEvent\('Contact'/.test(fn) && /trackTikTokEvent\('Contact'/.test(fn));
check('trackWhatsAppClick : la base reçoit seulement la visite, le bouton et l\'article', /from\('whatsapp_clicks'\)\.insert\(\{ session_id: sid, placement, product_id: product \}\)/.test(fn) && !/phone|name|email|user_id/.test(fn.split('insert(')[1] ?? ''));
check('trackWhatsAppClick : une erreur ne bloque jamais WhatsApp (try/catch)', /try \{[\s\S]*\} catch \{/.test(fn));

// --- le script SQL est d'accord avec le site
const sql = read('add-whatsapp-clicks.sql');
const sqlPlacements = (sql.match(/check \(placement in \(([^)]*)\)\)/)?.[1] ?? '').split(',').map((s) => s.trim().replace(/'/g, ''));
check('SQL : exactement les 8 mêmes boutons que le site', JSON.stringify([...sqlPlacements].sort()) === JSON.stringify([...WHATSAPP_PLACEMENTS].sort()), sqlPlacements);
check('SQL : droits explicites (règle Supabase du 30 octobre 2026) : insert pour anon/authenticated, select pour authenticated',
  /grant insert on public\.whatsapp_clicks to anon, authenticated;/.test(sql) && /grant select on public\.whatsapp_clicks to authenticated;/.test(sql) && /revoke all on public\.whatsapp_clicks from anon, authenticated;/.test(sql));
check('SQL : RLS active, lecture réservée aux admins, clics datés de maintenant seulement',
  /enable row level security/.test(sql) && /for select to authenticated using \(public\.is_admin\(\)\)/.test(sql) && /created_at between now\(\) - interval '5 minutes' and now\(\) \+ interval '5 minutes'/.test(sql));
check('SQL : le rapport est réservé aux admins et fermé aux visiteurs',
  /if not public\.is_admin\(\) then\s*raise exception 'Non autorise';/.test(sql) && /revoke all on function public\.admin_whatsapp_clicks\(timestamptz, timestamptz\) from public, anon;/.test(sql) && /grant execute on function public\.admin_whatsapp_clicks\(timestamptz, timestamptz\) to authenticated;/.test(sql));
check('SQL : relançable (if not exists, drop policy if exists, create or replace)', /create table if not exists public\.whatsapp_clicks/.test(sql) && (sql.match(/drop policy if exists/g) ?? []).length === 2 && /create or replace function public\.admin_whatsapp_clicks/.test(sql));

// --- la page admin lit le rapport
const hook = read('src/hooks/useSourcePerformance.ts');
const screen = read('src/screens/admin/AdminSourcePerformanceScreen.tsx');
check('admin : la page lit admin_whatsapp_clicks sur la même période', /supabase\.rpc\('admin_whatsapp_clicks', \{ p_since: startIso, p_until: endIso \}\)/.test(hook) && /setWhatsapp\(whatsappRes\.error \? null : parseWhatsAppReport\(whatsappRes\.data\)\)/.test(hook));
check('admin : section « 💬 Clics WhatsApp » (seulement quand le script est lancé)', /\{whatsapp \? \(\s*<Section title="💬 Clics WhatsApp">/.test(screen) && /testID="whatsapp-clicks-total"/.test(screen));

console.log(`\n${ok} contrôles réussis${process.exitCode ? ' — DES CONTRÔLES ONT ÉCHOUÉ' : ''}`);

// Catalogue Facebook / Instagram : lignes CSV, marques écartées, prix barrés, et la fonction Netlify avec une fausse base (aucun réseau).
// Lancer : node --import ./tests/zara/register.mjs tests/seo/meta-catalog.test.ts
import { readFileSync } from 'node:fs';
import * as mc from '../../netlify/edge-functions/lib/metaCatalog.ts';
import catalogue from '../../netlify/edge-functions/catalogue-facebook.ts';
import { shownOldPrice } from '../../src/lib/promotions.ts';

let ok = 0;
let ko = 0;
const check = (label: string, cond: unknown, detail?: unknown) => {
  if (cond) {
    ok++;
    console.log('OK   ', label);
  } else {
    ko++;
    console.log('ECHEC', label, detail === undefined ? '' : JSON.stringify(detail));
  }
};

// petit lecteur CSV (guillemets, virgules et retours à la ligne dans les cellules)
function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; }
      else if (c === '"') quoted = false;
      else cell += c;
    } else if (c === '"') quoted = true;
    else if (c === ',') { row.push(cell); cell = ''; }
    else if (c === '\r') continue;
    else if (c === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; }
    else cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows;
}

const base = {
  id: 'p1',
  name: 'Montre KEEP MOVING',
  slug: 'montre-keep-moving',
  description: '<p>Belle montre, "acier", 3 ans de garantie.\nÉtanche.</p>',
  price: 11000,
  compare_at_price: null,
  images: ['https://res.cloudinary.com/x/image/upload/v1/a.jpg', 'https://res.cloudinary.com/x/image/upload/v1/b.jpg', 'http://insecure/c.jpg'],
  stock: 80,
  categories: { name: 'Montres' },
};

// --- une ligne ---
{
  const r = mc.toCatalogRow(base)!;
  check('ligne : identifiant = id de l’article', r.id === 'p1');
  check('ligne : lien vers la fiche du site', r.link === 'https://www.albasseshopping.com/produit/montre-keep-moving', r.link);
  check('ligne : prix en francs CFA (XAF)', r.price === '11000 XAF' && r.sale_price === '', r);
  check('ligne : en stock', r.availability === 'in stock');
  check('ligne : neuf', r.condition === 'new');
  check('ligne : 1re photo + photos https seulement', r.image_link.endsWith('/a.jpg') && r.additional_image_link === 'https://res.cloudinary.com/x/image/upload/v1/b.jpg', r);
  check('ligne : description sans balises ni retour à la ligne', !/[<>\n]/.test(r.description) && r.description.includes('Étanche'), r.description);
  check('ligne : catégorie', r.product_type === 'Montres');
  check('ligne : marque = la boutique', r.brand === 'Albasse Shopping');
}
{
  // 7 décembre 2026, 20 h 00 à N'Djamena ; promotion jusqu'au 14 décembre 23 h 59 (comme le Moccasin turkey)
  const NOW = Date.parse('2026-12-07T19:00:00Z');
  const END = '2026-12-14T22:59:00+00:00';
  const promo = { ...base, price: 9000, compare_at_price: 12000, promo_ends_at: END };
  const r = mc.toCatalogRow({ ...promo, stock: 0 }, true, NOW)!;
  check('prix barré pendant une promotion : price = ancien prix, sale_price = prix payé', r.price === '12000 XAF' && r.sale_price === '9000 XAF', r);
  check('prix barré : la promotion s\'arrête chez Meta à la même heure que sur le site', r.sale_price_effective_date === '2026-12-07T20:00+01:00/2026-12-14T23:59+01:00', r.sale_price_effective_date);
  check('stock 0 : épuisé', r.availability === 'out of stock');
  const r2 = mc.toCatalogRow({ ...base, compare_at_price: 5000, promo_ends_at: END }, true, NOW)!;
  check('ancien prix plus bas que le prix : ignoré', r2.price === '11000 XAF' && r2.sale_price === '' && r2.sale_price_effective_date === '', r2);
  const none = mc.toCatalogRow({ ...base, price: 9000, compare_at_price: 12000 }, true, NOW)!;
  check('ancien prix enregistré SANS promotion en cours : pas de promo chez Meta (le site ne la montre pas non plus)', none.price === '9000 XAF' && none.sale_price === '' && none.sale_price_effective_date === '', none);
  const after = mc.toCatalogRow(promo, true, Date.parse('2026-12-14T23:00:00Z'))!;
  check('le 15 décembre (promotion finie) : plus de promo chez Meta', after.price === '9000 XAF' && after.sale_price === '', after);
  const flash = mc.toCatalogRow({ ...base, price: 9000, compare_at_price: 12000, is_flash_sale: true, flash_sale_ends_at: '2026-12-08T19:00:00Z' }, true, NOW)!;
  check('vente flash en cours : promo jusqu\'à la fin de la vente flash', flash.sale_price === '9000 XAF' && flash.sale_price_effective_date.endsWith('/2026-12-08T20:00+01:00'), flash);
  const both = mc.toCatalogRow({ ...promo, is_flash_sale: true, flash_sale_ends_at: '2026-12-08T19:00:00Z' }, true, NOW)!;
  check('vente flash + promotion : la promo dure jusqu\'à la fin la plus tardive', both.sale_price_effective_date.endsWith('/2026-12-14T23:59+01:00'), both.sale_price_effective_date);
  const oldFlag = mc.toCatalogRow({ ...base, price: 9000, compare_at_price: 12000, is_flash_sale: true, flash_sale_ends_at: '2026-12-01T00:00:00Z' }, true, NOW)!;
  check('vente flash finie (drapeau resté allumé) : pas de promo', oldFlag.sale_price === '', oldFlag);
  const fake = mc.toCatalogRow({ ...base, price: 3000, compare_at_price: 12000, promo_ends_at: END }, true, NOW)!;
  const tiny = mc.toCatalogRow({ ...base, price: 11800, compare_at_price: 12000, promo_ends_at: END }, true, NOW)!;
  check('remise de 75 % (erreur de saisie) ou de 2 % : pas de promo, comme sur le site', fake.sale_price === '' && tiny.sale_price === '', [fake.sale_price, tiny.sale_price]);
  // la même règle que le site, sur une grille de cas (prix, anciens prix, fins de promotion, ventes flash)
  let same = 0;
  let diff: unknown = null;
  for (const price of [1000, 9000, 9500, 11400, 11500, 12000]) {
    for (const old of [null, 0, 9000, 12000, 30000]) {
      for (const promoEnds of [null, '2026-12-01T00:00:00Z', END, 'pas une date']) {
        for (const flashEnds of [null, '2026-12-01T00:00:00Z', '2026-12-08T19:00:00Z']) {
          for (const isFlash of [false, true]) {
            const p = { ...base, price, compare_at_price: old, promo_ends_at: promoEnds, flash_sale_ends_at: flashEnds, is_flash_sale: isFlash };
            const site = shownOldPrice({ price, compare_at_price: old, promo_ends_at: promoEnds, flash_sale_ends_at: flashEnds, is_flash_sale: isFlash }, NOW);
            const row = mc.toCatalogRow(p, true, NOW)!;
            const meta = row.sale_price ? Number(row.price.split(' ')[0]) : null;
            if (meta === site) same++;
            else diff ??= { price, old, promoEnds, flashEnds, isFlash, site, meta };
          }
        }
      }
    }
  }
  check(`même règle que le site (src/lib/promotions.ts) sur ${same} cas`, diff === null && same === 6 * 5 * 4 * 3 * 2, diff);
  const r3 = mc.toCatalogRow({ ...base, description: '   ' })!;
  check('sans description : le nom sert de description', r3.description === 'Montre KEEP MOVING');
}
check('sans photo : écarté', mc.toCatalogRow({ ...base, images: [] }) === null);
check('photo non https seulement : écarté', mc.toCatalogRow({ ...base, images: ['http://x/a.jpg'] }) === null);
check('prix 0 : écarté', mc.toCatalogRow({ ...base, price: 0 }) === null);
check('sans adresse (slug) : écarté', mc.toCatalogRow({ ...base, slug: '' }) === null);

// --- grandes marques ---
for (const name of ['Rolex ', 'Montre Femme Gucci ', 'Lunettes Cartier ', 'baskets Nike Air Max', "Terre d'Hermès", 'Imagination Louis Vuitton', 'Hugo Boss Bottled Unlimited', 'Sac à main ZARA', 'Sac LV', 'Patek Philippe', '❤️ Sì Passione – Giorgio Armani',
  'Boss Bottled Elixir', 'cK one', 'Jean Paul Gaultier noir', 'Kouros', 'Lalique White', 'Paco Rabanne 1 Million', 'Rado', 'Ray-Ban Clubmaster', 'Parfum SAUVAGE', 'Timberland khaki', 'Tissot montre', 'Fossil', 'Casio Edifice', 'Mocassins Clarks']) {
  check(`marque reconnue : ${name.trim()}`, mc.hasBrandName(name));
  check(`marque écartée (choix du patron, 7 décembre) : ${name.trim()}`, mc.toCatalogRow({ ...base, name }) === null);
  check(`marque gardée si on remet le réglage à « tout mettre » : ${name.trim()}`, mc.toCatalogRow({ ...base, name }, false) !== null);
}
check('montre Élégance Dorée (logo Louis Vuitton sur la photo) écartée', mc.toCatalogRow({ ...base, name: 'Montre Femme Élégance Dorée', slug: 'montre-femme-elegance-doree' }) === null);
for (const name of ['2 Thermos Isothermes ', 'AZARA MAN', 'Montre KEEP MOVING', 'Hersh 55', 'Ensemble Diorama', 'Pumpkin parfum', 'Djellaba homme à capuche',
  'Apple iMac Retina 2019', 'Samsung Galaxy M17e 5G', 'LG Smart 4K 32', 'HP Sprout All-In One', 'Maca Boost Coffee', 'Abaya élégante iPhone 18']) {
  check(`pas une marque : ${name.trim()}`, !mc.hasBrandName(name));
}

// --- noms tout en majuscules (catalogue seulement) ---
for (const [avant, apres] of [
  ['PUR ÉLÉGANCE', 'Pur Élégance'],
  ['FIORE D’ULIVO FLORENZA', 'Fiore d’Ulivo Florenza'],
  ["LUNE D'ÉTÉ PARIS", "Lune d'Été Paris"],
  ['CHAMBRE À COUCHER COMPLÈTE', 'Chambre à Coucher Complète'],
  ['MONTRE AL-HARAMAIN', 'Montre Al-Haramain'],
  ['LG 4K UHD. 55', 'LG 4K UHD. 55'],
  ['212 MEN NYC', '212 Men NYC'],
  ['NOVA M 11', 'Nova M 11'],
  ['VASELINE MEN – EXTRA HYDRATION 400 ML', 'Vaseline Men – Extra Hydration 400 ml'],
  ['💎 IMPRESSIO – LA PARFUM GALLERIA', '💎 Impressio – La Parfum Galleria'],
  ['✨ ABAYA PRESTIGE 🇷🇴', '✨ Abaya Prestige 🇷🇴'],
  ['ALFAJR الفجر', 'Alfajr الفجر'],
  ['HP SPROUT ALL-IN ONE', 'HP Sprout All-In One'],
  ['BIG XXL', 'Big XXL'],
  ['RADO', 'Rado'],
  ['Montre KEEP MOVING', 'Montre KEEP MOVING'],
  ['Mocassins Clarks', 'Mocassins Clarks'],
  ['4K', '4K'],
]) {
  check(`majuscules : « ${avant} » → « ${apres} »`, mc.fixAllCaps(avant) === apres, mc.fixAllCaps(avant));
}
check('ligne : nom en majuscules corrigé dans le catalogue', mc.toCatalogRow({ ...base, name: 'PUR ÉLÉGANCE' })!.title === 'Pur Élégance');

// --- fichier CSV complet ---
{
  const products = [
    base,
    { ...base, id: 'p2', name: 'Parfum "Nuit, d\'or"', slug: 'parfum-nuit', price: 25000, categories: null },
    { ...base, id: 'p3', name: 'Rolex', slug: 'rolex' },
    { ...base, id: 'p1', slug: 'doublon' },
  ];
  check('CSV : réglage du patron = grandes marques écartées', mc.EXCLUDE_BRAND_NAMES === true);
  const all = mc.buildCatalogCsv(products, false);
  check('CSV (tout mettre) : marque gardée, doublon écarté', all.kept === 3 && all.skipped === 1, all);
  const { csv, kept, skipped } = mc.buildCatalogCsv(products);
  const rows = parseCsv(csv);
  check('CSV : en-tête de Meta', rows[0].join(',') === mc.CATALOG_COLUMNS.join(','), rows[0]);
  check('CSV (marques écartées) : 2 articles gardés, 2 écartés (marque + doublon)', kept === 2 && skipped === 2 && rows.length === 3, { kept, skipped, n: rows.length });
  check('CSV : chaque ligne a toutes les colonnes', rows.every((r) => r.length === mc.CATALOG_COLUMNS.length), rows.map((r) => r.length));
  check('CSV : guillemets et virgules relus correctement', rows[2][1] === 'Parfum "Nuit, d\'or"', rows[2][1]);
  check('CSV : description sur une seule cellule', rows[1][2].includes('Étanche'), rows[1][2]);
  check('CSV : sans catégorie → cellule vide', rows[2][11] === '');
}

// --- fonction Netlify avec une fausse base ---
const env: Record<string, string> = { EXPO_PUBLIC_SUPABASE_URL: 'https://db.example', EXPO_PUBLIC_SUPABASE_ANON_KEY: 'anon' };
(globalThis as any).Deno = { env: { get: (k: string) => env[k] } };
let mode: 'ok' | 'down' | 'error' | 'empty' | 'big' = 'ok';
const calls: { url: string; range: string | null }[] = [];
const many = Array.from({ length: 1500 }, (_, i) => ({ ...base, id: `id${i}`, slug: `article-${i}` }));
globalThis.fetch = (async (input: any, init?: RequestInit) => {
  const url = String(input);
  const range = new Headers(init?.headers).get('range');
  calls.push({ url, range });
  if (mode === 'down') throw new Error('réseau coupé');
  if (mode === 'error') return new Response('{"message":"oups"}', { status: 500 });
  const json = (d: unknown) => new Response(JSON.stringify(d), { status: 200 });
  if (mode === 'empty') return json([]);
  if (mode === 'big') {
    const [a, b] = (range || '0-999').split('-').map(Number);
    return json(many.slice(a, b + 1));
  }
  return json([base, { ...base, id: 'p9', name: 'Gucci G', slug: 'gucci-g' }]);
}) as typeof fetch;
const ctx = { next: async () => new Response('page suivante', { status: 200 }) } as any;
const req = new Request('https://www.albasseshopping.com/catalogue-facebook.csv');

{
  mode = 'ok';
  calls.length = 0;
  const res = await catalogue(req, ctx);
  const text = await res.text();
  check('fonction : 200 + type CSV', res.status === 200 && (res.headers.get('content-type') || '').startsWith('text/csv'), res.status);
  check('fonction : articles actifs seulement, avec la catégorie', calls[0].url.includes('is_active=eq.true') && calls[0].url.includes('categories(name)'), calls[0].url);
  check('fonction : lit aussi les dates de promotion et de vente flash', ['is_flash_sale', 'flash_sale_ends_at', 'promo_ends_at'].every((c) => calls[0].url.includes(c)), calls[0].url);
  check('fonction : grandes marques écartées (choix du patron)', text.includes('montre-keep-moving') && !text.includes('gucci-g'));
  check('fonction : pas indexée par Google', res.headers.get('x-robots-tag') === 'noindex');
}
{
  mode = 'big';
  calls.length = 0;
  const res = await catalogue(req, ctx);
  const rows = parseCsv(await res.text());
  check('fonction : plus de 1000 articles lus page par page', calls.length === 2 && calls[0].range === '0-999' && calls[1].range === '1000-1999' && rows.length === 1501, { n: calls.length, rows: rows.length });
}
{
  // exactement 1000 articles : la base répond 416 (« rien après ») pour la 2e page
  mode = 'big';
  many.length = 1000;
  const saved = globalThis.fetch;
  globalThis.fetch = (async (input: any, init?: RequestInit) => {
    const range = new Headers(init?.headers).get('range');
    if (range === '1000-1999') return new Response('{"message":"Requested range not satisfiable"}', { status: 416 });
    return saved(input, init);
  }) as typeof fetch;
  const res = await catalogue(req, ctx);
  const rows = parseCsv(await res.text());
  check('fonction : exactement 1000 articles (416 à la 2e page) → catalogue complet', res.status === 200 && rows.length === 1001, { status: res.status, rows: rows.length });
  globalThis.fetch = saved;
}
for (const m of ['down', 'error', 'empty'] as const) {
  mode = m;
  const res = await catalogue(req, ctx);
  check(`fonction : base ${m} → 503 (jamais de catalogue vide qui effacerait tout chez Meta)`, res.status === 503 && res.headers.get('cache-control') === 'no-store', res.status);
}
{
  mode = 'ok';
  env.EXPO_PUBLIC_SINGLE_PAGE = 'cafe';
  const res = await catalogue(req, ctx);
  check('site page unique : pas de catalogue', res.status === 404);
  delete env.EXPO_PUBLIC_SINGLE_PAGE;
}
{
  const toml = readFileSync(new URL('../../netlify.toml', import.meta.url), 'utf8');
  const cat = toml.indexOf('path = "/catalogue-facebook.csv"');
  const nf = toml.indexOf('function = "not-found"');
  check('netlify.toml : catalogue déclaré avant la page 404', cat > 0 && nf > 0 && cat < nf, { cat, nf });
}

console.log(`\n${ok} OK, ${ko} ECHEC`);
if (ko) process.exit(1);

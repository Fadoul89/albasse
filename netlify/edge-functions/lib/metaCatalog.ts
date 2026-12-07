// Catalogue Facebook / Instagram (Meta) : la liste des articles du site au format que Meta lit (fichier CSV).
// Meta relit cette adresse chaque jour (/catalogue-facebook.csv) : prix, stock, photos et nouveaux articles suivent tout seuls.
// Aucun réseau, aucune base ici : tout est testable (tests/seo/meta-catalog.test.ts). Utilisé par netlify/edge-functions/catalogue-facebook.ts.
import { SITE_NAME, SITE_URL, cleanText, cut } from './seo.ts';

export interface CatalogProduct {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  price: number | string;
  compare_at_price?: number | string | null;
  images?: string[] | null;
  stock?: number | null;
  categories?: { name?: string | null } | null;
  // promotion en cours (ancien prix barré) : voir saleEndsAt
  is_flash_sale?: boolean | null;
  flash_sale_ends_at?: string | null;
  promo_ends_at?: string | null;
}

// Noms de grandes marques : Meta refuse les copies de marques (règle « contrefaçon ») et peut restreindre le compte publicitaire
// si le catalogue en contient trop. 6 décembre 2026 : le patron avait d'abord choisi de tout mettre ; 7 décembre 2026 : « retire la montre
// Élégance Dorée du catalogue et les autres grandes marques » → EXCLUDE_BRAND_NAMES = true. Ces articles restent en vente sur le site.
// Mode, montres, lunettes et parfums seulement : l'électronique (Apple, Samsung, LG, HP…) reste dans le catalogue.
// Le nom doit être un mot entier : « Thermos Isothermes » ou « AZARA MAN » ne sont pas visés.
export const EXCLUDE_BRAND_NAMES = true;
export const BRAND_WORDS = [
  'gucci', 'rolex', 'fendi', 'louis vuitton', 'vuitton', 'lv', 'chanel', 'dior', 'hermes', 'hermès', 'prada', 'versace', 'balenciaga', 'cartier',
  'patek', 'audemars', 'omega', 'nike', 'adidas', 'jordan', 'lacoste', 'hugo boss', 'boss', 'armani', 'zara', 'burberry', 'givenchy', 'yves saint laurent',
  'ysl', 'tom ford', 'bulgari', 'bvlgari', 'tiffany', 'hublot', 'tag heuer', 'puma', 'new balance', 'supreme', 'off-white', 'moncler', 'valentino',
  'jean paul gaultier', 'gaultier', 'ck one', 'calvin klein', 'kouros', 'lalique', 'paco rabanne', 'invictus', 'sauvage', 'creed', 'montblanc',
  'mont blanc', 'guess', 'michael kors', 'louboutin', 'rado', 'tissot', 'fossil', 'casio', 'seiko', 'longines', 'chopard', 'breitling', 'swatch',
  'ray-ban', 'rayban', 'oakley', 'timberland', 'clarks',
];

// Articles écartés à la main (adresse de la fiche) : la photo montre un logo de grande marque alors que le nom n'en parle pas.
// « Montre Femme Élégance Dorée » : logo Louis Vuitton sur le cadran (retirée à la demande du patron, 7 décembre 2026).
export const EXCLUDED_SLUGS = ['montre-femme-elegance-doree'];
const BRAND_REGEX = new RegExp(`(?<![\\p{L}\\p{N}])(?:${BRAND_WORDS.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/ /g, '\\s+')).join('|')})(?![\\p{L}\\p{N}])`, 'iu');

export function hasBrandName(name: string): boolean {
  return BRAND_REGEX.test(cleanText(name));
}

// Noms écrits tout en MAJUSCULES : Meta les met moins en avant (« Content is in uppercase »). Pour le catalogue seulement
// (le nom sur le site ne change pas), « PUR ÉLÉGANCE » devient « Pur Élégance », « FIORE D’ULIVO » devient « Fiore d’Ulivo ».
// Les noms qui ont déjà des minuscules ne sont jamais touchés.
const SMALL_WORDS = new Set(['de', 'du', 'des', 'la', 'le', 'les', 'et', 'à', 'au', 'aux', 'pour', 'en', 'sur', 'avec', 'of', 'the', 'and']);
const KEEP_UPPER = new Set(['LG', 'HP', 'TV', 'UHD', 'HD', 'XL', 'XXL', 'XXXL', 'NYC', 'USB', 'LED', 'EDP', 'EDT', 'IX', 'GPS', 'SMS']);
const UNITS: Record<string, string> = { ML: 'ml', CL: 'cl', KG: 'kg', G: 'g', MM: 'mm', CM: 'cm' };

function capitalizeWord(word: string): string {
  return word.replace(/\p{L}+/gu, (part) => part.charAt(0).toLocaleUpperCase('fr') + part.slice(1).toLocaleLowerCase('fr'));
}

function caseToken(token: string, first: boolean, previous: string): string {
  if (!/\p{Lu}/u.test(token)) return token; // chiffres, signes, emoji, arabe
  if (/\d/.test(token)) return token; // 4K, F1, 2ON2, 50000 : gardé tel quel
  if (KEEP_UPPER.has(token.replace(/[^\p{L}\p{N}]/gu, ''))) return token; // « UHD. » aussi
  if (UNITS[token] && /\d$/.test(previous)) return UNITS[token];
  const lower = token.toLocaleLowerCase('fr');
  if (!first && SMALL_WORDS.has(lower)) return lower;
  // d’Ulivo, l’Eau : la petite élision reste en minuscule
  const elision = lower.match(/^([dl])(['’])(.+)$/u);
  if (elision) return `${first ? elision[1].toUpperCase() : elision[1]}${elision[2]}${capitalizeWord(elision[3])}`;
  if (token.length === 1 && !first) return token; // « NOVA M 11 » : la lettre seule reste
  return capitalizeWord(token);
}

export function fixAllCaps(title: string): string {
  const letters = title.match(/[\p{Lu}\p{Ll}]/gu) || [];
  if (letters.length < 2 || letters.some((c) => c !== c.toLocaleUpperCase('fr'))) return title;
  const parts = title.split(/(\s+)/);
  let first = true;
  let previous = '';
  return parts
    .map((part) => {
      if (/^\s+$/.test(part) || part === '') return part;
      const out = caseToken(part, first, previous);
      // après un tiret seul (« IMPRESSIO – LA PARFUM »), le mot suivant commence comme un nouveau nom
      if (/^[–—-]$/.test(part)) first = true;
      else if (/\p{L}|\d/u.test(part)) first = false;
      previous = part;
      return out;
    })
    .join('');
}

export const CATALOG_COLUMNS = [
  'id', 'title', 'description', 'availability', 'condition', 'price', 'sale_price', 'link', 'image_link', 'additional_image_link', 'brand', 'product_type',
  'sale_price_effective_date',
] as const;

// une cellule CSV : entre guillemets si elle contient une virgule, un guillemet ou un retour à la ligne
export function csvCell(value: unknown): string {
  const s = String(value ?? '');
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

function amount(value: unknown): number {
  const n = Number(value);
  return Number.isFinite(n) ? Math.round(n) : 0;
}

// Ancien prix barré : la MÊME règle que le site (src/lib/promotions.ts, shownOldPrice ; les deux sont comparées par
// tests/seo/meta-catalog.test.ts). Seulement pendant une vente flash ou une promotion en cours, et seulement pour une vraie remise
// (5 % à 60 %). 7 décembre 2026 : avant, le catalogue montrait la promo dès qu'un ancien prix était enregistré, même après la fin de la
// promotion (le site, lui, ne l'affichait plus). Renvoie l'heure de fin de la promotion, ou null s'il n'y a pas de promotion à montrer.
const MIN_DISCOUNT_PCT = 5;
const MAX_DISCOUNT_PCT = 60;
const endTime = (iso: string | null | undefined): number => {
  const t = iso ? Date.parse(iso) : NaN;
  return Number.isFinite(t) ? t : 0;
};

export function saleEndsAt(p: CatalogProduct, now: number = Date.now()): number | null {
  const price = Number(p.price);
  const before = Number(p.compare_at_price);
  if (!Number.isFinite(price) || !Number.isFinite(before) || price <= 0 || before <= price) return null;
  const pct = (1 - price / before) * 100;
  if (pct < MIN_DISCOUNT_PCT || pct > MAX_DISCOUNT_PCT) return null;
  const ends: number[] = [];
  if (p.is_flash_sale && endTime(p.flash_sale_ends_at) > now) ends.push(endTime(p.flash_sale_ends_at));
  if (endTime(p.promo_ends_at) > now) ends.push(endTime(p.promo_ends_at));
  return ends.length ? Math.max(...ends) : null;
}

// une heure au format que Meta lit, à l'heure de N'Djamena (UTC+1, pas d'heure d'été) : « 2026-12-14T23:59+01:00 »
export function ndjamenaTime(ms: number): string {
  return `${new Date(ms + 3_600_000).toISOString().slice(0, 16)}+01:00`;
}

// seulement les vraies adresses de photo (https), sans doublon
function photos(images: unknown): string[] {
  if (!Array.isArray(images)) return [];
  const out: string[] = [];
  for (const img of images) {
    const u = String(img ?? '').trim();
    if (/^https:\/\//i.test(u) && !out.includes(u)) out.push(u);
  }
  return out;
}

export interface CatalogRow {
  id: string;
  title: string;
  description: string;
  availability: string;
  condition: string;
  price: string;
  sale_price: string;
  // « début/fin » de la promotion : Meta arrête d'afficher la promo à la fin, même avant de relire le catalogue
  sale_price_effective_date: string;
  link: string;
  image_link: string;
  additional_image_link: string;
  brand: string;
  product_type: string;
}

// Un article du site → une ligne du catalogue, ou null s'il ne peut pas y aller (sans photo, sans prix ; nom de grande marque si excludeBrands).
export function toCatalogRow(p: CatalogProduct, excludeBrands = EXCLUDE_BRAND_NAMES, now: number = Date.now()): CatalogRow | null {
  const imgs = photos(p.images);
  const price = amount(p.price);
  const title = fixAllCaps(cut(cleanText(p.name), 150));
  if (!p.id || !p.slug || !title || imgs.length === 0 || price <= 0) return null;
  if (excludeBrands && (hasBrandName(p.name) || EXCLUDED_SLUGS.includes(p.slug))) return null;
  const before = amount(p.compare_at_price);
  const saleEnd = saleEndsAt(p, now);
  const onSale = saleEnd !== null;
  const description = cut(cleanText(p.description) || title, 5000);
  return {
    id: String(p.id),
    title,
    description,
    availability: (Number(p.stock) || 0) > 0 ? 'in stock' : 'out of stock',
    condition: 'new',
    // prix barré (ancien prix) → price ; prix payé → sale_price, comme sur le site
    price: `${onSale ? before : price} XAF`,
    sale_price: onSale ? `${price} XAF` : '',
    sale_price_effective_date: saleEnd !== null ? `${ndjamenaTime(now)}/${ndjamenaTime(saleEnd)}` : '',
    link: `${SITE_URL}/produit/${encodeURIComponent(p.slug)}`,
    image_link: imgs[0],
    additional_image_link: imgs.slice(1, 4).join(','),
    brand: SITE_NAME,
    product_type: cleanText(p.categories?.name),
  };
}

export function buildCatalogCsv(products: CatalogProduct[], excludeBrands = EXCLUDE_BRAND_NAMES, now: number = Date.now()): { csv: string; kept: number; skipped: number } {
  const lines = [CATALOG_COLUMNS.join(',')];
  const seen = new Set<string>();
  let skipped = 0;
  for (const p of products) {
    const row = toCatalogRow(p, excludeBrands, now);
    if (!row || seen.has(row.id)) {
      skipped++;
      continue;
    }
    seen.add(row.id);
    lines.push(CATALOG_COLUMNS.map((c) => csvCell(row[c])).join(','));
  }
  return { csv: `${lines.join('\r\n')}\r\n`, kept: seen.size, skipped };
}

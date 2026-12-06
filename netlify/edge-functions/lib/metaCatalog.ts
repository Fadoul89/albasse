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
}

// Noms de grandes marques : Meta refuse les copies de marques (règle « contrefaçon ») et peut restreindre le compte publicitaire
// si le catalogue en contient trop. Le patron a choisi de TOUT mettre (6 décembre 2026, 52 articles concernés) : EXCLUDE_BRAND_NAMES = false.
// Pour écarter ces articles du catalogue (ils restent en vente sur le site) : passer EXCLUDE_BRAND_NAMES à true.
// Le nom doit être un mot entier : « Thermos Isothermes » ou « AZARA MAN » ne sont pas visés.
export const EXCLUDE_BRAND_NAMES = false;
export const BRAND_WORDS = [
  'gucci', 'rolex', 'fendi', 'louis vuitton', 'vuitton', 'lv', 'chanel', 'dior', 'hermes', 'hermès', 'prada', 'versace', 'balenciaga', 'cartier',
  'patek', 'audemars', 'omega', 'nike', 'adidas', 'jordan', 'lacoste', 'hugo boss', 'armani', 'zara', 'burberry', 'givenchy', 'yves saint laurent',
  'ysl', 'tom ford', 'bulgari', 'bvlgari', 'tiffany', 'hublot', 'tag heuer', 'puma', 'new balance', 'supreme', 'off-white', 'moncler', 'valentino',
];
const BRAND_REGEX = new RegExp(`(?<![\\p{L}\\p{N}])(?:${BRAND_WORDS.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/ /g, '\\s+')).join('|')})(?![\\p{L}\\p{N}])`, 'iu');

export function hasBrandName(name: string): boolean {
  return BRAND_REGEX.test(cleanText(name));
}

export const CATALOG_COLUMNS = [
  'id', 'title', 'description', 'availability', 'condition', 'price', 'sale_price', 'link', 'image_link', 'additional_image_link', 'brand', 'product_type',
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
  link: string;
  image_link: string;
  additional_image_link: string;
  brand: string;
  product_type: string;
}

// Un article du site → une ligne du catalogue, ou null s'il ne peut pas y aller (sans photo, sans prix ; nom de grande marque si excludeBrands).
export function toCatalogRow(p: CatalogProduct, excludeBrands = EXCLUDE_BRAND_NAMES): CatalogRow | null {
  const imgs = photos(p.images);
  const price = amount(p.price);
  const title = cut(cleanText(p.name), 150);
  if (!p.id || !p.slug || !title || imgs.length === 0 || price <= 0) return null;
  if (excludeBrands && hasBrandName(p.name)) return null;
  const before = amount(p.compare_at_price);
  const onSale = before > price;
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
    link: `${SITE_URL}/produit/${encodeURIComponent(p.slug)}`,
    image_link: imgs[0],
    additional_image_link: imgs.slice(1, 4).join(','),
    brand: SITE_NAME,
    product_type: cleanText(p.categories?.name),
  };
}

export function buildCatalogCsv(products: CatalogProduct[], excludeBrands = EXCLUDE_BRAND_NAMES): { csv: string; kept: number; skipped: number } {
  const lines = [CATALOG_COLUMNS.join(',')];
  const seen = new Set<string>();
  let skipped = 0;
  for (const p of products) {
    const row = toCatalogRow(p, excludeBrands);
    if (!row || seen.has(row.id)) {
      skipped++;
      continue;
    }
    seen.add(row.id);
    lines.push(CATALOG_COLUMNS.map((c) => csvCell(row[c])).join(','));
  }
  return { csv: `${lines.join('\r\n')}\r\n`, kept: seen.size, skipped };
}

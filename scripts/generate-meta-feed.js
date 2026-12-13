// Genere dist/meta-feed.csv : le flux produits pour le catalogue Meta (Facebook/Instagram).
// L'identifiant (id) est celui de la base, le meme que content_ids envoye par le pixel
// (lib/analytics.ts, lib/orders.ts), pour que les evenements correspondent au catalogue.
// A executer APRES `expo export -p web`.
const fs = require('fs');
const path = require('path');

const SITE_URL = 'https://www.albasseshopping.com';
const BRAND = 'Albasse Shopping';

function loadEnvFile(filePath) {
  if (!fs.existsSync(filePath)) return;
  fs.readFileSync(filePath, 'utf8').split('\n').forEach((line) => {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) return;
    const eq = trimmed.indexOf('=');
    if (eq === -1) return;
    const key = trimmed.slice(0, eq).trim();
    if (!(key in process.env)) process.env[key] = trimmed.slice(eq + 1).trim();
  });
}

function csvCell(value) {
  const s = String(value ?? '').replace(/\r?\n/g, ' ').trim();
  return /[",]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

// Meta signale les titres tout en majuscules.
function sentenceCase(text) {
  const t = String(text ?? '').trim();
  if (t.length > 3 && t === t.toUpperCase() && t !== t.toLowerCase()) {
    const lower = t.toLowerCase();
    return lower.charAt(0).toUpperCase() + lower.slice(1);
  }
  return t;
}

function absoluteUrl(url) {
  if (!url) return '';
  if (/^https?:\/\//i.test(url)) return url;
  return `${SITE_URL}${url.startsWith('/') ? '' : '/'}${url}`;
}

const COLUMNS = ['id', 'title', 'description', 'availability', 'condition', 'price', 'link', 'image_link', 'additional_image_link', 'brand'];

function buildFeed(products) {
  const rows = (products ?? [])
    .filter((p) => p && p.id && p.slug && p.is_active !== false && Array.isArray(p.images) && p.images.length > 0 && Number(p.price) > 0)
    .map((p) => {
      const title = sentenceCase(p.name).slice(0, 150);
      const description = sentenceCase(p.description) || title;
      return [
        p.id,
        title,
        description.slice(0, 5000),
        Number(p.stock) > 0 ? 'in stock' : 'out of stock',
        'new',
        `${Math.round(Number(p.price))} XAF`,
        `${SITE_URL}/produit/${p.slug}`,
        absoluteUrl(p.images[0]),
        p.images.slice(1, 10).map(absoluteUrl).join(','),
        BRAND,
      ].map(csvCell).join(',');
    });
  return { csv: [COLUMNS.join(','), ...rows].join('\n') + '\n', count: rows.length };
}

async function main() {
  loadEnvFile(path.join(__dirname, '..', '.env'));
  const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
  const key = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
  const distDir = path.join(__dirname, '..', 'dist');
  if (!fs.existsSync(distDir)) {
    console.error('Le dossier dist/ est introuvable. Lancez "expo export -p web" avant ce script.');
    process.exit(1);
  }
  if (!url || !key) {
    console.warn('Variables Supabase manquantes : flux Meta non généré.');
    return;
  }
  try {
    const res = await fetch(
      `${url}/rest/v1/products?select=id,name,slug,description,price,images,stock,is_active&is_active=eq.true&order=created_at.desc&limit=1000`,
      { headers: { apikey: key } }
    );
    const products = await res.json();
    if (!Array.isArray(products)) throw new Error('réponse inattendue');
    const { csv, count } = buildFeed(products);
    fs.writeFileSync(path.join(distDir, 'meta-feed.csv'), csv);
    console.log(`meta-feed.csv : ${count} produits`);
  } catch (e) {
    // Ne jamais faire echouer le deploiement pour un flux publicitaire.
    console.warn('Flux Meta non généré :', e.message);
  }
}

module.exports = { buildFeed };
if (require.main === module) main();

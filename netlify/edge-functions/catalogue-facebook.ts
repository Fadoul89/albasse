// Catalogue Facebook / Instagram (/catalogue-facebook.csv) : refait à chaque demande à partir de la base (lib/metaCatalog.ts).
// Meta relit cette adresse chaque jour. Règle de sécurité : jamais de fichier vide ou partiel. Si la base ne répond pas,
// on répond « 503, réessayez plus tard » : Meta garde alors le catalogue de la veille au lieu d'effacer tous les articles.
import type { Context } from 'https://edge.netlify.com';
import { buildCatalogCsv, type CatalogProduct } from './lib/metaCatalog.ts';

const PAGE = 1000;
const MAX = 20000;

function unavailable(): Response {
  return new Response('Catalogue momentanément indisponible', { status: 503, headers: { 'retry-after': '3600', 'cache-control': 'no-store' } });
}

async function serve(_request: Request, _context: Context): Promise<Response> {
  // site « page unique » (docs/site-cafe-separe.md) : pas de catalogue d'Albasse Shopping
  if (Deno.env.get('EXPO_PUBLIC_SINGLE_PAGE')) return new Response('Not found', { status: 404 });

  const supabaseUrl = Deno.env.get('EXPO_PUBLIC_SUPABASE_URL');
  const supabaseKey = Deno.env.get('EXPO_PUBLIC_SUPABASE_ANON_KEY');
  if (!supabaseUrl || !supabaseKey) return unavailable();

  // la base rend au plus 1000 lignes par demande : on lit page par page
  const all: CatalogProduct[] = [];
  for (let from = 0; from < MAX; from += PAGE) {
    const query = 'products?is_active=eq.true&select=id,name,slug,description,price,compare_at_price,is_flash_sale,flash_sale_ends_at,promo_ends_at,images,stock,categories(name)&order=created_at.desc,id.asc';
    const res = await fetch(`${supabaseUrl}/rest/v1/${query}`, {
      headers: { apikey: supabaseKey, range: `${from}-${from + PAGE - 1}`, 'range-unit': 'items' },
    });
    // 416 : plus rien après la page précédente (le nombre d'articles tombait pile sur un multiple de 1000)
    if (res.status === 416 && from > 0) break;
    if (!res.ok) return unavailable();
    const page = await res.json().catch(() => null);
    if (!Array.isArray(page)) return unavailable();
    all.push(...(page as CatalogProduct[]));
    if (page.length < PAGE) break;
  }

  const { csv, kept } = buildCatalogCsv(all);
  if (kept === 0) return unavailable();
  return new Response(csv, {
    headers: {
      'content-type': 'text/csv; charset=utf-8',
      'cache-control': 'public, max-age=3600',
      'x-robots-tag': 'noindex',
    },
  });
}

export default async (request: Request, context: Context): Promise<Response> => {
  try {
    return await serve(request, context);
  } catch {
    return unavailable();
  }
};

// SEO, étape 1 : textes, données structurées (JSON-LD), pages vues par Google, plan du site et robots.txt.
// Les vraies fonctions Netlify (og-preview.ts et sitemap.ts) tournent ici avec un faux Netlify et une fausse base : aucun réseau.
// Lancer : node --import ./tests/zara/register.mjs tests/seo/seo.test.ts
import { readFileSync } from 'node:fs';
import * as seo from '../../netlify/edge-functions/lib/seo.ts';
import ogPreview from '../../netlify/edge-functions/og-preview.ts';
import sitemap from '../../netlify/edge-functions/sitemap.ts';

let ok = 0;
const check = (label: string, cond: unknown, detail?: unknown) => {
  if (cond) {
    ok++;
    console.log('OK   ', label);
  } else {
    console.log('ECHEC', label, detail === undefined ? '' : JSON.stringify(detail));
    process.exitCode = 1;
  }
};

// --- textes ---
check('cleanText : balises, espaces et retours à la ligne retirés', seo.cleanText('  <b>Montre</b>\n\n  homme   sport ') === 'Montre homme sport');
check('cut : coupe au mot entier et ajoute …', seo.cut('Une très belle montre de sport pour homme avec bracelet', 30) === 'Une très belle montre de…', seo.cut('Une très belle montre de sport pour homme avec bracelet', 30));
check('cut : texte court inchangé', seo.cut('Montre', 30) === 'Montre');
check('fcfa : espace normal (pas d\'espace insécable)', seo.fcfa(15000) === '15 000 FCFA' && !/[  ]/.test(seo.fcfa(1234567)), seo.fcfa(1234567));
check('fcfa : texte « 15000.00 » accepté', seo.fcfa('15000.00') === '15 000 FCFA');

const longName = 'Ensemble survêtement homme coton premium avec capuche et poches zippées édition limitée';
const title = seo.productTitle(longName, 25000);
check('titre produit : 65 caractères au plus pour un nom long', title.length <= 65, { title, n: title.length });
check('titre produit long : nom coupé, prix et « au Tchad » gardés', /^Ensemble survêtement .*… – 25 000 FCFA au Tchad$/.test(title), title);
check('titre produit : nom court gardé en entier, avec « au Tchad » et le nom du site', seo.productTitle('Montre KEEP MOVING', 11000) === 'Montre KEEP MOVING – 11 000 FCFA au Tchad | Albasse Shopping');
check('titre produit : 65 caractères pile, le nom du site reste', seo.productTitle('Bonbon VITAMAX KINGSMAN', 16000) === 'Bonbon VITAMAX KINGSMAN – 16 000 FCFA au Tchad | Albasse Shopping');
check('titre produit : nom moyen, le nom du site est retiré avant de couper le nom', seo.productTitle('Parfum Khamrah Lattafa original', 15000) === 'Parfum Khamrah Lattafa original – 15 000 FCFA au Tchad');
check('titre produit : espaces en trop retirés', seo.productTitle('  LG   TV 45 ', 130000) === 'LG TV 45 – 130 000 FCFA au Tchad | Albasse Shopping');
for (const n of ['A', 'Télé LG 45 pouces Smart TV', longName, 'x'.repeat(120)]) {
  for (const pr of [500, 22500, 130000, 1250000]) {
    const t = seo.productTitle(n, pr);
    check(`titre produit ≤ 65 et finit par « au Tchad » ou le nom du site (${n.slice(0, 12)}, ${pr})`, t.length <= 65 && / au Tchad( \| Albasse Shopping)?$/.test(t), { t, n: t.length });
  }
}

{
  // texte de livraison ajouté à toutes les fiches : pas dans la description Google
  const block = "🚚 Livraison partout au Tchad, paiement à la livraison à N'Djamena.\n📍 Autres villes – envoi par agence de voyage :\n• Sud Voyage / STTL : toutes les villes (Moundou, Kélo, Koumra, Léré, Sarh, Abéché…)\n• Abéché : aussi Abou Aziza / Sonex";
  const short = seo.productDescription({ name: 'Ibaya', slug: 'ibaya', price: 32500, description: `Ibaya longue et ample.\n\n${block}\n\n#Tchad #NDjamena #AlbasseShopping` });
  check('description Google : le texte de l\'article, sans le bloc livraison ni les mots-dièse', short === 'Ibaya longue et ample. Prix : 32 500 FCFA. Livraison au Tchad.', short);
  const only = seo.productDescription({ name: 'Ibaya', slug: 'ibaya', price: 32500, description: `${block}\n\n#Tchad #NDjamena #AlbasseShopping` }, 'Vêtements');
  check('description Google : bloc livraison seul -> phrase de secours', only.startsWith('Achetez Ibaya (Vêtements) à 32 500 FCFA'), only);
}

const withDesc = seo.productDescription({ name: 'X', slug: 'x', price: 15000, description: '110 Degrees Emper pour homme\nParfum frais et boisé, tenue de longue durée, flacon de 100 ml.' }, 'Parfums');
check('description produit : une seule ligne, 160 caractères au plus', !/\n/.test(withDesc) && withDesc.length <= 160, withDesc);
check('description produit : prix et livraison ajoutés', /15 000 FCFA/.test(withDesc) && /Livraison au Tchad/.test(withDesc), withDesc);
const noDesc = seo.productDescription({ name: 'Sandal MS', slug: 's', price: 22500, description: '' }, 'Chaussures');
check('sans description : phrase de secours avec des faits connus seulement', noDesc === "Achetez Sandal MS (Chaussures) à 22 500 FCFA sur Albasse Shopping. Livraison au Tchad, paiement à la livraison à N'Djamena.", noDesc);
const short = seo.productDescription({ name: '110 Degrees', slug: 'x', price: 15000, description: '110 Degrees Emper pour homme' }, 'Parfum');
check('description courte mais utile : gardée, avec le prix', short === '110 Degrees Emper pour homme. Prix : 15 000 FCFA. Livraison au Tchad.', short);
check('description trop vide (< 10 caractères) : phrase de secours', /^Achetez /.test(seo.productDescription({ name: 'X', slug: 'x', price: 1000, description: 'ok' })));

// --- hashtags de description (ligne ajoutée par add-tchad-hashtags.sql) : visibles au client, absents du résumé lu par Google ---
check('withoutTrailingHashtagLine : retire la ligne de hashtags en fin de texte', seo.withoutTrailingHashtagLine('Montre élégante.\n\n#Tchad #NDjamena #AlbasseShopping') === 'Montre élégante.');
check('withoutTrailingHashtagLine : texte sans hashtags inchangé', seo.withoutTrailingHashtagLine('Montre élégante.') === 'Montre élégante.');
check('withoutTrailingHashtagLine : uniquement des hashtags (rien avant)', seo.withoutTrailingHashtagLine('#Tchad #NDjamena') === '');
const withHashtags = seo.productDescription({ name: 'Montre', slug: 'm', price: 11000, description: 'Montre de sport étanche, bracelet souple.\n\n#Tchad #NDjamena #AlbasseShopping' });
check('description produit : la ligne de hashtags n\'apparaît pas dans le résumé SEO', !/#Tchad/.test(withHashtags), withHashtags);
check('mots-clés produit : nom, catégorie, Tchad, N\'Djamena, nom du site', seo.productKeywords({ name: 'Montre KEEP MOVING', slug: 'm', price: 11000 }, 'Montres') === 'Montre KEEP MOVING, Montres, Tchad, N\'Djamena, Albasse Shopping');
check('description catégorie : nombre d\'articles écrit', /12 articles/.test(seo.categoryDescription('Montres', 12)) && /1 article,/.test(seo.categoryDescription('Montres', 1)));
check('description accueil : 160 caractères au plus', seo.homeDescription([{ name: 'Montres', slug: 'm' }, { name: 'Parfums', slug: 'p' }, { name: 'Chaussures', slug: 'c' }, { name: 'Cosmétique', slug: 'co' }, { name: 'Lunettes', slug: 'l' }, { name: 'Autre', slug: 'a' }]).length <= 160);

// --- données structurées ---
const prod = { name: 'Montre KEEP MOVING', slug: 'montre-keep-moving', description: 'Montre de sport étanche avec bracelet souple et grand cadran lisible.', price: '11000.00', images: ['https://img.example/a.jpg', 'http://insecure/b.jpg', 'https://img.example/c.jpg'], stock: 80 };
const ld: any = seo.productJsonLd(prod, { name: 'Montres', slug: 'montres' });
check('Product : type, nom, SKU', ld['@type'] === 'Product' && ld.name === 'Montre KEEP MOVING' && ld.sku === 'montre-keep-moving');
check('Product : prix en XAF sans décimales', ld.offers.priceCurrency === 'XAF' && ld.offers.price === '11000', ld.offers);
check('Product : en stock', ld.offers.availability === 'https://schema.org/InStock');
check('Product : seulement les photos https', JSON.stringify(ld.image) === JSON.stringify(['https://img.example/a.jpg', 'https://img.example/c.jpg']), ld.image);
check('Product : retours (hasMerchantReturnPolicy) : Tchad, 3 jours (72 h), lien vers « Conditions de retour »', ld.offers.hasMerchantReturnPolicy?.['@type'] === 'MerchantReturnPolicy' && ld.offers.hasMerchantReturnPolicy.applicableCountry === 'TD' && ld.offers.hasMerchantReturnPolicy.merchantReturnDays === 3 && ld.offers.hasMerchantReturnPolicy.returnPolicyCategory === 'https://schema.org/MerchantReturnFiniteReturnWindow' && ld.offers.hasMerchantReturnPolicy.merchantReturnLink === 'https://www.albasseshopping.com/conditions-de-retour', ld.offers.hasMerchantReturnPolicy);
check('Product : jamais de note, avis, marque ou code GTIN inventés', !/aggregateRating|review|brand|gtin/i.test(JSON.stringify(ld)), JSON.stringify(ld).slice(0, 300));
// message Search Console du 1er novembre 2026 : « returnMethod » et « returnFees » manquants (dans offers.hasMerchantReturnPolicy)
{
  const rp = ld.offers.hasMerchantReturnPolicy;
  check('retours : returnMethod = par colis (ReturnByMail) ET en boutique (ReturnInStore), réponse du patron « Les deux »', Array.isArray(rp.returnMethod) && rp.returnMethod.length === 2 && rp.returnMethod.includes('https://schema.org/ReturnByMail') && rp.returnMethod.includes('https://schema.org/ReturnInStore'), rp.returnMethod);
  check('retours : returnFees par défaut = frais à la charge du client (ReturnShippingFees : échange de taille), PAS « retour gratuit » en général', rp.returnFees === 'https://schema.org/ReturnShippingFees' && rp.returnFees !== 'https://schema.org/FreeReturn', rp.returnFees);
  check('retours : itemDefectReturnFees = FreeReturn SEULEMENT pour un article incorrect ou défectueux (« frais de retour à notre charge »)', rp.itemDefectReturnFees === 'https://schema.org/FreeReturn');
  check('retours : aucun montant de frais de retour inventé, aucun remboursement ni frais de restockage inventé', !('returnShippingFeesAmount' in rp) && !('refundType' in rp) && !('restockingFee' in rp), Object.keys(rp));
  check('retours : les valeurs sont des adresses schema.org connues (Google les refuse sinon)', [rp.returnFees, rp.itemDefectReturnFees, ...rp.returnMethod].every((v: string) => /^https:\/\/schema\.org\/(ReturnByMail|ReturnInStore|ReturnAtKiosk|FreeReturn|ReturnShippingFees|OriginalShippingFees|RestockingFees)$/.test(v)));
  const pageHtml = seo.productPage(prod, { name: 'Montres', slug: 'montres' });
  const page = JSON.parse((pageHtml.match(/<script type="application\/ld\+json">(.*?)<\/script>/s) ?? [])[1] ?? '{}');
  check('retours : présents dans la page envoyée à Google, ET la page « Conditions de retour » dit bien que seuls les articles incorrects ou défectueux sont à notre charge', page?.offers?.hasMerchantReturnPolicy?.itemDefectReturnFees === 'https://schema.org/FreeReturn' && /à notre charge/.test(seo.infoPage(seo.infoPageDef('/conditions-de-retour')!)) && /à la charge du client/.test(seo.infoPage(seo.infoPageDef('/conditions-de-retour')!)));
  check('page produit : balise meta "keywords" présente (nom, catégorie, Tchad)', /<meta name="keywords" content="Montre KEEP MOVING, Montres, Tchad/.test(pageHtml), pageHtml.match(/<meta name="keywords"[^>]*>/)?.[0]);
}
const sh: any = ld.offers.shippingDetails;
check('Product : livraison (shippingDetails) : Tchad, frais de 0 à 2 500 FCFA (gratuit à N\'Djamena, 2 500 ailleurs)', sh?.['@type'] === 'OfferShippingDetails' && sh.shippingDestination?.addressCountry === 'TD' && sh.shippingRate?.currency === 'XAF' && sh.shippingRate?.minValue === 0 && sh.shippingRate?.maxValue === 2500, sh);
check('Product : délai de livraison 1 à 3 jours (1 à 2 jours à N\'Djamena, 1 à 3 ailleurs), préparation comptée 0, en jours', sh?.deliveryTime?.transitTime?.minValue === 1 && sh.deliveryTime.transitTime.maxValue === 3 && sh.deliveryTime.transitTime.unitCode === 'DAY' && sh.deliveryTime.handlingTime?.maxValue === 0, sh?.deliveryTime);

check('Product : épuisé quand stock = 0', (seo.productJsonLd({ ...prod, stock: 0 }) as any).offers.availability === 'https://schema.org/OutOfStock');
check('Product : AUCUNE note ni avis (les avis du site peuvent être de démonstration)', !/aggregateRating|reviewRating|"review"|ratingValue/.test(JSON.stringify(ld)));
check('Product : adresse de l\'offre = adresse de la fiche', ld.offers.url === 'https://www.albasseshopping.com/produit/montre-keep-moving');
const bc: any = seo.breadcrumbJsonLd([{ name: 'Accueil', url: 'https://x/' }, { name: 'Montres', url: 'https://x/c' }]);
check('Fil d\'Ariane : positions 1, 2', bc.itemListElement.map((i: any) => i.position).join() === '1,2');
check('jsonLdScript : « < » ne peut pas fermer la balise', !/<\/script>.*<\/script>/s.test(seo.jsonLdScript({ name: '</script><script>alert(1)</script>' }).replace(/<script type="application\/ld\+json">/, '')) && !seo.jsonLdScript({ a: '<' }).slice(40, -9).includes('<'));

// --- faux Netlify + fausse base ---
const GOOGLEBOT = 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)';
const CHROME = 'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/120 Mobile Safari/537.36';
(globalThis as any).Deno = { env: { get: (k: string) => ({ EXPO_PUBLIC_SUPABASE_URL: 'https://db.example', EXPO_PUBLIC_SUPABASE_ANON_KEY: 'anon' } as Record<string, string>)[k] } };

const categories = [
  { id: 'c1', name: 'Montres', slug: 'montres', image_url: 'https://img.example/cat-montres.jpg' },
  { id: 'c2', name: 'Parfums & Cosmétique', slug: 'parfums', image_url: null },
];
const products = [
  { name: 'Montre KEEP MOVING', slug: 'montre-keep-moving', description: prod.description, price: 11000, images: prod.images, stock: 80, category_id: 'c1', categories: { name: 'Montres', slug: 'montres' } },
  { name: 'Eau <b>"fraîche"</b> & boisée', slug: 'eau-fraiche', description: '', price: 15000, images: ['https://img.example/e.jpg'], stock: 0, category_id: 'c2', categories: { name: 'Parfums & Cosmétique', slug: 'parfums' } },
];
let dbDown = false;
let noParentColumn = false;
const calls: string[] = [];
globalThis.fetch = (async (input: any) => {
  const u = String(input);
  calls.push(u);
  if (dbDown) throw new Error('réseau coupé');
  const json = (data: unknown) => new Response(JSON.stringify(data), { status: 200, headers: { 'content-type': 'application/json' } });
  // sous-catégories : categories?parent_id=eq.<id> ; la colonne n'existe pas avant le script add-subcategories.sql (la base répond une erreur 400)
  if (u.includes('/rest/v1/categories?parent_id=eq.')) {
    if (noParentColumn) return new Response('{"code":"42703","message":"column categories.parent_id does not exist"}', { status: 400 });
    const id = u.match(/parent_id=eq\.([^&]+)/)![1];
    return json((categories as any[]).filter((c) => c.parent_id === id).map((c) => ({ id: c.id })));
  }
  if (u.includes('/rest/v1/categories?slug=eq.')) {
    const slug = decodeURIComponent(u.match(/slug=eq\.([^&]+)/)![1]);
    return json(categories.filter((c) => c.slug === slug));
  }
  if (u.includes('/rest/v1/categories')) return json(categories);
  if (u.includes('/rest/v1/products?slug=eq.')) {
    const slug = decodeURIComponent(u.match(/slug=eq\.([^&]+)/)![1]);
    const onlyActive = u.includes('is_active=eq.true');
    return json(products.filter((p) => p.slug === slug && (!onlyActive || (p as any).is_active !== false)));
  }
  if (u.includes('/rest/v1/products?category_id=in.(')) {
    const ids = decodeURIComponent(u.match(/category_id=in\.\(([^)]+)\)/)![1]).split(',');
    return json(products.filter((p) => ids.includes(p.category_id)));
  }
  if (u.includes('/rest/v1/products?category_id=eq.')) {
    const id = u.match(/category_id=eq\.([^&]+)/)![1];
    return json(products.filter((p) => p.category_id === id));
  }
  if (u.includes('/rest/v1/products')) return json(products);
  return new Response('[]', { status: 404 });
}) as typeof fetch;

const ctx = () => {
  const state = { next: 0 };
  return {
    state,
    context: {
      next: async () => {
        state.next++;
        return new Response('<html>application</html>', { headers: { 'content-type': 'text/html' } });
      },
    } as any,
  };
};
const ask = (fn: any, path: string, ua = GOOGLEBOT) => {
  const c = ctx();
  return fn(new Request(`https://www.albasseshopping.com${path}`, { headers: { 'user-agent': ua } }), c.context).then((res: Response) => ({ res, state: c.state }));
};
const ldBlocks = (html: string): any[] => [...html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/gs)].map((m) => JSON.parse(m[1]));

(async () => {
  // visiteur normal : l'application, rien d'autre
  {
    const { res, state } = await ask(ogPreview, '/produit/montre-keep-moving', CHROME);
    check('visiteur normal : l\'application normale (context.next)', state.next === 1 && (await res.text()) === '<html>application</html>');
    check('visiteur normal : réponse non modifiée (aucun en-tête ajouté)', res.headers.get('vary') === null && calls.length === 0, { vary: res.headers.get('vary'), appels: calls.length });
  }

  // les robots des IA et les outils d'analyse reçoivent la même page lisible que Google (inspection Bunzy, 21 novembre 2026)
  {
    const AI = [
      'Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; GPTBot/1.2; +https://openai.com/gptbot)',
      'Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko); compatible; ChatGPT-User/1.0; +https://openai.com/bot',
      'Mozilla/5.0 (compatible; OAI-SearchBot/1.0; +https://openai.com/searchbot)',
      'Mozilla/5.0 (compatible; ClaudeBot/1.0; +claudebot@anthropic.com)',
      'Mozilla/5.0 (compatible; Claude-User/1.0; +Claude-User@anthropic.com)',
      'Mozilla/5.0 (compatible; PerplexityBot/1.0; +https://perplexity.ai/perplexitybot)',
      'Mozilla/5.0 (compatible; Amazonbot/0.1)',
      'CCBot/2.0 (https://commoncrawl.org/faq/)',
      'meta-externalagent/1.1 (+https://developers.facebook.com/docs/sharing/webmasters/crawler)',
      'Mozilla/5.0 (compatible; BunzyBot/1.0; +https://bunzy.io)',
      'Mozilla/5.0 (compatible; AhrefsBot/7.0; +http://ahrefs.com/robot/)',
      'Mozilla/5.0 (compatible; SemrushBot/7~bl; +http://www.semrush.com/bot.html)',
    ];
    const notBots = [
      CHROME,
      'Mozilla/5.0 (Linux; Android 11; CUBOT X30) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/119.0 Mobile Safari/537.36',
      'Mozilla/5.0 (Linux; Android 13; CUBOT_KINGKONG_9) AppleWebKit/537.36 Chrome/120 Mobile Safari/537.36',
      'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1',
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36',
      '',
    ];
    check('robots des IA et outils d\'analyse reconnus (ChatGPT, Claude, Perplexity, Amazon, Common Crawl, Meta, Bunzy, Ahrefs, Semrush)', AI.every((u) => seo.isBot(u)), AI.filter((u) => !seo.isBot(u)));
    check('vrais téléphones et ordinateurs PAS pris pour des robots (même un téléphone « CUBOT »)', notBots.every((u) => !seo.isBot(u)), notBots.filter((u) => seo.isBot(u)));
    check('les robots d\'avant restent reconnus (Google, Bing, Facebook, WhatsApp, TikTok, Telegram, Apple)', [GOOGLEBOT, 'Mozilla/5.0 (compatible; bingbot/2.0)', 'facebookexternalhit/1.1', 'WhatsApp/2.23', 'Mozilla/5.0 TikTok', 'TelegramBot (like TwitterBot)', 'Mozilla/5.0 (Macintosh) Applebot/0.1'].every((u) => seo.isBot(u)));
    calls.length = 0;
    const { res, state } = await ask(ogPreview, '/', AI[3]);
    const html = await res.text();
    check('ClaudeBot sur l\'accueil : la page lisible (titre, titre principal, liens), pas l\'application vide', state.next === 0 && res.status === 200 && /<title>Albasse Shopping – Boutique en ligne au Tchad<\/title>/.test(html) && /<h1>/.test(html) && html.includes('/categorie/montres'));
    const gpt = await ask(ogPreview, '/produit/montre-keep-moving', AI[0]);
    check('GPTBot sur une fiche produit : la page lisible du produit', gpt.state.next === 0 && /Montre KEEP MOVING/.test(await gpt.res.text()));
  }

  // accueil
  {
    calls.length = 0;
    const { res, state } = await ask(ogPreview, '/');
    const html = await res.text();
    check('accueil (Google) : page fabriquée, pas l\'application', state.next === 0 && res.status === 200);
    check('accueil : titre, description, adresse canonique', /<title>Albasse Shopping – Boutique en ligne au Tchad<\/title>/.test(html) && /<meta name="description" content="Boutique en ligne au Tchad : Montres/.test(html) && /<link rel="canonical" href="https:\/\/www\.albasseshopping\.com\/" \/>/.test(html));
    const blocks = ldBlocks(html);
    check('accueil : données structurées OnlineStore + WebSite (JSON valide)', blocks.map((b) => b['@type']).join() === 'OnlineStore,WebSite', blocks.map((b) => b['@type']));
    check('accueil : liens vers les catégories et les articles', html.includes('href="https://www.albasseshopping.com/categorie/montres"') && html.includes('href="https://www.albasseshopping.com/produit/montre-keep-moving"'));
    check('accueil : « & » écrit &amp; dans le HTML', html.includes('Parfums &amp; Cosmétique') && !html.includes('Parfums & Cosmétique<'));
    check('accueil : en-tête Vary: User-Agent', /user-agent/i.test(res.headers.get('vary') ?? ''));
  }

  // produit
  {
    const { res } = await ask(ogPreview, '/produit/montre-keep-moving');
    const html = await res.text();
    check('produit : titre avec prix', html.includes('<title>Montre KEEP MOVING – 11 000 FCFA au Tchad | Albasse Shopping</title>'));
    check('produit : canonical = adresse de la fiche', html.includes('<link rel="canonical" href="https://www.albasseshopping.com/produit/montre-keep-moving" />'));
    check('produit : photo principale pour les réseaux', html.includes('<meta property="og:image" content="https://img.example/a.jpg" />'));
    check('produit : prix et stock en méta', html.includes('product:price:amount" content="11000"') && html.includes('content="in stock"'));
    const blocks = ldBlocks(html);
    const p = blocks.find((b) => b['@type'] === 'Product');
    const b = blocks.find((x) => x['@type'] === 'BreadcrumbList');
    check('produit : données structurées Product valides', p?.offers?.price === '11000' && p?.offers?.availability === 'https://schema.org/InStock', p?.offers);
    check('produit : la page envoyée à Google contient la livraison (Tchad, 1 à 3 jours)', p?.offers?.shippingDetails?.shippingDestination?.addressCountry === 'TD' && p?.offers?.shippingDetails?.deliveryTime?.transitTime?.maxValue === 3, p?.offers?.shippingDetails);
    check('produit : la page envoyée à Google contient la politique de retour (Tchad, 3 jours)', p?.offers?.hasMerchantReturnPolicy?.applicableCountry === 'TD' && p?.offers?.hasMerchantReturnPolicy?.merchantReturnDays === 3, p?.offers?.hasMerchantReturnPolicy);
    check('produit : fil d\'Ariane Accueil › Montres › produit', b?.itemListElement?.map((i: any) => i.name).join(' > ') === 'Accueil > Montres > Montre KEEP MOVING', b);
    check('produit : pas de noindex', !/noindex/.test(html));
  }
  {
    // nom piégé : ne doit jamais casser la page ni ouvrir une balise
    const { res } = await ask(ogPreview, '/produit/eau-fraiche');
    const html = await res.text();
    check('produit piégé : balises du nom retirées, « & » et guillemets échappés dans le HTML', !html.includes('<b>') && html.includes('<h1>Eau &quot;fraîche&quot; &amp; boisée</h1>'), html.match(/<h1>.*<\/h1>/)?.[0]);
    const scripts = [...html.matchAll(/<script type="application\/ld\+json">/g)].length;
    const closes = [...html.matchAll(/<\/script>/g)].length;
    check('produit piégé : chaque balise script est bien fermée une seule fois', scripts === closes && scripts === 2, { scripts, closes });
    check('produit épuisé : OutOfStock', ldBlocks(html).find((b) => b['@type'] === 'Product')?.offers?.availability === 'https://schema.org/OutOfStock');
    check('produit sans description : description de secours (une ligne)', /Achetez .* sur Albasse Shopping/.test(html) && !/content="[^"]*\n/.test(html));
  }
  {
    const { res, state } = await ask(ogPreview, '/produit/inconnu');
    const html = await res.text();
    check('produit inconnu : réponse 404 + noindex pour Google', res.status === 404 && /noindex/.test(html) && state.next === 0, res.status);
  }

  // catégorie
  {
    const { res } = await ask(ogPreview, '/categorie/montres');
    const html = await res.text();
    check('catégorie : titre et description', html.includes('<title>Montres – achat en ligne au Tchad | Albasse Shopping</title>') && /1 article,/.test(html));
    const col = ldBlocks(html).find((b) => b['@type'] === 'CollectionPage');
    check('catégorie : liste d\'articles structurée', col?.mainEntity?.numberOfItems === 1 && col.mainEntity.itemListElement[0].url === 'https://www.albasseshopping.com/produit/montre-keep-moving', col);
    check('catégorie : photo de la catégorie en aperçu', html.includes('og:image" content="https://img.example/cat-montres.jpg"'));
  }
  {
    const { res } = await ask(ogPreview, '/categorie/inconnue');
    check('catégorie inconnue : 404', res.status === 404);
  }
  // sous-catégories : la page de la catégorie principale montre aussi les articles de ses sous-catégories
  {
    (categories as any[]).push({ id: 'c1a', name: 'Montres or', slug: 'montres-or', image_url: null, parent_id: 'c1' });
    products.push({ name: 'Montre dorée', slug: 'montre-doree', description: '', price: 30000, images: [], stock: 3, category_id: 'c1a', categories: { name: 'Montres or', slug: 'montres-or' } } as any);
    const parent = await (await ask(ogPreview, '/categorie/montres')).res.text();
    check('catégorie principale : ses articles ET ceux de sa sous-catégorie (2 articles)', /2 articles,/.test(parent) && parent.includes('/produit/montre-keep-moving') && parent.includes('/produit/montre-doree'), parent.slice(0, 300));
    const sub = await (await ask(ogPreview, '/categorie/montres-or')).res.text();
    check('sous-catégorie : sa propre page, seulement ses articles (1 article)', /1 article,/.test(sub) && sub.includes('/produit/montre-doree') && !sub.includes('/produit/montre-keep-moving'));
    noParentColumn = true;
    const before = await (await ask(ogPreview, '/categorie/montres')).res.text();
    check('avant le script SQL (pas de colonne parent_id) : la page de la catégorie marche comme avant (1 article)', /1 article,/.test(before) && before.includes('/produit/montre-keep-moving') && !before.includes('/produit/montre-doree'), before.slice(0, 200));
    noParentColumn = false;
    (categories as any[]).pop();
    products.pop();
  }

  // filet de sécurité : une erreur imprévue (ici l'environnement qui plante) renvoie la page normale
  {
    const saved = (globalThis as any).Deno;
    (globalThis as any).Deno = { env: { get: () => { throw new Error('boom'); } } };
    const a = await ask(ogPreview, '/', GOOGLEBOT);
    const b = await ask(sitemap, '/sitemap.xml', GOOGLEBOT);
    check('erreur imprévue : la page normale est servie (accueil et plan du site), jamais une erreur', a.state.next === 1 && a.res.status === 200 && b.state.next === 1 && b.res.status === 200, { a: a.state.next, b: b.state.next });
    (globalThis as any).Deno = saved;
  }

  // site « page unique » (docs/site-cafe-separe.md) : avec EXPO_PUBLIC_SINGLE_PAGE=cafe, rien d'Albasse n'est servi aux robots et la base n'est jamais lue
  {
    const saved = (globalThis as any).Deno;
    (globalThis as any).Deno = { env: { get: (k: string) => ({ EXPO_PUBLIC_SUPABASE_URL: 'https://db.example', EXPO_PUBLIC_SUPABASE_ANON_KEY: 'anon', EXPO_PUBLIC_SINGLE_PAGE: 'cafe' } as Record<string, string>)[k] } };
    const before = calls.length;
    const home = await ask(ogPreview, '/', GOOGLEBOT);
    const prod = await ask(ogPreview, '/produit/montre-keep-moving', GOOGLEBOT);
    const robots = await ask(sitemap, '/robots.txt', GOOGLEBOT);
    const map = await ask(sitemap, '/sitemap.xml', GOOGLEBOT);
    check('page unique : accueil et fiches pour les robots = la page fabriquée (neutre), pas la page d\'Albasse', home.state.next === 1 && prod.state.next === 1 && !(/Albasse/.test(await home.res.text())));
    check('page unique : robots.txt = le fichier simple fabriqué à la mise en ligne ; plan du site = 404', robots.state.next === 1 && map.res.status === 404 && map.state.next === 0, { robots: robots.state.next, map: map.res.status });
    check('page unique : la base d\'Albasse n\'est jamais lue', calls.length === before, calls.slice(before));
    (globalThis as any).Deno = saved;
  }
  {
    // le vrai site (variable absente) : exactement comme avant
    const home = await ask(ogPreview, '/', GOOGLEBOT);
    const robots = await ask(sitemap, '/robots.txt', GOOGLEBOT);
    check('vrai site (sans la variable) : accueil pour Google et robots.txt inchangés', home.state.next === 0 && /Albasse Shopping/.test(await home.res.text()) && robots.state.next === 0 && /Sitemap:/.test(await robots.res.text()));
  }

  // base injoignable : jamais d'erreur pour le robot
  {
    dbDown = true;
    const { res, state } = await ask(ogPreview, '/produit/montre-keep-moving');
    check('base coupée : le robot reçoit l\'application, pas une erreur', state.next === 1 && res.status === 200);
    const home = await ask(ogPreview, '/');
    check('base coupée : accueil pareil', home.state.next === 1);
    dbDown = false;
  }

  // autres robots utiles
  for (const ua of ['Mozilla/5.0 (compatible; bingbot/2.0)', 'Mozilla/5.0 (compatible; Google-InspectionTool/1.0)', 'facebookexternalhit/1.1', 'WhatsApp/2.23', 'Mozilla/5.0 (compatible; DuckDuckBot/1.1)']) {
    const { state } = await ask(ogPreview, '/produit/montre-keep-moving', ua);
    check(`robot reconnu : ${ua.slice(0, 40)}`, state.next === 0);
  }

  // plan du site
  {
    const { res } = await ask(sitemap, '/sitemap.xml', CHROME);
    const xml = await res.text();
    check('plan du site : type XML', /application\/xml/.test(res.headers.get('content-type') ?? ''));
    check('plan du site : pages fixes + catégories + produits', (xml.match(/<loc>/g) ?? []).length === 5 + 2 + 2, (xml.match(/<loc>/g) ?? []).length);
    check('plan du site : photos des produits', xml.includes('<image:loc>https://img.example/a.jpg</image:loc>') && xml.includes('xmlns:image='));
    check('plan du site : balises retirées, « & » et guillemets échappés dans le XML', !xml.includes('<b>') && xml.includes('<image:title>Eau &quot;fraîche&quot; &amp; boisée</image:title>'), xml.match(/<image:title>[^<]*<\/image:title>/g));
    check('plan du site : jamais d\'adresse d\'administration', !/\/admin/.test(xml));
    check('plan du site : requête sur les articles actifs seulement', calls.some((c) => c.includes('products?is_active=eq.true')));
  }
  {
    dbDown = true;
    const { state } = await ask(sitemap, '/sitemap.xml', CHROME);
    check('plan du site : base coupée → fichier de la mise en ligne (context.next)', state.next === 1);
    dbDown = false;
  }

  // robots.txt
  {
    const { res } = await ask(sitemap, '/robots.txt', CHROME);
    const txt = await res.text();
    check('robots.txt : texte, autorise le site, cache l\'administration et les comptes', /text\/plain/.test(res.headers.get('content-type') ?? '') && /Allow: \//.test(txt) && /Disallow: \/admin\//.test(txt) && /Disallow: \/connexion/.test(txt) && /Disallow: \/commande/.test(txt));
    check('robots.txt : ne cache ni les produits ni les catégories', !/Disallow: \/(produit|categorie)/.test(txt));
    check('robots.txt : adresse du plan du site', /Sitemap: https:\/\/www\.albasseshopping\.com\/sitemap\.xml/.test(txt));
  }

  // le fichier de secours de la mise en ligne a la même liste de pages privées
  {
    const script = readFileSync(new URL('../../scripts/generate-sitemap.js', import.meta.url), 'utf8');
    const block = script.match(/const PRIVATE_PATHS = \[([\s\S]*?)\];/)?.[1] ?? '';
    const fromScript = [...block.matchAll(/'([^']+)'/g)].map((m) => m[1]);
    check('fichier de secours : même liste de pages privées que le site', JSON.stringify(fromScript) === JSON.stringify(seo.PRIVATE_PATHS), { fromScript });
  }

  // la page d'accueil fabriquée par la mise en ligne : description et aperçu par défaut
  {
    const html = readFileSync(new URL('../../public/index.html', import.meta.url), 'utf8');
    const desc = (html.match(/<meta name="description" content="([^"]*)"/) || [])[1] || '';
    const title = (html.match(/<title>([^<]*)<\/title>/) || [])[1] || '';
    check('index.html : description par défaut, 70 à 165 caractères (inspection Bunzy : 213 avant)', /^Boutique en ligne au Tchad/.test(desc) && desc.length >= 70 && desc.length <= 165, desc.length);
    check('index.html : titre de 25 à 65 caractères (inspection Bunzy : 16 avant), le même que la page des robots', title === seo.homeTitle() && title.length >= 25 && title.length <= 65, title);
    check('index.html : page de secours lisible sans JavaScript (titre principal, texte, liens, place pour les catégories)',
      /<!--albasse-static-start-->[\s\S]*<h1[^>]*>Albasse Shopping : boutique en ligne au Tchad<\/h1>[\s\S]*href="\/categorie\/tous"[\s\S]*<!--albasse-static-categories-->[\s\S]*<!--albasse-static-end-->/.test(html)
      && /<div id="root"><!--albasse-static-start-->/.test(html));
    check('index.html : aperçu par défaut (og:title, og:image)', /og:title/.test(html) && /og:image" content="https:\/\/www\.albasseshopping\.com\/icon-512\.png"/.test(html));
    check('index.html : PAS de canonical (la page sert toutes les adresses)', !/rel="canonical"/.test(html));
  }

  // Google Search Console : le fichier de validation est un vrai fichier du site (public/), au contenu exact demandé par Google
  {
    const { readdirSync } = await import('node:fs');
    const files = readdirSync(new URL('../../public/', import.meta.url)).filter((f) => /^google[0-9a-f]{16}\.html$/.test(f));
    check('Search Console : un fichier de validation google<16 caractères>.html dans public/', files.length >= 1, files);
    for (const f of files) {
      const content = readFileSync(new URL(`../../public/${f}`, import.meta.url), 'utf8').trim();
      check(`Search Console : ${f} contient exactement « google-site-verification: ${f} »`, content === `google-site-verification: ${f}`, content);
    }
  }

  // --- pages d'information : leur propre titre et leur propre adresse canonique (avant : la même coquille que toutes les pages) ---
  {
    for (const [path, titre, mots] of [
      ['/contact', 'Contact | Albasse Shopping', /contact@albasseshopping\.com/],
      ['/conditions-de-retour', 'Conditions de retour | Albasse Shopping', /72 heures.*frais de retour sont à notre charge/s],
      ['/confidentialite', 'Politique de confidentialité | Albasse Shopping', /Dernière mise à jour/],
      ['/conditions-generales', 'Conditions générales | Albasse Shopping', /48 heures.*8h30 à 16h/s],
    ] as [string, string, RegExp][]) {
      const { res, state } = await ask(ogPreview, path);
      const html = await res.text();
      check(`${path} (Google) : page fabriquée avec son propre titre « ${titre} »`, state.next === 0 && res.status === 200 && html.includes(`<title>${titre}</title>`), html.slice(0, 120));
      check(`${path} : adresse canonique ${path} (pas la page d'accueil)`, html.includes(`<link rel="canonical" href="https://www.albasseshopping.com${path}" />`));
      check(`${path} : un vrai texte (h1 + paragraphes) tiré de la vraie page`, /<h1>/.test(html) && mots.test(html));
      check(`${path} : une description à elle, différente de celle de l'accueil`, !/Boutique en ligne au Tchad/.test((html.match(/<meta name="description" content="([^"]*)"/) ?? [])[1] ?? ''));
    }
    const slash = await ask(ogPreview, '/contact/');
    check('/contact/ (avec la barre finale) : la même page, la même adresse canonique sans barre', (await slash.res.text()).includes('rel="canonical" href="https://www.albasseshopping.com/contact"'));
    const visitor = await ask(ogPreview, '/contact', CHROME);
    check('visiteur normal sur /contact : l\'application normale, rien de modifié', visitor.state.next === 1 && (await visitor.res.text()) === '<html>application</html>');
    check('les 4 pages d\'information sont dans le plan du site', seo.STATIC_PAGES.includes('/contact') && seo.STATIC_PAGES.includes('/conditions-generales') && seo.STATIC_PAGES.includes('/conditions-de-retour') && seo.STATIC_PAGES.includes('/confidentialite'));
    check('la page conditions de retour ne promet pas « retour gratuit » (les frais dépendent du cas)', !/retour gratuit/i.test(seo.infoPage(seo.infoPageDef('/conditions-de-retour')!)));
  }

  // --- copies identiques (même nom, même prix) : Google reçoit UNE adresse canonique commune ---
  {
    const rows = [
      { slug: 'rado-3', name: 'Rado', price: 30000, description: 'Montre Rado dorée.', stock: 4, created_at: '2026-10-05T10:00:00Z' },
      { slug: 'rado', name: 'Rado', price: 30000, description: 'Montre   Rado dorée.', stock: 0, created_at: '2026-09-01T10:00:00Z' },
      { slug: 'rado-2', name: ' RADO ', price: 30000, description: 'montre rado dorée.', stock: 2, created_at: '2026-09-20T10:00:00Z' },
      { slug: 'rado-4', name: 'Rado', price: 50000, description: 'Montre Rado dorée.', stock: 9, created_at: '2026-10-09T10:00:00Z' },
      { slug: 'rado-5', name: 'Rado', price: 30000, description: 'Rado noire, bracelet cuir : un autre modèle.', stock: 7, created_at: '2026-08-01T10:00:00Z' },
    ];
    const same = seo.copiesOf(rows[0], rows);
    check('copies : même nom, même prix ET même description (majuscules et espaces ignorés) ; un autre prix ou une autre description n\'est PAS une copie (autre modèle)', same.map((r) => r.slug).sort().join() === 'rado,rado-2,rado-3', same.map((r) => r.slug));
    check('page principale : la plus ancienne EN STOCK (rado est épuisé : rado-2)', seo.pickCanonicalSlug(same, 'rado-3') === 'rado-2');
    check('toutes épuisées : la plus ancienne', seo.pickCanonicalSlug(same.map((r) => ({ ...r, stock: 0 })), 'rado-3') === 'rado');
    check('aucune copie connue : l\'adresse de la page elle-même', seo.pickCanonicalSlug([], 'rado-3') === 'rado-3');
    check('sans date : adresse la plus courte puis ordre alphabétique (jamais au hasard)', seo.pickCanonicalSlug([{ slug: 'b-2', stock: 1 }, { slug: 'b', stock: 1 }], 'x') === 'b');
    const kept = seo.withoutCopies(rows);
    check('plan du site : une seule adresse par groupe de copies (rado-2) ; le modèle à 50 000 et le modèle noir (autre description) restent', kept.map((r) => r.slug).sort().join() === 'rado-2,rado-4,rado-5', kept.map((r) => r.slug));
    check('plan du site : un article sans copie n\'est jamais retiré', seo.withoutCopies([{ slug: 'solo', name: 'Solo', price: 1, stock: 0 }]).length === 1);
    const xml = seo.buildSitemapXml(categories as any, rows as any);
    check('plan du site XML : rado-2, rado-4 et rado-5 présents, rado et rado-3 absents', xml.includes('/produit/rado-2<') && xml.includes('/produit/rado-4<') && xml.includes('/produit/rado-5<') && !xml.includes('/produit/rado<') && !xml.includes('/produit/rado-3<'));

    // la vraie fonction : la page d'une copie annonce la page principale
    products.push({ name: 'Rado', slug: 'rado', description: '', price: 30000, images: ['https://img.example/r.jpg'], stock: 0, category_id: 'c1', categories: { name: 'Montres', slug: 'montres' }, created_at: '2026-09-01T10:00:00Z' } as any);
    products.push({ name: 'Rado', slug: 'rado-2', description: '', price: 30000, images: ['https://img.example/r2.jpg'], stock: 2, category_id: 'c1', categories: { name: 'Montres', slug: 'montres' }, created_at: '2026-09-20T10:00:00Z' } as any);
    products.push({ name: 'Rado', slug: 'rado-5', description: 'Rado noire, bracelet cuir : un autre modèle.', price: 30000, images: ['https://img.example/r5.jpg'], stock: 7, category_id: 'c1', categories: { name: 'Montres', slug: 'montres' }, created_at: '2026-08-01T10:00:00Z' } as any);
    // le nom d'une copie peut avoir une espace en trop ou une autre casse (« AL MADJAZ » / « AL MADJAZ ») : la recherche se fait par prix, la comparaison est faite ensuite
    products.push({ name: 'Al Madjaz ', slug: 'am-3', description: 'Sandale Al Madjaz.', price: 50000, images: ['https://img.example/a3.jpg'], stock: 60, category_id: 'c1', categories: { name: 'Montres', slug: 'montres' }, created_at: '2026-10-30T10:00:00Z' } as any);
    products.push({ name: 'AL MADJAZ', slug: 'am-4', description: 'Sandale Al Madjaz.', price: 50000, images: ['https://img.example/a4.jpg'], stock: 60, category_id: 'c1', categories: { name: 'Montres', slug: 'montres' }, created_at: '2026-10-30T10:00:05Z' } as any);
    calls.length = 0;
    const am4 = await ask(ogPreview, '/produit/am-4');
    check('nom avec espace ou casse différente : la copie am-4 désigne bien la page principale am-3', (await am4.res.text()).includes('<link rel="canonical" href="https://www.albasseshopping.com/produit/am-3" />'));
    check('la recherche des copies se fait par prix (products?...price=eq.50000), pas par nom exact', calls.some((c) => /products\?is_active=eq\.true&price=eq\.50000/.test(c)) && !calls.some((c) => /name=eq\./.test(c)), calls);
    products.splice(products.findIndex((p) => p.slug === 'am-3'), 1);
    products.splice(products.findIndex((p) => p.slug === 'am-4'), 1);
    const other = await ask(ogPreview, '/produit/rado-5');
    check('même nom et même prix mais AUTRE description (autre modèle) : la page garde sa propre adresse canonique', (await other.res.text()).includes('<link rel="canonical" href="https://www.albasseshopping.com/produit/rado-5" />'));
    products.splice(products.findIndex((p) => p.slug === 'rado-5'), 1);
    const dup = await ask(ogPreview, '/produit/rado');
    const dupHtml = await dup.res.text();
    check('page d\'une copie épuisée : canonique = la page principale en stock (rado-2)', dupHtml.includes('<link rel="canonical" href="https://www.albasseshopping.com/produit/rado-2" />'), (dupHtml.match(/rel="canonical"[^>]*>/) ?? [])[0]);
    const main = await ask(ogPreview, '/produit/rado-2');
    check('la page principale se désigne elle-même', (await main.res.text()).includes('<link rel="canonical" href="https://www.albasseshopping.com/produit/rado-2" />'));
    const solo = await ask(ogPreview, '/produit/montre-keep-moving');
    check('un article sans copie : canonique = lui-même (rien ne change)', (await solo.res.text()).includes('rel="canonical" href="https://www.albasseshopping.com/produit/montre-keep-moving"'));
    check('la page d\'une copie reste lisible par Google (200, jamais 404)', dup.res.status === 200);
    products.splice(products.findIndex((p) => p.slug === 'rado-2'), 1);
    products.splice(products.findIndex((p) => p.slug === 'rado'), 1);
    dbDown = true;
    const down = await ask(ogPreview, '/produit/montre-keep-moving');
    check('base injoignable : toujours l\'application normale, jamais une erreur', down.state.next === 1 && down.res.status === 200);
    dbDown = false;
  }

  // --- article caché (désactivé dans l'administration) : Google reçoit 404, jamais la page complète « en stock » ---
  {
    products.push({ name: 'Chemise cachée', slug: 'chemise-cachee', description: '', price: 35000, images: ['https://img.example/h.jpg'], stock: 5, category_id: 'c1', categories: { name: 'Montres', slug: 'montres' }, is_active: false } as any);
    calls.length = 0;
    const hidden = await ask(ogPreview, '/produit/chemise-cachee');
    const hiddenHtml = await hidden.res.text();
    check('article caché : 404 pour Google (comme une adresse inconnue), pas la page complète', hidden.res.status === 404 && /Page introuvable/.test(hiddenHtml) && !/35 000|InStock|in stock/.test(hiddenHtml), hidden.res.status);
    check('article caché : la demande à la base contient is_active=eq.true', calls.some((c) => c.includes('products?slug=eq.chemise-cachee') && c.includes('is_active=eq.true')), calls);
    const shown = await ask(ogPreview, '/produit/montre-keep-moving');
    check('article visible : toujours la page complète (200)', shown.res.status === 200 && (await shown.res.text()).includes('<title>Montre KEEP MOVING'));
    products.splice(products.findIndex((p) => p.slug === 'chemise-cachee'), 1);
  }

  // --- anciennes adresses des catégories renommées : 301 vers la nouvelle (Google les connaissait : « Détectée, actuellement non indexée ») ---
  {
    for (const [from, to] of [['maison-mobilier', 'maison-bureau'], ['bebe-et-maternite', 'produits-pour-bebes']]) {
      const bot = await ask(ogPreview, `/categorie/${from}`);
      check(`/categorie/${from} (Google) : redirection définitive 301 vers /categorie/${to}`, bot.res.status === 301 && bot.res.headers.get('location') === `https://www.albasseshopping.com/categorie/${to}`, [bot.res.status, bot.res.headers.get('location')]);
      const human = await ask(ogPreview, `/categorie/${from}`, CHROME);
      check(`/categorie/${from} (visiteur) : la même redirection 301`, human.res.status === 301 && human.res.headers.get('location') === `https://www.albasseshopping.com/categorie/${to}`);
    }
    check('/categorie/maison-mobilier/ (barre finale) : redirigée aussi', seo.oldCategoryRedirect('/categorie/maison-mobilier/') === 'https://www.albasseshopping.com/categorie/maison-bureau');
    check('une catégorie normale ou inconnue n\'est pas redirigée', seo.oldCategoryRedirect('/categorie/montres') === null && seo.oldCategoryRedirect('/categorie/nimporte-quoi') === null && seo.oldCategoryRedirect('/produit/maison-mobilier') === null && seo.oldCategoryRedirect('/') === null);
    const normal = await ask(ogPreview, '/categorie/montres', CHROME);
    check('un visiteur sur une catégorie normale : l\'application (aucune redirection)', normal.state.next === 1 && normal.res.status === 200);
  }

  // la configuration Netlify branche bien les fonctions
  {
    const toml = readFileSync(new URL('../../netlify.toml', import.meta.url), 'utf8');
    const paths = [...toml.matchAll(/path = "([^"]+)"\s+function = "([^"]+)"/g)].map((m) => `${m[1]}=>${m[2]}`);
    check('netlify.toml : accueil, produits, catégories, pages d\'information, plan du site, robots.txt', ['/=>og-preview', '/produit/*=>og-preview', '/categorie/*=>og-preview', '/contact=>og-preview', '/conditions-de-retour=>og-preview', '/conditions-generales=>og-preview', '/confidentialite=>og-preview', '/sitemap.xml=>sitemap', '/robots.txt=>sitemap'].every((x) => paths.includes(x)), paths);
  }

  console.log(`\n${ok} vérifications réussies${process.exitCode ? ' — AVEC DES ÉCHECS' : ''}`);
})();

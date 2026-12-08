// Vraie page 404 : une adresse qui n'existe pas reçoit le CODE 404 (avant : la page d'accueil avec le code 200).
// Le visiteur voit la page « Introuvable » de l'application (écran NotFound) ; Google comprend que l'adresse n'existe pas.
// Cette fonction regarde la réponse normale du site (context.next()) et ne change QUE le code et deux en-têtes :
// fichiers, images, scripts, pages connues et réponses des autres fonctions ne sont jamais modifiés. Au moindre doute, la réponse normale est renvoyée.
import type { Context } from 'https://edge.netlify.com';
import { isGonePath, isKnownPath, looksLikeFile } from './lib/routes.ts';

// Anciennes adresses : code 410. Le visiteur voit quand même la page « Introuvable » de l'application si elle est servie,
// sinon une petite page avec un lien vers l'accueil (ex. /_next/….js, que Netlify servait avant comme la page d'accueil avec le code 200).
const GONE_PAGE =
  '<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
  '<meta name="robots" content="noindex"><title>Page supprimée | Albasse Shopping</title></head>' +
  '<body style="font-family:sans-serif;text-align:center;padding:48px 16px"><h1>Cette page n\'existe plus</h1>' +
  '<p><a href="https://www.albasseshopping.com/">Aller à l\'accueil d\'Albasse Shopping</a></p></body></html>';

function gone(request: Request, res: Response): Response {
  const isShell = res.status === 200 && (res.headers.get('content-type') ?? '').includes('text/html');
  const headers = new Headers(isShell ? res.headers : { 'content-type': 'text/html; charset=utf-8' });
  headers.set('x-robots-tag', 'noindex');
  headers.set('cache-control', 'no-store');
  const body = request.method === 'HEAD' ? null : isShell ? res.body : GONE_PAGE;
  return new Response(body, { status: 410, statusText: 'Gone', headers });
}

export default async (request: Request, context: Context): Promise<Response> => {
  const res = await context.next();
  try {
    // site « page unique » (docs/site-cafe-separe.md) : rien à faire
    if (Deno.env.get('EXPO_PUBLIC_SINGLE_PAGE')) return res;
    if (request.method !== 'GET' && request.method !== 'HEAD') return res;
    const { pathname } = new URL(request.url);
    if (isGonePath(pathname)) return gone(request, res);
    if (isKnownPath(pathname) || looksLikeFile(pathname)) return res;
    // seulement la coquille de l'application (page HTML, code 200) : une redirection, une erreur ou un fichier restent tels quels
    if (res.status !== 200 || !(res.headers.get('content-type') ?? '').includes('text/html')) return res;
    const headers = new Headers(res.headers);
    headers.set('x-robots-tag', 'noindex');
    headers.set('cache-control', 'no-store');
    return new Response(request.method === 'HEAD' ? null : res.body, { status: 404, statusText: 'Not Found', headers });
  } catch {
    return res;
  }
};

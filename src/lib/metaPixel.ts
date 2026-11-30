import { Platform } from 'react-native';
import { hasCookieConsent } from './cookieConsent';

const PIXEL_ID = '2577121352764789';

declare global {
  interface Window {
    fbq?: any;
    _fbq?: any;
  }
}

let initialized = false;

// Le pixel ne se charge qu'avec l'accord du visiteur (bandeau cookies), comme le pixel TikTok.
export function initMetaPixel() {
  if (Platform.OS !== 'web' || typeof window === 'undefined' || initialized) return;
  if (!hasCookieConsent()) return;
  initialized = true;

  const w = window as any;
  if (w.fbq) return;
  const n: any = (w.fbq = function (...args: any[]) {
    n.callMethod ? n.callMethod.apply(n, args) : n.queue.push(args);
  });
  if (!w._fbq) w._fbq = n;
  n.push = n;
  n.loaded = true;
  n.version = '2.0';
  n.queue = [];
  const t = document.createElement('script');
  t.async = true;
  t.src = 'https://connect.facebook.net/en_US/fbevents.js';
  const s = document.getElementsByTagName('script')[0];
  s.parentNode?.insertBefore(t, s);

  w.fbq('init', PIXEL_ID);
  w.fbq('track', 'PageView');
}

export function trackMetaEvent(event: string, params?: Record<string, unknown>) {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return;
  if (!hasCookieConsent()) return;
  (window as any).fbq?.('track', event, params);
}

/** Le visiteur change d'avis : plus aucun événement n'est envoyé (voir trackMetaEvent). Meta n'a pas d'API de retrait de consentement côté
 * script comme TikTok ; ne plus appeler fbq suffit puisque hasCookieConsent() redevient faux. */
export function stopMetaPixel() {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return;
  (window as any).fbq?.('consent', 'revoke');
}

import { useState } from 'react';

// Copies légères des photos (600 px de large maximum, format WebP), pour les cartes de l'accueil et des listes.
// Elles sont rangées dans le même bucket Supabase que les photos téléversées, dans le dossier « thumbs » :
//   product-images/thumbs/<nom-de-la-photo-sans-extension>.webp
// Une copie n'est jamais agrandie : une photo plus petite que 600 px reste à sa taille.
//
// Tant que le dossier « thumbs » n'est pas rempli, THUMBS_READY reste à false : le site affiche les photos d'origine.
// Passer à true seulement une fois les 796 copies envoyées dans le dossier.
export const THUMBS_READY = false;

const SUPABASE_URL = (process.env.EXPO_PUBLIC_SUPABASE_URL ?? '').replace(/\/$/, '');
const CLOUDINARY_RE = /^https:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\/(?:v\d+\/)?([^/?#]+?)\.[a-z0-9]+$/i;
const SUPABASE_PHOTO_RE = /\/storage\/v1\/object\/public\/product-images\/([^/?#]+?)\.[a-z0-9]+$/i;

export function thumbUrl(original: string): string {
  if (!THUMBS_READY || !SUPABASE_URL || !original) return original;
  const match = original.match(CLOUDINARY_RE) ?? original.match(SUPABASE_PHOTO_RE);
  if (!match) return original;
  return `${SUPABASE_URL}/storage/v1/object/public/product-images/thumbs/${match[1]}.webp`;
}

// Donne l'adresse de la copie légère ; si elle n'existe pas (erreur de chargement), revient à la photo d'origine.
export function useThumb(original: string): { uri: string; onError: () => void } {
  const [failed, setFailed] = useState(false);
  return {
    uri: failed ? original : thumbUrl(original),
    onError: () => setFailed(true),
  };
}

import { useState } from 'react';

// Photos réduites à la volée par Cloudinary pour les cartes de l'accueil et des listes :
// 600 px de large maximum, format et qualité automatiques. Rien n'est téléversé ni copié.
// Une photo hébergée ailleurs (Supabase) garde sa taille d'origine.
// Pour revenir en arrière : mettre THUMB_ENABLED à false.
export const THUMB_ENABLED = true;

const THUMB_TRANSFORM = 'w_600,f_auto,q_auto';
const CLOUDINARY_UPLOAD_RE = /^(https:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\/)([^?#]+)$/i;

export function thumbUrl(original: string): string {
  if (!THUMB_ENABLED || !original) return original;
  const match = original.match(CLOUDINARY_UPLOAD_RE);
  // on ne transforme que les adresses simples (version + nom du fichier) : pas déjà transformées, pas de dossiers
  if (!match || !/^(v\d+\/)?[^/]+$/.test(match[2])) return original;
  return `${match[1]}${THUMB_TRANSFORM}/${match[2]}`;
}

// Donne l'adresse de la version réduite ; si elle ne se charge pas, revient à la photo d'origine.
export function useThumb(original: string): { uri: string; onError: () => void } {
  const [failed, setFailed] = useState(false);
  return {
    uri: failed ? original : thumbUrl(original),
    onError: () => setFailed(true),
  };
}

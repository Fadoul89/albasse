import { useEffect } from 'react';
import { Platform } from 'react-native';

// Titre + description par page (web) : avant, seules Product/Category changeaient document.title,
// et aucune page ne touchait la balise meta description (restée celle, unique, de public/index.html
// sur les 50 pages — d'où l'alerte « description dupliquée » de l'audit SEO).
export function useWebPageMeta(title: string, description: string) {
  useEffect(() => {
    if (Platform.OS !== 'web') return undefined;

    const previousTitle = document.title;
    document.title = title;

    let meta = document.querySelector<HTMLMetaElement>('meta[name="description"]');
    const created = !meta;
    const previousContent = meta?.content;
    if (!meta) {
      meta = document.createElement('meta');
      meta.name = 'description';
      document.head.appendChild(meta);
    }
    meta.content = description;

    return () => {
      document.title = previousTitle;
      if (!meta) return;
      if (created) {
        meta.remove();
      } else if (previousContent !== undefined) {
        meta.content = previousContent;
      }
    };
  }, [title, description]);
}

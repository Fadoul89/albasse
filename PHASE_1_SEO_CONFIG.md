# ⚙️ CONFIGURATION PHASE 1 - ALBASSE SHOPPING SEO

**Statut:** 🟡 En cours  
**Date:** 12 décembre 2026  
**Deadline:** 19 décembre 2026

---

## ✅ COMPLÉTÉ

### 1. Fichiers SEO
- ✅ `/public/robots.txt` - Créé
- ✅ `/public/sitemap.xml` - Créé (statique)
- ✅ Schéma structuré (Organization + OnlineStore) - Ajouté
- ✅ Code GA4 - Framework prêt (IDs à remplir)

### 2. Métadonnées
- ✅ Title actuel: `Albasse Shopping – Boutique en ligne au Tchad`
- ✅ Description actuelle: `Boutique en ligne au Tchad : mode, chaussures, montres, parfums et plus...`
- ✅ H1 existant: `Albasse Shopping : boutique en ligne au Tchad`

---

## ⏳ À FAIRE AVANT 19 DEC

### 1. Configurer Google Analytics 4

**Étapes:**
1. Aller sur [Google Analytics](https://analytics.google.com/)
2. Créer une propriété "Albasse Shopping"
3. Copier l'ID (format: `G-XXXXXXXXXX`)
4. Remplacer dans `/public/index.html`:
   - Ligne ~27: `id=G-XXXXXXXXXX` (2 occurrences)
   - Ligne ~32: `'G-XXXXXXXXXX'`

**Code à chercher et remplacer:**
```html
<!-- AVANT -->
<script async src="https://www.googletagmanager.com/gtag/js?id=G-XXXXXXXXXX"></script>
...
gtag('config', 'G-XXXXXXXXXX',

<!-- APRÈS -->
<script async src="https://www.googletagmanager.com/gtag/js?id=G-XXXXXXXXXX"></script>
...
gtag('config', 'G-XXXXXXXXXX',
```

### 2. Configurer Google Search Console

1. Aller sur [Google Search Console](https://search.google.com/search-console/)
2. Ajouter propriété: `https://www.albasseshopping.com`
3. Vérifier propriété (DNS ou HTML file)
4. Soumettre sitemap: `https://www.albasseshopping.com/sitemap.xml`

**Checklist:**
- [ ] Propriété créée
- [ ] Vérification complétée
- [ ] Sitemap soumis
- [ ] Mobile-friendly test OK
- [ ] Pas d'erreurs de couverture

### 3. Rédiger contenu accueil (150-200 mots)

**À ajouter dans la section `#seo-static` du `public/index.html`:**

Après le H1, ajouter avant le `<nav>`:

```html
<section style="margin:12px 0;font-size:14px;line-height:1.6">
  <h2 style="color:#e7c87a;font-size:18px;margin:12px 0 8px">Bienvenue chez Albasse Shopping</h2>
  
  <p style="margin:0 0 8px">
    Depuis 2020, Albasse Shopping est la boutique en ligne de référence au Tchad. 
    Nous proposons une large sélection de produits de qualité : mode, chaussures, montres, 
    parfums, sacs et accessoires pour hommes, femmes et enfants.
  </p>
  
  <p style="margin:0 0 8px">
    <strong>Nos avantages :</strong>
  </p>
  <ul style="margin:0 0 12px;padding-left:20px">
    <li>Prix compétitifs en FCFA</li>
    <li>Livraison rapide à N'Djamena et dans les autres villes</li>
    <li>Paiement sécurisé à la livraison, Airtel Money ou Moov Money</li>
    <li>Service client réactif via WhatsApp et téléphone</li>
    <li>Garantie de satisfaction ou remboursement</li>
  </ul>
  
  <p style="margin:0">
    Explorez nos catégories, utilisez notre moteur de recherche, ou discutez avec Zara, 
    notre assistante intelligente, pour trouver exactement ce que vous cherchez.
  </p>
</section>
```

### 4. Vérifier/améliorer Alt text images

Chercher toutes les images dans `/src/` et `/public/product-images/` et vérifier:
```html
<!-- BON -->
<img src="/product.jpg" alt="Robe rouge femme taille M en coton">

<!-- MAUVAIS -->
<img src="/product.jpg" alt="product">
```

Format recommandé: `[Produit] [Couleur] [Détail clé] [Catégorie si pertinent]`

---

## 📋 Checklist complète Phase 1

### Technique (60% d'impact)
- ✅ robots.txt créé
- ✅ sitemap.xml créé  
- ✅ Schéma structuré ajouté
- ⏳ GA4 configuré (IDs à générer)
- ⏳ Google Search Console configuré
- ⏳ HTTPS vérifié (should be OK)

### Contenu (30% d'impact)
- ✅ Métadonnées OK (Title + Description)
- ⏳ Contenu accueil 150-200 mots (à rédiger)
- ⏳ H1/H2/H3 vérifiés
- ⏳ Alt text images vérifiés

### Infrastructure (10% d'impact)
- ⏳ Cache serveur configuré (Netlify)
- ⏳ Compression images (exporter sitemap avec script)

---

## 🔗 Resources & Liens

**À compléter:**
- [ ] Google Analytics ID: `G-__________`
- [ ] Google Search Console: Vérification effectuée? OUI/NON
- [ ] Meta Pixel Facebook: `__________`
- [ ] Meta tags FB/Instagram: À ajouter

**URLs de configuration:**
1. [Google Analytics Setup](https://analytics.google.com)
2. [Google Search Console](https://search.google.com/search-console/)
3. [PageSpeed Insights](https://pagespeed.web.dev/)
4. [Schema.org Validator](https://validator.schema.org/)

---

## 📊 KPIs à tracker

| Métrique | Avant | Après (19 déc) |
|----------|-------|-----------------|
| Pages indexées | - | Vérifier GSC |
| Core Web Vitals | - | "Good" |
| Impressions Google | 0 | +10% min |
| GA4 Events | 0 | Actif |

---

## Notes

**Responsables:**
- Développeur: Configuration GA4, Search Console, Alt text
- Rédacteur: Contenu accueil 150-200 mots
- SEO (Claude): Suivi et optimisation

**Blocages identifiés:**
- ⚠️ GA4 ID requis (générer dans Google Analytics)
- ⚠️ Propriété Search Console (vérification DNS/HTML)

**Prochaines étapes (Phase 2):**
- Core Web Vitals optimization
- Images compression (WebP)
- Contenu catégories/produits
- Meta Pixel Facebook

---

**Généré:** 12 décembre 2026  
**Dernière mise à jour:** À faire  
**Prochaine révision:** 19 décembre 2026

---

*Phase 1 of Albasse Shopping SEO Implementation*
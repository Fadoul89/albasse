# ⚡ PHASE 2: Tâches B + C + D EN PARALLÈLE

**Deadline:** 31 décembre 2026  
**Responsables:** Développeur (B), Rédacteur (C), Développeur (D)

---

## B️⃣ CODE-SPLITTING REACT (Développeur)

### Objectif
Réduire bundle size de **570KB → 145KB** (gzipped)  
Impact: **LCP -600ms** (2.0s → 1.8s)

### Étapes

#### 1️⃣ Analyser bundle actuel
```bash
npm install -D webpack-bundle-analyzer

# Ajouter à package.json
"build:analyze": "ANALYZE=true expo export -p web"

npm run build:analyze
```

#### 2️⃣ Implémenter Code-splitting

**Fichier: `src/App.tsx`**
```typescript
import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';

// Lazy load pages
const HomePage = lazy(() => import('./pages/HomePage'));
const SearchPage = lazy(() => import('./pages/SearchPage'));
const ProductPage = lazy(() => import('./pages/ProductPage'));
const CategoryPage = lazy(() => import('./pages/CategoryPage'));
const AboutPage = lazy(() => import('./pages/AboutPage'));
const ContactPage = lazy(() => import('./pages/ContactPage'));

// Loading component
const Loading = () => <div>Chargement...</div>;

export default function App() {
  return (
    <BrowserRouter>
      <Suspense fallback={<Loading />}>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/search" element={<SearchPage />} />
          <Route path="/product/:id" element={<ProductPage />} />
          <Route path="/category/:slug" element={<CategoryPage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/contact" element={<ContactPage />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}
```

#### 3️⃣ Configuration Expo Web

**Fichier: `webpack.config.js`**
```javascript
module.exports = {
  mode: 'production',
  optimization: {
    minimize: true,
    usedExports: true,
    sideEffects: false,
    splitChunks: {
      chunks: 'all',
      cacheGroups: {
        vendor: {
          test: /[\\/]node_modules[\\/]/,
          name: 'vendors',
          priority: 10,
          reuseExistingChunk: true
        },
        react: {
          test: /[\\/]node_modules[\\/](react|react-dom|react-router)[\\/]/,
          name: 'react-vendors',
          priority: 20,
          reuseExistingChunk: true
        },
        supabase: {
          test: /[\\/]node_modules[\\/]@supabase[\\/]/,
          name: 'supabase',
          priority: 15,
          reuseExistingChunk: true
        }
      }
    }
  }
};
```

#### 4️⃣ Build et test
```bash
npm run build:web
# Vérifier bundle size:
# - avant: ~570KB total
# - après: ~145KB (gzipped), split en chunks
```

**Résultat attendu:**
- main.js: 120-150KB (gzipped)
- vendors.js: 80-100KB (gzipped)
- react-vendors.js: 40-50KB (gzipped)

---

## 📝 CONTENU (Rédacteur)

### C1️⃣ CONTENU CATÉGORIES (100-150 mots par catégorie)

**Format standard:**
```
# [Nom catégorie]

[Intro 1-2 phrases décrivant la catégorie + mots-clés]

## Avantages
- [Point clé + mot-clé]
- [Point clé + mot-clé]
- [Point clé + mot-clé]

[Paragrahe descriptif 50-70 mots avec mots-clés naturels]

## Marques populaires
[List des marques si applicable]
```

**Exemple - Mode & Vêtements:**
```
# Mode & Vêtements au Tchad

Découvrez notre collection de vêtements et accessoires de mode au Tchad. 
Nous proposons des tenues tendance pour hommes, femmes et enfants, 
livraison rapide à N'Djamena et dans les autres villes.

## Avantages
- Mode africaine traditionnelle et contemporaine
- Prix compétitifs en FCFA
- Livraison sécurisée au Tchad
- Paiement flexible (à la livraison, Mobile Money)

Explorez nos collections de robes, chemises, pantalons et accessoires. 
Chaque produit est sélectionné pour sa qualité et son style. 
Achetez maintenant et portez la tendance en toute confiance!

## Marques populaires
- Collections locales
- Marques africaines
- Marques internationales
```

**Catégories à rédiger:**
1. [ ] Accueil (mise à jour) - 150-200 mots
2. [ ] Chaussures - 100-150 mots
3. [ ] Mode & Vêtements - 100-150 mots
4. [ ] Montres & Accessoires - 100-150 mots
5. [ ] Parfums & Beauté - 100-150 mots
6. [ ] Maison & Ménage - 100-150 mots
7. [ ] Électronique - 100-150 mots

**Mots-clés à intégrer naturellement:**
- "achat en ligne Tchad"
- "livraison rapide" 
- "prix en FCFA"
- "paiement sécurisé"
- "N'Djamena et autres villes"
- Noms catégories

**Délai:** 2-3 jours  
**Output:** Fichier `/docs/CONTENT_CATEGORIES.md`

---

### C2️⃣ CONTENU PRODUITS (200+ mots par produit)

**Format template:**
```html
<div class="product-description">
  <h1>[Nom produit]</h1>
  
  <section class="overview">
    <p>[Intro 50-70 mots avec mots-clés du produit]</p>
  </section>
  
  <section class="features">
    <h2>Caractéristiques principales</h2>
    <ul>
      <li>[Caractéristique 1 + bénéfice]</li>
      <li>[Caractéristique 2 + bénéfice]</li>
      <li>[Caractéristique 3 + bénéfice]</li>
    </ul>
  </section>
  
  <section class="specifications">
    <h2>Spécifications</h2>
    <table>
      <tr><td>Marque</td><td>[Marque]</td></tr>
      <tr><td>Modèle</td><td>[Modèle]</td></tr>
      <tr><td>Couleurs</td><td>[Couleurs disponibles]</td></tr>
      <tr><td>Garantie</td><td>[Période]</td></tr>
    </table>
  </section>
  
  <section class="why-buy">
    <h2>Pourquoi acheter chez Albasse?</h2>
    <p>[50-70 mots sur les avantages d'acheter ce produit chez vous]</p>
  </section>
  
  <script type="application/ld+json">
  {
    "@context": "https://schema.org/",
    "@type": "Product",
    "name": "[Nom produit]",
    "description": "[Description courte]",
    "brand": {"@type": "Brand", "name": "[Marque]"},
    "image": ["[image URL]"],
    "offers": {
      "@type": "Offer",
      "price": "[Prix]",
      "priceCurrency": "XAF",
      "availability": "https://schema.org/InStock"
    },
    "aggregateRating": {
      "@type": "AggregateRating",
      "ratingValue": "[Note]",
      "reviewCount": "[Nombre avis]"
    }
  }
  </script>
</div>
```

**Priorité produits:** Les 10 meilleurs vendeurs  
**Délai:** 3-5 jours  
**Output:** Fichier HTML par produit

---

## 📱 D) META PIXEL FACEBOOK (Développeur)

### Objectif
Tracker e-commerce + remarketing  
Impact: **+15% conversions**

### Setup

#### 1️⃣ Installation Meta Pixel
```html
<!-- Ajouter à public/index.html dans <head> -->
<!-- Meta Pixel Code -->
<script>
!function(f,b,e,v,n,t,s)
{if(f.fbq)return;n=f.fbq=function(){n.callMethod?
n.callMethod.apply(n,arguments):n.queue.push(arguments)};
if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
n.queue=[];t=b.createElement(e);t.async=!0;
t.src=v;s=b.getElementsByTagName(e)[0];
s.parentNode.insertBefore(t,s)}(window, document,'script',
'https://connect.facebook.net/en_US/fbevents.js');

fbq('init', 'PIXEL_ID_HERE'); // Remplacer PIXEL_ID_HERE
fbq('track', 'PageView');
</script>
<noscript>
<img height="1" width="1" style="display:none"
src="https://www.facebook.com/tr?id=PIXEL_ID_HERE&ev=PageView&noscript=1"/>
</noscript>
<!-- End Meta Pixel Code -->
```

#### 2️⃣ Events à tracker
```javascript
// util/facebook-pixel.ts
export const trackFacebookEvent = (eventName, data = {}) => {
  if (typeof fbq !== 'undefined') {
    fbq('track', eventName, data);
  }
};

// Events principaux:

// 1. ViewContent - Consulter produit
trackFacebookEvent('ViewContent', {
  content_id: productId,
  content_name: productName,
  content_type: 'product',
  value: price,
  currency: 'XAF'
});

// 2. AddToCart - Ajouter au panier
trackFacebookEvent('AddToCart', {
  content_id: productId,
  content_name: productName,
  value: price,
  currency: 'XAF'
});

// 3. Purchase - Achat complété
trackFacebookEvent('Purchase', {
  content_ids: [productId1, productId2],
  content_type: 'product',
  value: totalPrice,
  currency: 'XAF'
});

// 4. Search - Recherche produits
trackFacebookEvent('Search', {
  search_string: searchTerm
});

// 5. Lead - Formulaire contact
trackFacebookEvent('Lead', {
  content_name: 'Contact Form',
  value: 1
});
```

#### 3️⃣ Audiences pour remarketing
```
Créer dans Facebook Ads Manager:
- Visiteurs site (tous)
- Visiteurs catégories
- Panier abandonné (5+ minutes)
- Clients (acheteurs)
```

#### 4️⃣ Campagnes recommandées
```
1. Panier abandonné
   - Audience: Visiteurs panier
   - Message: "Complétez votre achat! 20% off"
   - Budget: 50 000 FCFA/mois

2. Produits vus
   - Audience: Visiteurs produits
   - Message: "Revenir au produit"
   - Budget: 100 000 FCFA/mois

3. Nouveaux clients
   - Audience: Visiteurs (lookalike)
   - Message: "Première commande: Livraison gratuite"
   - Budget: 150 000 FCFA/mois
```

**Délai:** 1 jour  
**Budget:** 300 000 FCFA/mois pour campagnes

---

## 🎯 TIMELINE PARALLÈLE

```
Semaine 1:
├─ B) Code-splitting (Jours 1-3) → LCP -600ms
├─ C1) Contenu catégories (Jours 1-3) → +30% impressions
└─ D) Meta Pixel (Jour 1) → Tracking actif

Semaine 2:
├─ B) Bundle optimization (Jours 1-2) → LCP final optimization
├─ C2) Contenu produits (Jours 1-5) → 10 produits prioritaires
└─ D) Audiences & campagnes (Jours 1-2) → Remarketing actif

Semaine 3:
├─ A) Finir images restantes
├─ C2) Contenu produits suite (si temps)
└─ Testing & monitoring

Résultats 31 déc:
- LCP: 3.5s → 1.8s ✅
- Bundle: 570KB → 145KB ✅
- Contenu: 50+ pages optimisées ✅
- Tracking: GA4 + Facebook actifs ✅
- Conversion: +15% potentiel ✅
```

---

## 📋 Checklist complète Phase 2

**A) Images:**
- ✅ Script optimize-images.js créé
- ✅ OptimizedImage.tsx component
- [ ] Installer sharp + devDependencies
- [ ] Exécuter optimize:images
- [ ] Remplacer images dans code

**B) Code-splitting:**
- [ ] Analyser bundle avec webpack-bundle-analyzer
- [ ] Implémenter lazy routes
- [ ] Split vendors/react/supabase chunks
- [ ] Build & vérifier réduction

**C) Contenu:**
- [ ] 7 descriptions catégories (100-150 mots)
- [ ] 10 descriptions produits (200+ mots)
- [ ] Schema Product JSON-LD

**D) Meta Pixel:**
- [ ] Pixel créé dans Facebook
- [ ] Code installé dans index.html
- [ ] Events tracké (ViewContent, AddToCart, Purchase)
- [ ] Audiences créées
- [ ] Campagnes lancées

---

**Responsables:**
- Développeur: A + B + D
- Rédacteur: C
- Coordination: Révisions croisées

**Deadline:** 31 décembre 2026  
**Impact total:** +70% performance + 30% SEO content

---

*Phase 2 Parallel Execution Plan - Albasse Shopping*
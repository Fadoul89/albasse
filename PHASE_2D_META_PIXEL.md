# Phase 2D: Meta Pixel E-Commerce Tracking

## Objectif
Configurer Meta Pixel pour:
- **Conversion tracking**: Mesurer les ventes générées par les publicités
- **Audience building**: Créer des audiences pour le remarketing
- **Optimization**: Aider l'algorithme Facebook à trouver des clients similaires
- **Budget allocation**: 15-25% augmentation de ROAS (Return on Ad Spend)

---

## Setup

### 1. Installation ✅

#### `index.html` (modifié)
- Ajout du code Meta Pixel SDK
- Placeholder `{{ META_PIXEL_ID }}` à remplacer

#### `src/lib/metaPixel.ts` (nouveau)
- Tracking library pour tous les événements
- Interface TypeScript pour type-safety
- 5 événements e-commerce principaux

### 2. Événements implémentés

| Événement | Quand tracker | Données |
|-----------|---------------|---------|
| **PageView** | Chaque page | Auto (Pixel SDK) |
| **ViewContent** | Clic sur produit | ID, prix, catégorie |
| **Search** | Recherche produits | Query, nombre résultats |
| **AddToCart** | Ajout au panier | ID, prix, qty |
| **Purchase** | Commande complétée | Ordre ID, montant total, items |
| **Lead** | Formulaire contact | Nom, email, message |

---

## Configuration requise

### 1. Obtenir le Pixel ID
```
1. Aller sur Facebook Business Manager
2. Naviguer à Events Manager
3. Créer ou sélectionner un Pixel
4. Copier l'ID (format: 1234567890)
```

### 2. Remplacer le Pixel ID
```bash
# Remplacer {{ META_PIXEL_ID }} dans index.html
sed -i 's/{{ META_PIXEL_ID }}/YOUR_PIXEL_ID/g' index.html
```

### 3. Vérifier l'installation
```
# Ouvrir https://albasseshopping.com
# Ouvrir DevTools → Réseau
# Chercher les requêtes vers facebook.com
# Si présentes → ✅ Pixel installé
```

---

## Intégration dans les écrans

### Product Screen
```tsx
import { trackViewContent } from '../lib/metaPixel';

useEffect(() => {
  trackViewContent({
    id: product.id,
    title: product.name,
    price: product.price,
    category: product.category,
    imageUrl: product.imageUrl,
    currency: 'XAF',
  });
}, [product]);
```

### Search Screen
```tsx
import { trackSearch } from '../lib/metaPixel';

const handleSearch = (query: string) => {
  const results = searchProducts(query);
  trackSearch(query, results.length);
};
```

### Checkout Screen
```tsx
import { trackAddToCart, trackPurchase } from '../lib/metaPixel';

// When adding items
items.forEach(item => {
  trackAddToCart({
    id: item.id,
    title: item.name,
    price: item.price,
    quantity: item.quantity,
  });
});

// On order success
trackPurchase(
  order.id,
  order.items,
  order.total,
  'XAF'
);
```

### Contact Screen
```tsx
import { trackLead } from '../lib/metaPixel';

const handleSubmit = (data) => {
  trackLead(data);
  // Send contact form...
};
```

---

## Audiences Facebook (Remarketing)

### À configurer dans Ads Manager

1. **Website Visitors** (tous)
   - Remarqueter les visiteurs du site
   - Conversion rate: 2-3%

2. **Product Viewers** (ViewContent)
   - Utilisateurs qui ont vu un produit
   - Conversion rate: 5-8%

3. **Cart Abandoners** (AddToCart, no Purchase)
   - Utilisateurs avec produit en panier
   - Conversion rate: 8-15% (highest ROI)
   - Campagne: "Finaliser votre achat"

4. **Purchasers** (Purchase)
   - Utilisateurs qui ont acheté
   - Cross-sell avec produits similaires
   - Conversion rate: 10-20%

5. **Lookalike** (Basé sur Purchasers)
   - Utilisateurs similaires aux acheteurs
   - Volume: 500K-1M personnes
   - Conversion rate: 3-5%

---

## Optimisation des campagnes

### Campaign 1: Acquisition
- **Target**: Lookalike (5% similitude)
- **Budget**: 50% (priorité)
- **Goal**: Purchase event
- **Bid strategy**: Optimize for Purchase

### Campaign 2: Remarketing dynamique
- **Target**: Cart Abandoners
- **Budget**: 30% (high ROI)
- **Goal**: Purchase event
- **Bid strategy**: Optimize for Purchase
- **Creative**: "2 articles en attente..."

### Campaign 3: Upsell
- **Target**: Purchasers (derniers 30 jours)
- **Budget**: 20%
- **Goal**: AddToCart
- **Bid strategy**: Optimize for Landing Page Views
- **Creative**: "Clients ayant acheté aussi..."

---

## Mesures d'impact

### Métriques Facebook
```
✅ Revenue from ads → Tracking Purchase events
✅ ROAS → Return on Ad Spend (target: 2-3x)
✅ Cost per Purchase → Optimisation
✅ Conversion rate → Baseline 1-2%
✅ Audience size → Croissance quotidienne
```

### Exemple: Mois 1
```
Ad Spend: 100,000 FCFA
Revenue: 250,000-300,000 FCFA
ROAS: 2.5-3x
Cost per Purchase: 10,000-15,000 FCFA
```

---

## Checklist complète

- [ ] Obtenir Pixel ID Facebook
- [ ] Remplacer {{ META_PIXEL_ID }} dans index.html
- [ ] Tester installation (DevTools Réseau)
- [ ] Intégrer trackViewContent() dans ProductScreen
- [ ] Intégrer trackSearch() dans SearchScreen
- [ ] Intégrer trackAddToCart() dans panier
- [ ] Intégrer trackPurchase() dans OrderConfirmation
- [ ] Intégrer trackLead() dans ContactScreen
- [ ] Configurer Audiences dans Ads Manager
- [ ] Lancer campagne test (1-2k FCFA)
- [ ] Mesurer ROAS après 7 jours
- [ ] Optimiser creatives / audiences

---

## Notes

- **Délai de données**: 24-48h avant données complètes dans Ads Manager
- **iOS 14+ Privacy**: Certains événements peuvent ne pas être traçables (browser privacy)
- **Conversions API**: Optionnel mais recommandé pour serveur-side tracking (phase future)
- **Budget minimum**: 50,000 FCFA/mois pour résultats significatifs

---

## Statut

🔄 **READY FOR INTEGRATION**
- Code Pixel installé ✅
- Tracking library prête ✅
- Reste: Intégration dans écrans + config Ads Manager

# 🎨 ALBASSE SHOPPING - Landing Page Design (Remotion)

## Page Structure

### Section 1: HERO (Urgency + Scarcity)
```
┌─────────────────────────────────────┐
│                                     │
│  COLLECTIONS LIMITÉES CETTE SEMAINE │
│  ⏱️ 2 JOURS RESTANTS                │
│                                     │
│  "Stock limité • Ne sera pas réappro"
│                                     │
│  [SHOP NOW CTA]                     │
│  Stock: ████░░ (4/10 restants)     │
│                                     │
└─────────────────────────────────────┘

Animations:
- Countdown timer (pulsing)
- Stock bar filling animation
- Fade-in text with urgency
- Hover CTA grows
```

### Section 2: Social Proof Gallery
```
┌──────────────────────────────┐
│  ⭐ 2,347 CLIENTS SATISFAITS │
│                              │
│  Reviews vidéo clients:      │
│  [Video 1] [Video 2] [Video 3]
│  "J'adore cette robe!"       │
│                              │
│  👥 234 clients regardent    │
│     maintenant               │
│                              │
└──────────────────────────────┘

Animations:
- Video carousel (auto-scroll)
- Live counter increasing
- Review rotation
```

### Section 3: Featured Products
```
┌────────────────────────────────────┐
│  TENDANCES CETTE SEMAINE           │
│                                    │
│  [Product 1]  [Product 2]          │
│  Stock: 3     Stock: 7             │
│  ⏱️ 2h timeout ⏱️ 4h timeout       │
│                                    │
│  "👥 5 clients regardent"          │
│  "⭐ 4.9/5 (45 reviews)"           │
│                                    │
└────────────────────────────────────┘

Animations:
- Product image zoom on hover
- Stock counter real-time
- Countdown timers
- Social proof badges appear
```

### Section 4: Limited Editions
```
┌────────────────────────────────────┐
│  ÉDITIONS LIMITÉES                 │
│  "Ne sera pas réapprovisionné"    │
│                                    │
│  🏷️ EXCLUSIVE ALBASSE              │
│  Quantity: 10 // Restants: 2       │
│  ✅ Stock: 20% left               │
│                                    │
│  [RESERVE NOW]                     │
│                                    │
└────────────────────────────────────┘

Animations:
- Rotating product display
- Scarcity badge pulsing
- Stock depletion bar
- CTA button animated
```

### Section 5: Why Albasse?
```
┌────────────────────────────────────┐
│  POURQUOI ALBASSE?                 │
│                                    │
│  ✅ Qualité Zara, Prix Tchad      │
│  ✅ Livraison 24-48h (Chad)       │
│  ✅ Support en Français/Arabe     │
│  ✅ Produits authentiques         │
│  ✅ Community tchad               │
│                                    │
└────────────────────────────────────┘

Animations:
- Icon appears with bounce
- Text fade-in
- Checkmarks tick
```

### Section 6: CTA Final
```
┌────────────────────────────────────┐
│                                    │
│  🛒 COMMANDE MAINTENANT            │
│                                    │
│  ⏱️ Remise 10% expire dans 2h     │
│  👥 234 clients cherchent aussi  │
│  ✅ Livraison gratuite >50k       │
│                                    │
│  [SHOP NOW]                        │
│                                    │
└────────────────────────────────────┘

Animations:
- Countdown timer (high urgency red)
- Pulsing CTA button
- Counter updating live
```

---

## Remotion React Code Structure

```tsx
// pages/landing.tsx

<Composition>
  <HeroSection 
    title="Collections Limitées"
    stockRemaining={4}
    timeoutHours={2}
  />
  
  <SocialProofGallery
    reviews={reviews}
    liveViewers={234}
  />
  
  <FeaturedProducts
    products={trending}
    psychologyMode="urgency"
  />
  
  <LimitedEditions
    exclusive={true}
    scarcity={true}
  />
  
  <WhyAlbasse />
  
  <FinalCTA
    discountPercent={10}
    discountTimeout={2}
  />
</Composition>
```

---

## Psychological Elements

### Urgency
- ⏱️ Countdown timers (red when <1h)
- "Stock limité" text
- "Stock épuisé demain" messaging
- 10% discount timeout

### Scarcity
- Stock counter with percentage bar
- "X restants" badge
- Real-time stock depletion
- "Limited edition" labels

### Social Proof
- Live viewer counter
- Customer video reviews
- "X clients regardent" messaging
- Star ratings + review count

### FOMO
- "Ne sera pas réapprovisionné"
- "Éditions limitées"
- "Nouveautés cette semaine"

### Authority
- Number of satisfied customers
- Review ratings (4.9/5)
- Video testimonials

### Anchoring
- "Qualité Zara, Prix Tchad" comparison
- Price display with value proposition

---

## Color Scheme (Luxury + Local)

```
Primary: #D4AF37 (Gold - Luxury)
Secondary: #8B4513 (Brown - Local/Warm)
Accent: #FF6B6B (Red - Urgency)
Text: #1A1A1A (Dark)
Background: #FFFFFF (Clean)

Psychological:
- Gold = Premium, Luxury
- Red = Urgency, Scarcity
- Brown = Local, Warmth
```

---

## Animations Timing

| Element | Duration | Effect |
|---------|----------|--------|
| Hero fade-in | 0.8s | Smooth |
| Countdown | 1s tick | Pulse when <1h |
| Stock bar | 0.5s | Smooth fill |
| Product hover | 0.3s | Zoom + brighten |
| CTA pulse | 2s loop | Constant attention |
| Counter update | 0.2s | Flip animation |

---

## Mobile Responsiveness

- Stack sections vertically
- Larger touch targets for CTA
- Countdown timer emphasis
- Video reviews in carousel
- Simplified "Why Albasse" section

---

## Conversion Goals

1. **Primary**: Add to cart (urgency + scarcity)
2. **Secondary**: View product details
3. **Tertiary**: Sign up for notifications
4. **Quaternary**: Share on social

---

## Testing Variables

A/B test:
- Countdown timer position
- Stock percentage vs numbers
- Video reviews vs text reviews
- Discount amount (10% vs 15%)
- CTA button text ("Shop Now" vs "Reserve")

---

**Ready for Remotion implementation!**
**Use `remotion-interactivity` skill for editable timeline structure.**

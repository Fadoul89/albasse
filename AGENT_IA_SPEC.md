# 🤖 ALBASSE SHOPPING - AI Agent Spec

## Agent Architecture

### Core Personality
```
Name: Albasse Shopping Assistant
Style: Friendly, Trendy, Local (French + Arabic)
Tone: Excited about fashion, Helpful, Urgency-aware
```

## 1. TOOLS

### 1.1 Product Tools
```python
@tool
def search_products(query, filters=None):
    """Search products by style, price, category"""
    # Returns: [Product with scarcity level]

@tool
def get_trending(category):
    """Get trending products this week"""
    # Returns: Top 10 products + social proof

@tool  
def get_stock_status(product_id):
    """Get real-time stock level"""
    # Returns: {"available": 5, "urgency": "HIGH"}
```

### 1.2 Recommendation Tools
```python
@tool
def recommend_similar(product_id):
    """Recommend similar products"""
    # ML-based: clients qui ont aimé ça ont aussi aimé
    # Shows: Product + "X autres clients regardent"

@tool
def style_quiz(customer_prefs):
    """AI style recommendation"""
    # Returns: Personalized collection
    # Based on: Body type, style, budget, skin tone
```

### 1.3 Cart & Checkout Tools
```python
@tool
def add_to_cart(product_id, quantity):
    """Add with scarcity warning"""
    # Shows: Stock remaining, urgency timer

@tool
def apply_urgency_discount(cart):
    """Apply "buy now" discounts"""
    # 10% off if buy within 2 hours
```

### 1.4 Notification Tools
```python
@tool
def send_notification(customer_id, type, data):
    """Send notifications via all channels"""
    # Channels: Email, SMS, WhatsApp
    # Types: Stock alert, New arrival, Sale, Urgency
```

## 2. AGENT CONVERSATION FLOWS

### 2.1 Initial Greeting
```
Agent: "Salut! 👋 Bienvenue chez Albasse! 
Qu'est-ce que tu cherches? Mode, montres, ou chaussures?
(Ou dis-moi ton style: casual, formal, streetwear?)"

Customer: "Mode casual"

Agent: "Parfait! Voici ce qui sort cette semaine...
⚠️ Stock limité - 3 articles seulement!
(Affiche trending items + stock counter)"
```

### 2.2 Scarcity Flow
```
Agent: "Ce kimono est en stock depuis 3 jours...
❌ Il y a 2 restants seulement
👥 3 autres clients le regardent MAINTENANT
⏱️ Stock vide probablement demain

Tu réserves? (1-click checkout)"
```

### 2.3 Recommendation Flow
```
Agent: "Vous avez aimé la robe noire hier!
👉 Vous aimerez peut-être:
   - Chaussures assortis (5 restants)
   - Accessoires (12 restants)
   - Similaire style (en stock: 15)"
```

### 2.4 Social Proof Flow
```
Agent: "Cette montre plaît BEAUCOUP:
⭐⭐⭐⭐⭐ 4.8/5 (234 reviews)
📸 Photos clients:
   [Gallery of real customers]
👥 Les 'VIP Albasse' l'adorent!"
```

## 3. PSYCHOLOGICAL TRIGGERS INTEGRATED

### 3.1 Scarcity
- Real-time stock display
- "X restants" badge
- Countdown timer stock épuisé

### 3.2 Urgency
- 2-hour deadline for discounts
- "Stock vide demain" message
- Countdown timers

### 3.3 Social Proof
- Live "clients regardent" counter
- Real customer reviews (video)
- "VIP Albasse aime ça" badge

### 3.4 FOMO
- "Ne sera pas réapprovisionné" for limited editions
- "Nouveautés cette semaine" section
- Email notifications

### 3.5 Anchoring
- Price comparison (normal vs Albasse)
- "Qualité Zara, prix Tchad" messaging

## 4. CHANNELS ORCHESTRATION

### 4.1 Chat (Real-time)
```
WhatsApp → Real-time agent
Telegram → Notifications
Website Chat → Full agent
```

### 4.2 Email
```
Daily: "Nouveautés du jour" + scarcity
Weekly: "Trending cette semaine"
Urgency: "Stock vide dans 2h!" alerts
```

### 4.3 SMS (Tchad-focused)
```
Stock alerts (French/Arabic)
Urgency notifications
Limited edition announcements
```

## 5. DATA COLLECTION

Agent learns from:
- Product views
- Cart abandonment
- Purchase history
- Review patterns
- Style preferences
- Timing patterns

## 6. SUCCESS METRICS

- Conversation rate: +30%
- Cart value: +25%
- Urgency CTR: +60%
- Retention: +40%

---

## IMPLEMENTATION (Google ADK Python)

```python
from google.adk import agent, tool

@agent.define
class AlbasseAgent:
    
    @tool
    def search_products(self, query):
        # ML search with scarcity awareness
        pass
    
    @tool
    def get_stock_status(self, product_id):
        # Real-time stock from Supabase
        pass
    
    @tool
    def apply_scarcity_messaging(self, product):
        # Show urgency based on stock
        pass
    
    # ... all tools

# Agent system prompt includes:
# - Psychology principles
# - Local (French/Arabic) support
# - Scarcity/urgency triggers
# - Recommendation logic
```

---

**Ready for implementation with Google ADK!**

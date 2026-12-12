# Albasse Shopping Assistant - Google ADK Agent

🛍️ **Multi-channel AI Shopping Assistant for Albasse Fashion Store**

## Overview

Albasse Shopping Assistant is a production-ready Google ADK agent that handles e-commerce conversations with integrated psychological triggers (scarcity, urgency, social proof, FOMO, anchoring).

Built for **Albasse Fashion Store** (Ndjamena, Chad) with:
- ✨ Real-time inventory management
- 💬 Multi-language support (French/Arabic)
- 🎯 Psychological pricing triggers
- 📱 Multi-channel notifications (Email, SMS, WhatsApp)
- 🚀 24-48h local delivery

## Project Structure

```
agent/
├── app/
│   ├── __init__.py          # Package initialization
│   ├── agent.py             # Main agent with conversation flows
│   └── tools.py             # Product search, cart, recommendations
├── pyproject.toml           # Project dependencies
├── README.md                # This file
└── requirements.txt         # Python dependencies
```

## Installation

### Prerequisites
- Python 3.11+
- Google ADK >= 2.11.0

### Setup

```bash
# Install dependencies
cd agent/
pip install -e .

# Or using uv
uv pip install -e .
```

## Features

### 1. **Product Search & Discovery**
- Search by style, category, price range
- Real-time stock display
- Scarcity indicators ("X restants", customers watching)
- Trending products with social proof

### 2. **Personalized Recommendations**
- Style quiz (body type, style preference, budget)
- Collaborative filtering recommendations
- Similar products suggestions
- Purchase history integration (future)

### 3. **Cart & Checkout**
- Real-time stock warnings
- Urgency-based discounts (10% off for 2-hour purchases)
- Multi-item discounts
- Instant confirmation with tracking

### 4. **Psychological Triggers**

#### Scarcity
```
"❌ 2 restants seulement"
"👥 3 autres clients regardent MAINTENANT"
```

#### Urgency
```
"⏱️ Stock VIDE probablement demain"
"⏰ 10% off si tu commandes dans 2h!"
```

#### Social Proof
```
"⭐ 4.8/5 (234 avis clients)"
"📸 Photos vrais clients"
"👥 Les VIP Albasse l'adorent!"
```

#### FOMO
```
"🔥 Nouveautés cette semaine"
"❌ Ne sera pas réapprovisionné (Limited Edition)"
```

#### Anchoring
```
"Zara: 50,000 CFA | Albasse: 25,000 CFA 💰"
"Qualité Zara, Prix Tchad!"
```

### 5. **Multi-Channel Notifications**
- Email (Order confirmation, stock alerts)
- SMS (French/Arabic)
- WhatsApp (Chat integration)

## Running the Agent

### Development Mode

```bash
# Interactive chat
agents-cli run "Bonjour! Je cherche une robe noire"

# Or start REPL
agents-cli run
```

### Example Conversation

```
User: "Salut, je cherche une robe"

Agent: "Salut! 👋 Bienvenue chez Albasse Fashion!

Je vais t'aider à trouver la robe parfaite!

🎨 Quel style tu préfères?
   • Casual (au quotidien)
   • Formal (occasions spéciales)
   • Luxury (mariage, gala)
   • Streetwear (branché)

Quel est ton budget? 💰"

User: "Casual, max 20000 CFA"

Agent: "✅ Voici mes recommendations:

👗 Robe Blanche Minimaliste
   💰 18,000 CFA (au lieu de 22,000)
   ⭐ 4.6/5 (156 avis)
   ✅ 8 restants

👗 Robe Casual Floral
   💰 19,500 CFA
   ⭐ 4.5/5 (89 avis)
   ⚠️ 3 restants | 👥 2 clients regardent"
```

## Tools Reference

### search_products(query, filters)
Search products by style, category, price, etc.

```python
# Search by style
result = agent.search_products("casual dress", {
    "category": "robes",
    "price_max": 20000,
    "in_stock_only": True
})

# Returns formatted products with scarcity indicators
```

### get_trending(category)
Get trending products this week with social proof

```python
trending = agent.show_trending("robes")
# Returns top 10 products by reviews + rating
```

### get_stock_status(product_id)
Real-time stock level with urgency indicators

```python
stock = agent.get_stock_status("KIMONO-001")
# Returns: {available: 2, urgency_level: "CRITICAL", customers_watching: 3}
```

### recommend_similar(product_id)
ML-based recommendations (collaborative filtering)

```python
similar = agent.recommend_similar("ROBE-BLANCHE")
# Returns products similar by category or price range
```

### style_quiz(preferences)
Personalized recommendations based on style profile

```python
recs = agent.get_personalized_recommendations({
    "style": "casual",
    "budget_cfa": 20000,
    "body_type": "slim"
})
```

### add_to_cart(product_id, quantity)
Add to cart with scarcity warnings

```python
result = agent.add_to_cart("ROBE-BLANCHE", 1)
# Returns: {success: true, urgency_message: "...", stock_remaining: 7}
```

### apply_urgency_discount(cart_items)
Calculate 2-hour urgency discount

```python
discount = agent.apply_urgency_discount(items)
# Returns: {discount_percentage: 10, savings: 1000, deadline: "2 heures"}
```

### send_notification(customer_id, notification)
Multi-channel notification dispatch

```python
notification = NotificationPayload(
    type="stock_alert",
    title="Robe disponible!",
    message="La robe que tu adorais est de retour en stock!"
)
result = agent.send_notification("customer_123", notification)
```

## Configuration

### Environment Variables

```bash
# Google ADK
export GOOGLE_ADK_API_KEY=your_key_here

# Supabase (for production)
export SUPABASE_URL=your_url
export SUPABASE_ANON_KEY=your_key

# Notifications
export SENDGRID_API_KEY=your_key
export TWILIO_ACCOUNT_SID=your_sid
export TWILIO_AUTH_TOKEN=your_token
```

## Production Deployment

### Next Steps
1. **Database Integration**: Replace mock data with Supabase
2. **Authentication**: Add customer auth (JWT tokens)
3. **Payment Integration**: Stripe/PayPal/Wave
4. **Analytics**: Track conversions, cart abandonment
5. **Multi-channel Integration**:
   - WhatsApp Business API
   - Telegram Bot
   - Website Chat Widget
   - Instagram DM

### Deploy to Google Cloud

```bash
# Using Cloud Run
agents-cli deploy

# Configure service account
export GOOGLE_CLOUD_PROJECT=your_project
export GOOGLE_APPLICATION_CREDENTIALS=./service-account.json
```

## Metrics & Analytics

### Key Performance Indicators

| Metric | Target | Current |
|--------|--------|---------|
| Conversation Rate | +30% | TBD |
| Cart Value | +25% | TBD |
| Urgency CTR | +60% | TBD |
| Customer Retention | +40% | TBD |
| Average Order Value | 50K+ CFA | TBD |

### Tracking Implementation

```python
# In agent.py
from google.adk import telemetry

@telemetry.track_event("product_viewed")
def view_product(product_id):
    return get_product_details(product_id)

@telemetry.track_event("purchase_completed")
def checkout(cart_items):
    return process_checkout(cart_items)
```

## Testing

### Unit Tests

```bash
# Run tests
pytest tests/

# With coverage
pytest --cov=app tests/
```

### Integration Tests

```bash
# Test agent interactions
agents-cli eval --evals tests/evals.json
```

## Troubleshooting

### Agent Not Responding
```bash
# Check if agent is running
agents-cli run --verbose

# View logs
tail -f ~/.agents/logs/albasse-agent.log
```

### Stock Data Out of Sync
```bash
# Refresh from Supabase
agents-cli sync --source supabase
```

### Notification Delivery Issues
Check sendgrid/twilio credentials in environment variables

## Contributing

1. Create feature branch: `git checkout -b feature/shopping-ai`
2. Commit changes: `git commit -am "Add feature"`
3. Push to branch: `git push origin feature/shopping-ai`
4. Create PR on GitHub

## Resources

- [Google ADK Docs](https://adk.dev/llms.txt)
- [Albasse Shopping Backend](../albasse-app)
- [Marketing Strategy](../STRATEGY_MASTER_PLAN.md)
- [Landing Page Design](../LANDING_PAGE_SPEC.md)

## License

Proprietary - Albasse Shopping © 2024

## Support

- 📧 Email: dev@albasse.shop
- 💬 Slack: #albasse-ai
- 🐛 Issues: GitHub Issues

---

**Built with ❤️ for Albasse Fashion Store**

*Bringing Zara quality at Albasse prices to Ndjamena, Chad* 🇹🇩

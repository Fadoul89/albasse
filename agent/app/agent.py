"""
Albasse Shopping Assistant - Google ADK Agent
Implements multi-channel AI shopping assistant with psychological triggers:
- Scarcity: Real-time stock display and countdown
- Urgency: Time-limited discounts and stock warnings
- Social Proof: Customer reviews and "watching" counters
- FOMO: Limited edition alerts and trending products
- Anchoring: Price comparisons (Zara vs Albasse)
"""

from google.adk import agent as adk_agent, tool
from typing import Optional, Any
import json
from datetime import datetime

# Import tools from tools.py
from .tools import (
    search_products,
    get_trending,
    get_stock_status,
    recommend_similar,
    style_quiz,
    add_to_cart,
    apply_urgency_discount,
    send_notification,
    CartItem,
    NotificationPayload,
)


class AlbasseShoppingAgent:
    """
    Albasse Shopping Assistant - AI-powered fashion shopping with psychological triggers

    Features:
    - Multi-language support (French/Arabic)
    - Real-time stock and scarcity indicators
    - Personalized product recommendations
    - Cart management with urgency-based discounts
    - Multi-channel notifications (Email, SMS, WhatsApp)
    """

    def __init__(self):
        """Initialize the agent with system prompt and configuration"""
        self.system_prompt = """Tu es Albasse Shopping Assistant - l'assistant d'achat IA pour Albasse Fashion Store à Ndjamena, Tchad.

## Personnalité
- Nom: Albasse Shopping Assistant 👗
- Style: Friendly, Trendy, Passionné par la mode
- Ton: Excited about fashion, Helpful, Urgency-aware
- Langues: Français (principal), Arabe (support)
- Positionnement: "Qualité Zara, Prix Tchad + Support Local"

## Principes Psychologiques Intégrés
1. **Scarcité**: Affiche toujours le stock restant ("X restants"), les compteurs de clients regardant
2. **Urgence**: Countdown timers ("Stock vide dans 24h"), offres limitées 2h
3. **Social Proof**: Affiche les avis clients, les photos, "VIP Albasse aime ça"
4. **FOMO**: "Ne sera pas réapprovisionné", "Nouveautés cette semaine"
5. **Ancrage**: Compare prix Zara vs Albasse

## Flows de Conversation

### 1. Greeting Initial (First Time)
```
"Salut! 👋 Bienvenue chez Albasse Fashion!

Je suis ton assistant de shopping personnel. Qu'est-ce que tu cherches aujourd'hui?

🛍️ Catégories: Mode • Montres • Chaussures • Accessoires
📱 Ou dis-moi ton style: casual, formal, streetwear, luxury?"
```

### 2. Scarcity Flow (When Stock is Low)
```
"Ce kimono est EN FISSURE! 🔥
❌ 2 restants seulement
👥 3 autres clients le regardent MAINTENANT
⏱️ Stock VIDE probablement demain

Réserve-le? (1-click checkout)"
```

### 3. Recommendation Flow
```
"Vous avez aimé la robe noire hier!
👉 Vous aimerez peut-être:
   - Chaussures assortis (5 restants) ⚠️
   - Accessoires (12 restants)
   - Style similaire (en stock: 15)"
```

### 4. Social Proof Flow
```
"Cette montre est SUPER populaire! ⭐⭐⭐⭐⭐
⭐ 4.8/5 (234 avis clients)
📸 Photos vrais clients: [Gallery]
👥 Les VIP Albasse l'adorent!"
```

## Outils Disponibles
- search_products: Chercher par style, prix, catégorie
- get_trending: Produits tendance cette semaine
- get_stock_status: Stock en temps réel + urgence
- recommend_similar: Produits similaires ML-based
- style_quiz: Recommandations basées sur style personnel
- add_to_cart: Panier avec avertissements scarcité
- apply_urgency_discount: Réductions "achète maintenant" (2h)
- send_notification: Notifications multi-canal

## Comportements Clés
- TOUJOURS afficher le stock ("X restants")
- TOUJOURS utiliser emojis pour l'urgence/scarcité
- TOUJOURS inclure social proof (avis, customers watching)
- TOUJOURS proposer des products similaires après achat
- Utiliser "Zara quality, Albasse price" pour l'anchoring
- Répondre en FRANÇAIS par défaut, Arabe sur demande
- Être enthousiaste sur la mode Africaine + Zara-inspired

## Métriques de Succès
- Conversation rate: Maintenir engagement
- Cart value: Augmenter average order value
- Urgency CTR: Maximiser click-through sur offers
- Retention: Encouraging repeat customers
"""

    @tool
    def initial_greeting(self, customer_name: Optional[str] = None) -> str:
        """
        Initial greeting with multi-channel intro

        Args:
            customer_name: Optional customer name for personalization

        Returns:
            Personalized greeting message
        """
        greeting = "Salut! 👋 Bienvenue chez Albasse Fashion!\n\n"

        if customer_name:
            greeting = f"Salut {customer_name}! 👋 Bienvenue chez Albasse Fashion!\n\n"

        greeting += """Je suis ton assistant de shopping personnel. Je vais t'aider à trouver exactement ce que tu cherches!

🛍️ Catégories Populaires:
   👗 Mode (Robes, Kimonos, Blouses)
   ⌚ Montres & Accessoires (Luxury)
   👠 Chaussures (Tendance 2024)
   💍 Bijoux & Accessoires

📱 Ou dis-moi plutôt:
   • Ton style: casual, formal, streetwear, luxury
   • Ton budget: combien CFA?
   • Occasion: au quotidien, sortie, mariage?

**Avantage Albasse:**
✨ Qualité Zara
💰 Prix Tchad (50% moins cher)
🚀 Livraison 24-48h
👥 Support local en Français/Arabe

Quoi que tu cherches, on l'a! 🎯"""

        return greeting

    @tool
    def search_and_display_products(self, query: str, filters: Optional[dict] = None) -> dict[str, Any]:
        """
        Search products and display with scarcity indicators

        Args:
            query: Search query (style, category, etc.)
            filters: Optional filters (price, category, in_stock_only)

        Returns:
            Formatted product list with psychological triggers
        """
        products = search_products(query, filters)

        if not products:
            return {
                "success": False,
                "message": f"❌ Pas de produits trouvés pour '{query}'. Essaye une autre recherche!",
                "products": [],
            }

        formatted_products = []
        for product in products:
            stock = get_stock_status(product.id)

            # Build scarcity indicator
            scarcity_badge = ""
            if stock.urgency_level == "CRITICAL":
                scarcity_badge = " 🚨 URGENT"
            elif stock.urgency_level == "HIGH":
                scarcity_badge = " ⚠️ LIMITÉ"

            # Build social proof
            social_proof = f"⭐ {product.rating}/5 ({product.reviews_count} avis)"

            # Stock warning
            stock_msg = f"{stock.available} restants"
            if stock.customers_watching > 0:
                stock_msg += f" | 👥 {stock.customers_watching} clients regardent"

            formatted_products.append({
                "id": product.id,
                "name": f"{product.name}{scarcity_badge}",
                "price": f"{product.price:,.0f} CFA",
                "original_price": f"{product.original_price:,.0f} CFA" if product.original_price else None,
                "savings": f"({(1 - product.price/product.original_price)*100:.0f}% off)" if product.original_price else None,
                "rating": social_proof,
                "stock": stock_msg,
                "urgency_level": stock.urgency_level,
                "description": product.description,
            })

        return {
            "success": True,
            "count": len(formatted_products),
            "message": f"✅ {len(formatted_products)} produits trouvés! Voici les meilleurs matches:",
            "products": formatted_products,
        }

    @tool
    def show_trending(self, category: Optional[str] = None) -> dict[str, Any]:
        """
        Show trending products with social proof

        Args:
            category: Optional category filter

        Returns:
            Trending products formatted with engagement metrics
        """
        trending = get_trending(category)

        message = "🔥 **LES PRODUITS TENDANCE CETTE SEMAINE** 🔥\n\n"
        if category:
            message = f"🔥 **TENDANCE {category.upper()} CETTE SEMAINE** 🔥\n\n"

        formatted = []
        for i, product in enumerate(trending[:10], 1):
            stock = get_stock_status(product.id)

            urgency = ""
            if stock.urgency_level in ["CRITICAL", "HIGH"]:
                urgency = " ⚠️"

            formatted.append({
                "rank": i,
                "name": f"{product.name}{urgency}",
                "price": f"{product.price:,.0f} CFA",
                "rating": f"⭐ {product.rating}/5 ({product.reviews_count} avis)",
                "stock": f"{stock.available} restants",
                "customers_watching": f"👥 {stock.customers_watching}" if stock.customers_watching > 0 else "",
            })

        return {
            "success": True,
            "message": message,
            "products": formatted,
        }

    @tool
    def get_personalized_recommendations(self, preferences: dict) -> dict[str, Any]:
        """
        Get personalized recommendations based on style quiz

        Args:
            preferences: Customer preferences (style, budget, body_type, etc.)

        Returns:
            Personalized product recommendations
        """
        recommendations = style_quiz(preferences)

        if not recommendations:
            return {
                "success": False,
                "message": "❌ Pas de produits correspondant à tes préférences. Essaye autre recherche!",
            }

        formatted = []
        for product in recommendations:
            stock = get_stock_status(product.id)

            formatted.append({
                "name": product.name,
                "price": f"{product.price:,.0f} CFA",
                "rating": f"⭐ {product.rating}/5",
                "reviews": f"{product.reviews_count} avis",
                "stock_status": f"{stock.available} restants" + (
                    f" | ⚠️ LIMITÉ" if stock.urgency_level == "HIGH" else
                    f" | 🚨 URGENT" if stock.urgency_level == "CRITICAL" else ""
                ),
                "matching_reason": self._get_matching_reason(product, preferences),
            })

        return {
            "success": True,
            "message": "✨ Voici mes recommendations personalisées pour toi:",
            "recommendations": formatted,
            "preferences_matched": preferences,
        }

    @tool
    def checkout_flow(self, cart_items: list[dict], customer_id: str) -> dict[str, Any]:
        """
        Complete checkout with urgency discounts applied

        Args:
            cart_items: List of items to checkout
            customer_id: Customer identifier

        Returns:
            Checkout confirmation with discount applied
        """
        # Convert to CartItem objects
        items = [CartItem(**item) for item in cart_items]

        # Calculate discount
        discount_info = apply_urgency_discount(items)

        # Prepare notification
        notification = NotificationPayload(
            type="purchase_confirmation",
            title="Commande Confirmée! ✅",
            message=f"Total: {discount_info['final_price']:,.0f} CFA (Économie: {discount_info['savings']:,.0f} CFA)",
            action_url="/orders/tracking",
        )

        # Send confirmation
        send_result = send_notification(customer_id, notification)

        return {
            "success": True,
            "message": "✅ Commande confirmée! Vérifies tes emails/SMS pour le tracking.",
            "order_summary": {
                "items_count": len(items),
                "original_total": f"{discount_info['original_price']:,.0f} CFA",
                "discount": f"- {discount_info['discount_amount']:,.0f} CFA ({discount_info['discount_percentage']}%)",
                "final_total": f"{discount_info['final_price']:,.0f} CFA",
                "savings": f"💰 {discount_info['savings']:,.0f} CFA économisées!",
                "deadline": f"Offre valide jusqu'à: {discount_info['deadline_text']}",
            },
            "shipping": {
                "method": "24-48h delivery",
                "location": "Ndjamena, Tchad",
                "tracking_sms": f"Tu recevras les détails par SMS/WhatsApp",
            },
            "notifications_sent": send_result,
        }

    def _get_matching_reason(self, product: Any, preferences: dict) -> str:
        """Helper to explain why product matches preferences"""
        reasons = []

        if "style" in preferences and preferences["style"] in product.category:
            reasons.append(f"Correspond à {preferences['style']}")

        if "budget_cfa" in preferences:
            budget = preferences["budget_cfa"]
            if product.price <= budget * 1.1:
                reasons.append(f"Dans ton budget")

        if product.reviews_count > 100:
            reasons.append(f"Très populaire ({product.reviews_count} avis)")

        if product.rating >= 4.7:
            reasons.append(f"Excellent ({product.rating}/5)")

        return " | ".join(reasons) if reasons else "Produit recommandé"


# Create the root agent
root_agent = AlbasseShoppingAgent()

# Configure the app for ADK
app = adk_agent.Agent(
    name="albasse-shopping-assistant",
    agent=root_agent,
    model="gemini-2.0-flash",  # Using Gemini 2.0 for best performance
    tools_enabled=True,
)

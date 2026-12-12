"""
Tools for Albasse Shopping Assistant
Implements product search, recommendations, cart, and notifications
with integrated psychological triggers (scarcity, urgency, social proof)
"""

import json
from datetime import datetime
from typing import Optional, Any
from pydantic import BaseModel, Field


# Models
class Product(BaseModel):
    id: str
    name: str
    category: str
    price: float
    original_price: Optional[float] = None
    description: str
    image_url: str
    rating: float = 4.5
    reviews_count: int = 0
    stock_available: int = 0
    stock_critical_threshold: int = 5
    created_at: str = Field(default_factory=lambda: datetime.now().isoformat())


class StockStatus(BaseModel):
    product_id: str
    available: int
    urgency_level: str  # LOW, MEDIUM, HIGH, CRITICAL
    days_until_stockout: Optional[int] = None
    customers_watching: int = 0
    last_purchase_hours_ago: Optional[int] = None


class CartItem(BaseModel):
    product_id: str
    quantity: int
    added_at: str = Field(default_factory=lambda: datetime.now().isoformat())


class NotificationPayload(BaseModel):
    type: str  # stock_alert, new_arrival, sale, urgency, review_reminder
    title: str
    message: str
    product_id: Optional[str] = None
    action_url: Optional[str] = None
    urgency_deadline: Optional[str] = None


# Mock Database (would connect to Supabase in production)
MOCK_PRODUCTS = {
    "KIMONO-001": Product(
        id="KIMONO-001",
        name="Kimono Luxury Noir",
        category="robes",
        price=25000,
        original_price=35000,
        description="Kimono élégant en tissu premium - Inspiré de Zara",
        image_url="/images/kimono-001.jpg",
        rating=4.8,
        reviews_count=234,
        stock_available=2,
        created_at=(datetime.now().isoformat()),
    ),
    "ROBE-BLANCHE": Product(
        id="ROBE-BLANCHE",
        name="Robe Blanche Minimaliste",
        category="robes",
        price=18000,
        original_price=22000,
        description="Robe blanche simple et chic - Parfaite pour le quotidien",
        image_url="/images/robe-blanche.jpg",
        rating=4.6,
        reviews_count=156,
        stock_available=8,
    ),
    "MONTRE-GOLD": Product(
        id="MONTRE-GOLD",
        name="Montre Dorée Élégante",
        category="accessoires",
        price=45000,
        original_price=65000,
        description="Montre luxe avec bracelet doré - Pour occasions spéciales",
        image_url="/images/montre-gold.jpg",
        rating=4.9,
        reviews_count=89,
        stock_available=1,
    ),
    "CHAUSSURES-TENDANCE": Product(
        id="CHAUSSURES-TENDANCE",
        name="Chaussures Tendance 2024",
        category="chaussures",
        price=28000,
        original_price=42000,
        description="Chaussures à la mode - Design contemporain",
        image_url="/images/shoes-trend.jpg",
        rating=4.7,
        reviews_count=201,
        stock_available=15,
    ),
}


def search_products(query: str, filters: Optional[dict] = None) -> list[Product]:
    """
    Search products by name, category, or style with scarcity awareness

    Args:
        query: Search term (style, color, category)
        filters: Optional filters (price_min, price_max, category, in_stock_only)

    Returns:
        List of matching products sorted by relevance and scarcity
    """
    results = []
    query_lower = query.lower()

    for product in MOCK_PRODUCTS.values():
        # Simple matching logic
        if (query_lower in product.name.lower() or
            query_lower in product.category.lower() or
            query_lower in product.description.lower()):
            results.append(product)

    # Apply filters
    if filters:
        if filters.get("in_stock_only"):
            results = [p for p in results if p.stock_available > 0]
        if "price_min" in filters:
            results = [p for p in results if p.price >= filters["price_min"]]
        if "price_max" in filters:
            results = [p for p in results if p.price <= filters["price_max"]]
        if "category" in filters:
            results = [p for p in results if p.category == filters["category"]]

    # Sort by scarcity (low stock first = higher urgency)
    results.sort(key=lambda p: (p.stock_available, -p.reviews_count))

    return results


def get_trending(category: Optional[str] = None) -> list[Product]:
    """
    Get trending products this week with social proof

    Args:
        category: Optional category filter

    Returns:
        Top trending products with customer engagement metrics
    """
    trending = list(MOCK_PRODUCTS.values())

    if category:
        trending = [p for p in trending if p.category == category]

    # Sort by reviews count (trending indicator)
    trending.sort(key=lambda p: (-p.reviews_count, -p.rating))

    return trending[:10]


def get_stock_status(product_id: str) -> StockStatus:
    """
    Get real-time stock level with urgency indicators

    Args:
        product_id: Product identifier

    Returns:
        Stock status with urgency level and psychological triggers
    """
    product = MOCK_PRODUCTS.get(product_id)

    if not product:
        return StockStatus(
            product_id=product_id,
            available=0,
            urgency_level="OUT_OF_STOCK",
            customers_watching=0,
        )

    # Calculate urgency level based on stock
    if product.stock_available == 0:
        urgency = "OUT_OF_STOCK"
        days_until_stockout = 0
    elif product.stock_available <= product.stock_critical_threshold:
        urgency = "CRITICAL"
        days_until_stockout = 1
    elif product.stock_available <= 10:
        urgency = "HIGH"
        days_until_stockout = 2
    else:
        urgency = "MEDIUM"
        days_until_stockout = None

    # Simulate customers watching (social proof)
    customers_watching = max(0, 10 - product.stock_available)

    return StockStatus(
        product_id=product_id,
        available=product.stock_available,
        urgency_level=urgency,
        days_until_stockout=days_until_stockout,
        customers_watching=customers_watching,
        last_purchase_hours_ago=max(1, 24 - len(product.name) % 24),
    )


def recommend_similar(product_id: str) -> list[Product]:
    """
    Recommend similar products (ML-based: collaborative filtering)
    Shows products that customers who liked this also liked

    Args:
        product_id: Reference product

    Returns:
        List of similar products with customer engagement info
    """
    product = MOCK_PRODUCTS.get(product_id)

    if not product:
        return []

    # Mock recommendation logic: products in same category or similar price range
    recommendations = [
        p for p_id, p in MOCK_PRODUCTS.items()
        if p_id != product_id and (
            p.category == product.category or
            abs(p.price - product.price) < product.price * 0.5
        )
    ]

    # Sort by rating and reviews
    recommendations.sort(key=lambda p: (-p.rating, -p.reviews_count))

    return recommendations[:5]


def style_quiz(customer_prefs: dict) -> list[Product]:
    """
    AI style recommendation based on customer preferences

    Args:
        customer_prefs: Customer preferences dict with keys:
            - body_type: "slim", "average", "curvy"
            - style: "casual", "formal", "streetwear", "luxury"
            - budget_cfa: Price in CFA francs
            - skin_tone: "light", "medium", "dark"

    Returns:
        Personalized product recommendations
    """
    recommendations = list(MOCK_PRODUCTS.values())

    # Filter by budget
    if "budget_cfa" in customer_prefs:
        budget = customer_prefs["budget_cfa"]
        recommendations = [p for p in recommendations if p.price <= budget * 1.1]

    # Filter by style preference
    if "style" in customer_prefs:
        style = customer_prefs["style"].lower()
        # Mock category mapping
        style_categories = {
            "casual": ["robes", "chaussures"],
            "formal": ["robes", "accessoires"],
            "streetwear": ["chaussures", "accessoires"],
            "luxury": ["accessoires", "robes"],
        }
        if style in style_categories:
            allowed = style_categories[style]
            recommendations = [p for p in recommendations if p.category in allowed]

    # Sort by relevance
    recommendations.sort(key=lambda p: (-p.rating, -p.reviews_count))

    return recommendations[:5]


def add_to_cart(product_id: str, quantity: int = 1) -> dict[str, Any]:
    """
    Add item to cart with scarcity warning

    Args:
        product_id: Product to add
        quantity: Quantity to add

    Returns:
        Cart addition confirmation with stock warning and urgency timer
    """
    product = MOCK_PRODUCTS.get(product_id)

    if not product:
        return {
            "success": False,
            "message": "Product not found",
            "product_id": product_id,
        }

    stock = get_stock_status(product_id)

    if stock.available == 0:
        return {
            "success": False,
            "message": f"❌ {product.name} is out of stock",
            "product_id": product_id,
            "stock_available": 0,
        }

    if quantity > stock.available:
        return {
            "success": False,
            "message": f"⚠️ Only {stock.available} left in stock",
            "product_id": product_id,
            "stock_available": stock.available,
            "max_quantity": stock.available,
        }

    # Success response with urgency messaging
    urgency_message = ""
    if stock.urgency_level == "CRITICAL":
        urgency_message = f"🚨 URGENT: {stock.available} restant(s) seulement! Stock épuisé dans ~24h"
    elif stock.urgency_level == "HIGH":
        urgency_message = f"⏱️ Stock limité: {stock.available} restants. Commande maintenant!"

    return {
        "success": True,
        "message": f"✅ {product.name} ajouté au panier ({quantity}x)",
        "product_id": product_id,
        "quantity": quantity,
        "unit_price": product.price,
        "total_price": product.price * quantity,
        "stock_remaining": stock.available - quantity,
        "urgency_message": urgency_message,
        "customers_watching": stock.customers_watching,
        "added_at": datetime.now().isoformat(),
    }


def apply_urgency_discount(cart_items: list[CartItem]) -> dict[str, Any]:
    """
    Apply urgency discount (10% off if purchased within 2 hours)

    Args:
        cart_items: Items in cart

    Returns:
        Discount calculation with deadline and total savings
    """
    total_price = 0
    critical_items = []

    for item in cart_items:
        product = MOCK_PRODUCTS.get(item.product_id)
        if product:
            total_price += product.price * item.quantity
            stock = get_stock_status(item.product_id)
            if stock.urgency_level in ["CRITICAL", "HIGH"]:
                critical_items.append(product.name)

    # Apply discount if any critical items
    discount_percentage = 10 if critical_items else 0
    discount_amount = total_price * (discount_percentage / 100)
    final_price = total_price - discount_amount

    deadline = "2 heures"  # Mock deadline

    return {
        "original_price": total_price,
        "discount_percentage": discount_percentage,
        "discount_amount": discount_amount,
        "final_price": final_price,
        "savings": discount_amount,
        "deadline_minutes": 120,
        "deadline_text": deadline,
        "critical_items": critical_items,
        "message": (
            f"⏰ OFFRE LIMITÉE: Économisez {discount_amount:.0f} CFA "
            f"({discount_percentage}% off) si vous commandez dans {deadline}!"
            if discount_percentage > 0
            else "Pas de promotion active"
        ),
    }


def send_notification(customer_id: str, notification: NotificationPayload) -> dict[str, Any]:
    """
    Send notification via multiple channels (Email, SMS, WhatsApp)

    Args:
        customer_id: Customer identifier
        notification: Notification details (type, title, message, etc.)

    Returns:
        Notification dispatch confirmation
    """
    channels = ["email", "sms", "whatsapp"]

    dispatch_result = {
        "customer_id": customer_id,
        "notification_type": notification.type,
        "sent_at": datetime.now().isoformat(),
        "channels": {},
    }

    # Mock channel dispatch
    for channel in channels:
        dispatch_result["channels"][channel] = {
            "sent": True,
            "message_id": f"{channel}_{customer_id}_{datetime.now().timestamp()}",
            "status": "delivered",
        }

    # Log the notification
    return {
        "success": True,
        "message": f"✉️ Notification {notification.type} sent to {customer_id}",
        "dispatch": dispatch_result,
        "notification": notification.dict(),
    }

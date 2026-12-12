"""
Albasse Shopping Assistant - Google ADK Application
Multi-channel AI shopping assistant with psychological triggers
"""

from .agent import app, root_agent, AlbasseShoppingAgent
from .tools import (
    search_products,
    get_trending,
    get_stock_status,
    recommend_similar,
    style_quiz,
    add_to_cart,
    apply_urgency_discount,
    send_notification,
)

__version__ = "0.1.0"
__all__ = [
    "app",
    "root_agent",
    "AlbasseShoppingAgent",
    "search_products",
    "get_trending",
    "get_stock_status",
    "recommend_similar",
    "style_quiz",
    "add_to_cart",
    "apply_urgency_discount",
    "send_notification",
]

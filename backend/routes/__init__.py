from .assistant_routes import assistant_bp
from .dashboard_routes import dashboard_bp
from .health import health_bp
from .ingredients import ingredients_bp
from .leftover_routes import leftovers_bp
from .recipe_routes import recipes_bp
from .shopping_list_routes import shopping_list_bp

__all__ = [
    "assistant_bp",
    "dashboard_bp",
    "health_bp",
    "ingredients_bp",
    "leftovers_bp",
    "recipes_bp",
    "shopping_list_bp",
]

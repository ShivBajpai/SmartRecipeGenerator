from .assistant_routes import assistant_bp
from .health import health_bp
from .ingredients import ingredients_bp
from .recipe_routes import recipes_bp

__all__ = ["assistant_bp", "health_bp", "ingredients_bp", "recipes_bp"]

"""Routes for AI recipe generation."""

from flask import Blueprint, jsonify, request

from services import (
    GeminiConfigurationError,
    GeminiServiceError,
    generate_recipes,
)
from utils import (
    ValidationError,
    error_response,
    validate_recipe_generation_payload,
)

recipes_bp = Blueprint("recipes", __name__, url_prefix="/api/recipes")


@recipes_bp.route("/generate", methods=["POST"])
def generate_recipe_suggestions():
    """Generate 3 AI recipe suggestions from ingredients and preferences."""
    payload = request.get_json(silent=True)
    try:
        params = validate_recipe_generation_payload(payload)
        recipes = generate_recipes(**params)
    except ValidationError as exc:
        return error_response(exc.message, exc.status_code)
    except (GeminiConfigurationError, GeminiServiceError) as exc:
        return error_response(str(exc), 502)

    return jsonify({
        "success": True,
        "recipes": recipes,
    }), 200

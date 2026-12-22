"""Routes for the Smart Cooking Assistant (substitutions, scaling, and chatbot)."""

from flask import Blueprint, jsonify, request

from services import (
    GeminiConfigurationError,
    GeminiServiceError,
    adjust_servings,
    answer_cooking_question,
    suggest_substitutes,
)
from utils import (
    ValidationError,
    error_response,
    validate_adjust_servings_payload,
    validate_chat_payload,
    validate_substitute_payload,
)

assistant_bp = Blueprint("assistant", __name__, url_prefix="/api")


@assistant_bp.route("/recipes/substitute", methods=["POST"])
def substitute_ingredient():
    """Suggest safe substitutes for a missing ingredient in a recipe."""
    payload = request.get_json(silent=True)
    try:
        params = validate_substitute_payload(payload)
        substitutes = suggest_substitutes(**params)
    except ValidationError as exc:
        return error_response(exc.message, exc.status_code)
    except (GeminiConfigurationError, GeminiServiceError) as exc:
        return error_response(str(exc), 502)

    return jsonify({
        "success": True,
        "recipe_name": params["recipe_name"],
        "missing_ingredient": params["missing_ingredient"],
        "substitutes": substitutes,
    }), 200


@assistant_bp.route("/recipes/adjust", methods=["POST"])
def adjust_recipe_servings():
    """Scale ingredient quantities proportionally in Python."""
    payload = request.get_json(silent=True)
    try:
        params = validate_adjust_servings_payload(payload)
        scaled_ingredients = adjust_servings(**params)
    except ValidationError as exc:
        return error_response(exc.message, exc.status_code)

    return jsonify({
        "success": True,
        "original_servings": params["original_servings"],
        "new_servings": params["new_servings"],
        "ingredients": scaled_ingredients,
    }), 200


@assistant_bp.route("/chat", methods=["POST"])
def cooking_chat():
    """Answer a cooking question using recipe context and Gemini AI."""
    payload = request.get_json(silent=True)
    try:
        params = validate_chat_payload(payload)
        answer = answer_cooking_question(**params)
    except ValidationError as exc:
        return error_response(exc.message, exc.status_code)
    except (GeminiConfigurationError, GeminiServiceError) as exc:
        return error_response(str(exc), 502)

    return jsonify({
        "success": True,
        "answer": answer,
    }), 200

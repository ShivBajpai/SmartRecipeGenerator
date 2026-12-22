"""
Services package.

Exports Gemini AI client initialization and reusable prompt helpers.
"""

from .assistant_service import (
    adjust_servings,
    answer_cooking_question,
    suggest_substitutes,
)
from .gemini_service import (
    ALLOWED_IMAGE_MIME_TYPES,
    GeminiConfigurationError,
    GeminiServiceError,
    generate_content,
    get_gemini_client,
    test_gemini_connection,
    validate_json_response,
)
from .ingredient_service import identify_ingredients_from_image
from .recipe_service import calculate_ingredient_match, generate_recipes

__all__ = [
    "ALLOWED_IMAGE_MIME_TYPES",
    "GeminiConfigurationError",
    "GeminiServiceError",
    "adjust_servings",
    "answer_cooking_question",
    "calculate_ingredient_match",
    "generate_content",
    "generate_recipes",
    "get_gemini_client",
    "identify_ingredients_from_image",
    "suggest_substitutes",
    "test_gemini_connection",
    "validate_json_response",
]

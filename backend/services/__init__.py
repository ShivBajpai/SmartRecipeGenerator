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
from .leftover_service import (
    FOOD_SAFETY_NOTE,
    compute_expiry_info,
    enrich_and_sort_leftovers,
    recommend_leftover_recipes,
)
from .recipe_service import calculate_ingredient_match, generate_recipes
from .shopping_list_service import calculate_missing_shopping_items, normalize_unit

__all__ = [
    "ALLOWED_IMAGE_MIME_TYPES",
    "FOOD_SAFETY_NOTE",
    "GeminiConfigurationError",
    "GeminiServiceError",
    "adjust_servings",
    "answer_cooking_question",
    "calculate_ingredient_match",
    "calculate_missing_shopping_items",
    "compute_expiry_info",
    "enrich_and_sort_leftovers",
    "generate_content",
    "generate_recipes",
    "get_gemini_client",
    "identify_ingredients_from_image",
    "normalize_unit",
    "recommend_leftover_recipes",
    "suggest_substitutes",
    "test_gemini_connection",
    "validate_json_response",
]

"""AI recipe generation service using the shared Gemini client and Python matching."""

from typing import Any
import uuid

from services.gemini_service import GeminiServiceError, generate_content

ALLOWED_DIFFICULTIES = {"easy": "Easy", "medium": "Medium", "hard": "Hard"}


def _normalize_name(name: str) -> str:
    """Normalize an ingredient name for resilient matching."""
    cleaned = name.strip().lower()
    if cleaned.endswith("es") and len(cleaned) > 4:
        # e.g. tomatoes -> tomato, potatoes -> potato
        if cleaned[:-2].endswith(("o", "ch", "sh", "s", "x", "z")):
            return cleaned[:-2]
    if cleaned.endswith("s") and len(cleaned) > 3 and not cleaned.endswith("ss"):
        return cleaned[:-1]
    return cleaned


def _ingredient_matches(recipe_ing: str, available_normalized: list[str]) -> bool:
    """Return True if a recipe ingredient matches any user-provided ingredient."""
    target = _normalize_name(recipe_ing)
    if not target:
        return False

    for avail in available_normalized:
        if not avail:
            continue
        if target == avail or avail in target or target in avail:
            return True
    return False


def calculate_ingredient_match(
    recipe_ingredients: list[dict[str, Any]],
    available_ingredients: list[str],
) -> tuple[list[str], int]:
    """
    Compare recipe ingredients against user's available ingredients in Python.

    Returns (missing_ingredients, match_percentage).
    """
    if not recipe_ingredients:
        return [], 0

    available_norm = [_normalize_name(item) for item in available_ingredients]
    missing: list[str] = []
    matched_count = 0

    for ing in recipe_ingredients:
        ing_name = str(ing.get("name") or "").strip()
        if not ing_name:
            continue
        if _ingredient_matches(ing_name, available_norm):
            matched_count += 1
        else:
            missing.append(ing_name)

    total = len(recipe_ingredients)
    match_percentage = round((matched_count / total) * 100) if total > 0 else 0
    return missing, match_percentage


def _build_recipe_prompt(
    ingredients: list[str],
    cuisine: str,
    diet: str,
    max_time: int,
    servings: int,
) -> str:
    """Build a structured prompt instructing Gemini to generate 3 recipes."""
    ingredients_str = ", ".join(ingredients)
    return (
        f"Generate exactly 3 distinct {cuisine} recipes suitable for a {diet} diet.\n"
        f"Prioritize using these available ingredients: {ingredients_str}.\n"
        f"Constraints:\n"
        f"- Total cooking_time must be <= {max_time} minutes.\n"
        f"- Scale ingredient quantities for {servings} servings.\n"
        f"- Return ONLY valid JSON with a top-level key 'recipes' containing an array of exactly 3 objects.\n"
        f"Each recipe object MUST have:\n"
        f"- 'name': string\n"
        f"- 'description': short 1-2 sentence string\n"
        f"- 'cuisine': string\n"
        f"- 'preparation_time': integer (minutes)\n"
        f"- 'cooking_time': integer (minutes, <= {max_time})\n"
        f"- 'difficulty': one of 'Easy', 'Medium', 'Hard'\n"
        f"- 'servings': integer ({servings})\n"
        f"- 'ingredients': array of objects, each with 'name' (string), 'quantity' (number), and 'unit' (string)\n"
        f"- 'instructions': array of step-by-step strings\n"
        f"- 'substitutions': array of helpful ingredient substitution strings\n"
    )


def _coerce_non_negative_int(value: Any, default: int) -> int:
    """Coerce numeric values to a non-negative integer, or return default."""
    if isinstance(value, bool):
        return default
    if isinstance(value, (int, float)) and value >= 0:
        return int(round(value))
    return default


def _normalize_ingredients_list(raw_ingredients: Any) -> list[dict[str, Any]]:
    """Validate and normalize the recipe's ingredients list."""
    if not isinstance(raw_ingredients, list) or not raw_ingredients:
        raise GeminiServiceError("Recipe is missing a valid ingredients list.")

    normalized: list[dict[str, Any]] = []
    for item in raw_ingredients:
        if isinstance(item, dict):
            name = str(item.get("name") or "").strip()
            if not name:
                continue
            quantity = item.get("quantity", 1)
            if isinstance(quantity, bool) or not isinstance(quantity, (int, float, str)):
                quantity = 1
            unit = str(item.get("unit") or "").strip()
            normalized.append({
                "name": name,
                "quantity": quantity,
                "unit": unit,
            })
        elif isinstance(item, str) and item.strip():
            normalized.append({
                "name": item.strip(),
                "quantity": 1,
                "unit": "",
            })

    if not normalized:
        raise GeminiServiceError("Recipe ingredients list could not be parsed.")
    return normalized


def _normalize_instructions(raw_instructions: Any) -> list[str]:
    """Validate and normalize step-by-step cooking instructions."""
    if not isinstance(raw_instructions, list) or not raw_instructions:
        raise GeminiServiceError("Recipe is missing cooking instructions.")

    steps = [str(step).strip() for step in raw_instructions if str(step).strip()]
    if not steps:
        raise GeminiServiceError("Recipe cooking instructions cannot be empty.")
    return steps


def _normalize_substitutions(raw_substitutions: Any) -> list[Any]:
    """Normalize optional substitution suggestions."""
    if not isinstance(raw_substitutions, list):
        return []
    cleaned: list[Any] = []
    for item in raw_substitutions:
        if isinstance(item, str) and item.strip():
            cleaned.append(item.strip())
        elif isinstance(item, dict) and item:
            cleaned.append(item)
    return cleaned


def validate_and_enrich_recipes(
    raw_result: Any,
    *,
    available_ingredients: list[str],
    requested_cuisine: str,
    requested_servings: int,
    max_time: int,
) -> list[dict[str, Any]]:
    """Validate Gemini's JSON recipes and compute missing ingredients & match percentage."""
    if not isinstance(raw_result, dict):
        raise GeminiServiceError("Gemini returned an invalid recipe payload.")

    raw_recipes = raw_result.get("recipes")
    if not isinstance(raw_recipes, list) or len(raw_recipes) < 3:
        raise GeminiServiceError("Gemini did not return 3 recipe suggestions.")

    enriched: list[dict[str, Any]] = []
    for raw in raw_recipes[:3]:
        if not isinstance(raw, dict):
            raise GeminiServiceError("Invalid recipe entry in Gemini response.")

        name = str(raw.get("name") or "").strip()
        if not name:
            raise GeminiServiceError("A generated recipe is missing its name.")

        description = str(raw.get("description") or "").strip()
        cuisine = str(raw.get("cuisine") or requested_cuisine).strip() or requested_cuisine
        prep_time = _coerce_non_negative_int(raw.get("preparation_time"), 10)
        cook_time = _coerce_non_negative_int(raw.get("cooking_time"), max_time)
        if cook_time <= 0:
            cook_time = min(15, max_time)

        raw_diff = str(raw.get("difficulty") or "Medium").strip().lower()
        difficulty = ALLOWED_DIFFICULTIES.get(raw_diff, "Medium")

        servings = _coerce_non_negative_int(raw.get("servings"), requested_servings)
        if servings <= 0:
            servings = requested_servings

        ingredients = _normalize_ingredients_list(raw.get("ingredients"))
        instructions = _normalize_instructions(raw.get("instructions"))
        substitutions = _normalize_substitutions(raw.get("substitutions"))

        missing_ingredients, match_percentage = calculate_ingredient_match(
            ingredients,
            available_ingredients,
        )

        enriched.append({
            "id": str(uuid.uuid4()),
            "name": name,
            "description": description,
            "cuisine": cuisine,
            "preparation_time": prep_time,
            "cooking_time": cook_time,
            "difficulty": difficulty,
            "servings": servings,
            "ingredients": ingredients,
            "missing_ingredients": missing_ingredients,
            "instructions": instructions,
            "substitutions": substitutions,
            "match_percentage": match_percentage,
        })

    # Prioritize recipes with highest available-ingredient match
    enriched.sort(key=lambda r: r["match_percentage"], reverse=True)
    return enriched


def generate_recipes(
    *,
    ingredients: list[str],
    cuisine: str = "Any",
    diet: str = "Any",
    max_time: int = 45,
    servings: int = 2,
) -> list[dict[str, Any]]:
    """Generate 3 structured recipes using the shared Gemini service."""
    prompt = _build_recipe_prompt(
        ingredients=ingredients,
        cuisine=cuisine,
        diet=diet,
        max_time=max_time,
        servings=servings,
    )

    raw_result = generate_content(
        prompt,
        response_json=True,
        required_keys=["recipes"],
        temperature=0.4,
    )

    return validate_and_enrich_recipes(
        raw_result,
        available_ingredients=ingredients,
        requested_cuisine=cuisine,
        requested_servings=servings,
        max_time=max_time,
    )

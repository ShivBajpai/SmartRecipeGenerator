"""Smart Cooking Assistant service: substitutions, serving scaling, and cooking chat."""

from typing import Any

from services.gemini_service import GeminiServiceError, generate_content


def suggest_substitutes(
    *,
    recipe_name: str,
    missing_ingredient: str,
    diet: str = "Any",
    allergies: list[str] | None = None,
) -> list[dict[str, str]]:
    """
    Use the shared Gemini service to suggest safe, diet-compliant substitutes.
    """
    allergy_note = (
        f"Strictly avoid these allergens: {', '.join(allergies)}. "
        if allergies
        else ""
    )
    prompt = (
        f"Suggest 3 safe, culinary-appropriate substitutes for '{missing_ingredient}' "
        f"in the recipe '{recipe_name}'.\n"
        f"Dietary preference: {diet}. {allergy_note}\n"
        "Do NOT suggest any unsafe, inedible, or diet/allergy-conflicting alternatives.\n"
        "Return ONLY valid JSON with a top-level key 'substitutes' containing an array of objects.\n"
        "Each object MUST have:\n"
        "- 'name': substitute ingredient name (string)\n"
        "- 'suggested_quantity': suggested quantity with unit (string)\n"
        "- 'reason': why this substitute works in the recipe (string)\n"
        "- 'taste_texture_differences': expected taste or texture differences (string)\n"
        "- 'dietary_warnings': relevant dietary or allergen warnings, or 'None' (string)\n"
    )

    result = generate_content(
        prompt,
        response_json=True,
        required_keys=["substitutes"],
        temperature=0.3,
    )

    raw_subs: Any = result.get("substitutes") if isinstance(result, dict) else None
    if not isinstance(raw_subs, list) or not raw_subs:
        raise GeminiServiceError("Gemini did not return valid ingredient substitutes.")

    substitutes: list[dict[str, str]] = []
    for item in raw_subs:
        if not isinstance(item, dict):
            continue
        name = str(item.get("name") or "").strip()
        if not name:
            continue
        substitutes.append({
            "name": name,
            "suggested_quantity": str(item.get("suggested_quantity") or "To taste").strip(),
            "reason": str(item.get("reason") or "").strip(),
            "taste_texture_differences": str(
                item.get("taste_texture_differences") or ""
            ).strip(),
            "dietary_warnings": str(item.get("dietary_warnings") or "None").strip(),
        })

    if not substitutes:
        raise GeminiServiceError("Gemini returned no usable ingredient substitutes.")

    return substitutes


def adjust_servings(
    *,
    original_servings: int | float,
    new_servings: int | float,
    ingredients: list[dict[str, Any]],
) -> list[dict[str, Any]]:
    """
    Scale ingredient quantities in Python using:
    new_quantity = original_quantity * new_servings / original_servings
    """
    scaled: list[dict[str, Any]] = []
    for item in ingredients:
        orig_qty = item["quantity"]
        raw_new_qty = orig_qty * new_servings / original_servings
        rounded = round(raw_new_qty, 2)
        clean_qty: int | float = int(rounded) if rounded.is_integer() else rounded

        scaled.append({
            "name": item["name"],
            "quantity": clean_qty,
            "unit": item.get("unit", ""),
        })
    return scaled


def answer_cooking_question(
    *,
    recipe_name: str,
    ingredients: list[str],
    question: str,
) -> str:
    """Send recipe context and user's cooking question to the shared Gemini service."""
    ingredients_text = ", ".join(ingredients) if ingredients else "Not specified"
    prompt = (
        f"Recipe: {recipe_name}\n"
        f"Available ingredients: {ingredients_text}\n"
        f"User question: {question}\n"
        "Give a clear, practical, beginner-friendly cooking answer."
    )

    return generate_content(
        prompt,
        system_instruction=(
            "You are a helpful, concise culinary assistant. "
            "Focus on safe, practical cooking advice tailored to the given recipe."
        ),
        temperature=0.4,
    )

"""Leftover food expiry tracking and AI recipe recommendation helpers."""

from datetime import date, datetime
from typing import Any

from services.gemini_service import GeminiServiceError, generate_content
from services.recipe_service import (
    _coerce_non_negative_int,
    _normalize_ingredients_list,
    _normalize_instructions,
    calculate_ingredient_match,
)

FOOD_SAFETY_NOTE = (
    "Stored expiry dates are estimates for meal planning only and do not guarantee "
    "that food is safe or unsafe to eat. Always check smell, appearance, texture, "
    "and proper storage temperature before consuming leftovers."
)

EXPIRY_WARNING_DAYS = 3


def compute_expiry_info(
    expiry_date_str: str | None,
    *,
    reference_date: date | None = None,
    warning_days: int = EXPIRY_WARNING_DAYS,
) -> dict[str, Any]:
    """
    Compute days_remaining and expiry_status for a stored YYYY-MM-DD expiry date.

    Note: The returned status reflects date proximity only, not food safety.
    """
    if not expiry_date_str:
        return {
            "days_remaining": None,
            "expiry_status": "unknown",
        }

    today = reference_date or date.today()
    try:
        parsed_date = datetime.strptime(expiry_date_str.strip(), "%Y-%m-%d").date()
    except (ValueError, AttributeError):
        return {
            "days_remaining": None,
            "expiry_status": "unknown",
        }

    days_remaining = (parsed_date - today).days
    if days_remaining < 0:
        status = "expired"
    elif days_remaining == 0:
        status = "expires_today"
    elif days_remaining <= warning_days:
        status = "expiring_soon"
    else:
        status = "fresh"

    return {
        "days_remaining": days_remaining,
        "expiry_status": status,
    }


def enrich_and_sort_leftovers(
    items: list[dict[str, Any]],
    *,
    reference_date: date | None = None,
    warning_days: int = EXPIRY_WARNING_DAYS,
) -> list[dict[str, Any]]:
    """Attach expiry tracking fields and sort soonest-expiring items first."""
    enriched: list[dict[str, Any]] = []
    for item in items:
        expiry_info = compute_expiry_info(
            item.get("expiry_date"),
            reference_date=reference_date,
            warning_days=warning_days,
        )
        enriched.append({
            **item,
            "days_remaining": expiry_info["days_remaining"],
            "expiry_status": expiry_info["expiry_status"],
        })

    # Known expiry dates come first ordered by days_remaining; unknown dates go last
    enriched.sort(
        key=lambda x: (
            x["days_remaining"] is None,
            x["days_remaining"] if x["days_remaining"] is not None else 0,
        )
    )
    return enriched


def _build_leftover_recommendation_prompt(
    prioritized_leftovers: list[dict[str, Any]],
    cuisine: str = "Any",
    diet: str = "Any",
    max_time: int = 30,
) -> str:
    """Build a prompt instructing Gemini to prioritize soon-to-expire leftovers."""
    lines = []
    for item in prioritized_leftovers:
        status = item.get("expiry_status", "unknown")
        days = item.get("days_remaining")
        days_label = f"{days} days remaining" if days is not None else "no expiry date"
        qty = item.get("quantity", "")
        unit = item.get("unit", "")
        lines.append(f"- {item['name']} ({qty} {unit}, {days_label}, status: {status})")

    leftover_list = "\n".join(lines)
    return (
        "Suggest exactly 3 practical recipes that help use up these leftover foods.\n"
        "Prioritize the items that are closest to their stored expiry date first.\n"
        f"Leftovers:\n{leftover_list}\n"
        f"Preferences: cuisine={cuisine}, diet={diet}, max cooking time={max_time} minutes.\n"
        "Do not claim any expired food is safe to eat; assume the user will verify freshness.\n"
        "Return ONLY valid JSON with a top-level key 'recipes' containing an array of exactly 3 objects.\n"
        "Each recipe object MUST have:\n"
        "- 'name': string\n"
        "- 'ingredients': array of objects with 'name' (string), 'quantity' (number), 'unit' (string)\n"
        "- 'instructions': array of step-by-step strings\n"
        "- 'cooking_time': integer (minutes)\n"
    )


def recommend_leftover_recipes(
    leftovers: list[dict[str, Any]],
    *,
    cuisine: str = "Any",
    diet: str = "Any",
    max_time: int = 30,
    reference_date: date | None = None,
) -> dict[str, Any]:
    """
    Recommend 3 recipes prioritizing leftovers closest to their stored expiry date.

    Uses the shared Gemini service and reuses Python ingredient matching.
    """
    if not leftovers:
        raise ValueError("At least one leftover item is required for recommendations.")

    prioritized = enrich_and_sort_leftovers(leftovers, reference_date=reference_date)
    available_names = [
        str(item.get("name") or "").strip()
        for item in prioritized
        if str(item.get("name") or "").strip()
    ]

    prompt = _build_leftover_recommendation_prompt(
        prioritized,
        cuisine=cuisine,
        diet=diet,
        max_time=max_time,
    )

    raw_result = generate_content(
        prompt,
        response_json=True,
        required_keys=["recipes"],
        temperature=0.4,
    )

    raw_recipes = raw_result.get("recipes") if isinstance(raw_result, dict) else None
    if not isinstance(raw_recipes, list) or len(raw_recipes) < 3:
        raise GeminiServiceError("Gemini did not return 3 leftover recipe recommendations.")

    recommendations: list[dict[str, Any]] = []
    for raw in raw_recipes[:3]:
        if not isinstance(raw, dict):
            raise GeminiServiceError("Invalid recipe entry in Gemini response.")

        name = str(raw.get("name") or "").strip()
        if not name:
            raise GeminiServiceError("A recommended recipe is missing its name.")

        ingredients = _normalize_ingredients_list(raw.get("ingredients"))
        instructions = _normalize_instructions(raw.get("instructions"))
        cooking_time = _coerce_non_negative_int(raw.get("cooking_time"), max_time)
        if cooking_time <= 0:
            cooking_time = min(15, max_time)

        missing_ingredients, _ = calculate_ingredient_match(ingredients, available_names)

        recommendations.append({
            "name": name,
            "ingredients": ingredients,
            "instructions": instructions,
            "cooking_time": cooking_time,
            "missing_ingredients": missing_ingredients,
        })

    return {
        "prioritized_leftovers": prioritized,
        "recipes": recommendations,
        "food_safety_note": FOOD_SAFETY_NOTE,
    }

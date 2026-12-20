"""Ingredient-specific AI service helpers using the shared Gemini service."""

from typing import Any

from services.gemini_service import GeminiServiceError, generate_content

IDENTIFY_INGREDIENTS_PROMPT = (
    "Identify all visible food ingredients in this image. "
    "Return ONLY valid JSON with a top-level key 'ingredients' containing an array of objects. "
    "Each object must have 'name' (short ingredient name, e.g. 'Tomato') and "
    "'description' (brief description of what is visible, e.g. 'Fresh ripe red tomatoes'). "
    "If no food ingredients are visible, return {\"ingredients\": []}."
)


def identify_ingredients_from_image(
    image_bytes: bytes,
    image_mime_type: str,
) -> list[dict[str, str]]:
    """
    Use the shared Gemini AI service to identify food ingredients in an image.

    Returns a list of {"name": ..., "description": ...} dictionaries for user
    confirmation without saving anything to Firestore.
    """
    result = generate_content(
        IDENTIFY_INGREDIENTS_PROMPT,
        image_bytes=image_bytes,
        image_mime_type=image_mime_type,
        response_json=True,
        required_keys=["ingredients"],
        temperature=0.2,
    )

    raw_items: Any = result.get("ingredients") if isinstance(result, dict) else None
    if not isinstance(raw_items, list):
        raise GeminiServiceError("Gemini returned an invalid ingredients list.")

    identified: list[dict[str, str]] = []
    for item in raw_items:
        if not isinstance(item, dict):
            continue
        name = str(item.get("name") or "").strip()
        description = str(item.get("description") or "").strip()
        if name:
            identified.append({
                "name": name,
                "description": description,
            })

    return identified

"""Reusable request, ingredient, and upload validation helpers."""

from datetime import datetime
from typing import Any

from services.gemini_service import ALLOWED_IMAGE_MIME_TYPES


class ValidationError(Exception):
    """Raised when incoming request data fails validation."""

    def __init__(self, message: str, status_code: int = 400):
        super().__init__(message)
        self.message = message
        self.status_code = status_code


def extract_user_id(headers: Any, payload: dict[str, Any] | None = None) -> str:
    """
    Extract and validate the requesting user's ID from the X-User-ID header.

    Prevents a caller from spoofing another user via a body `user_id` field.
    """
    user_id = (headers.get("X-User-ID") or "").strip()
    if not user_id:
        raise ValidationError("Missing X-User-ID header.", status_code=401)
    if "/" in user_id:
        raise ValidationError("Invalid X-User-ID header.", status_code=400)

    if isinstance(payload, dict) and "user_id" in payload:
        body_user_id = str(payload.get("user_id") or "").strip()
        if body_user_id and body_user_id != user_id:
            raise ValidationError(
                "You are not allowed to access or modify another user's ingredients.",
                status_code=403,
            )

    return user_id


def validate_expiry_date(value: Any) -> str | None:
    """Validate an optional expiry_date in YYYY-MM-DD format."""
    if value is None:
        return None
    if not isinstance(value, str):
        raise ValidationError("expiry_date must be a string in YYYY-MM-DD format.")

    cleaned = value.strip()
    if not cleaned:
        return None

    try:
        datetime.strptime(cleaned, "%Y-%m-%d")
    except ValueError as exc:
        raise ValidationError(
            "expiry_date must be a valid date in YYYY-MM-DD format."
        ) from exc

    return cleaned


def validate_quantity(value: Any) -> float | int:
    """Validate that quantity is a positive number (excluding booleans)."""
    if isinstance(value, bool) or not isinstance(value, (int, float)):
        raise ValidationError("quantity must be a positive number.")
    if value <= 0:
        raise ValidationError("quantity must be greater than 0.")
    return value


def validate_ingredient_payload(
    data: Any,
    *,
    partial: bool = False,
) -> dict[str, Any]:
    """
    Validate and normalize an ingredient payload for create (partial=False)
    or update (partial=True).
    """
    if not isinstance(data, dict) or not data:
        raise ValidationError("Request body must be a non-empty JSON object.")

    validated: dict[str, Any] = {}

    if not partial or "name" in data:
        raw_name = data.get("name")
        if not isinstance(raw_name, str) or not raw_name.strip():
            raise ValidationError("Ingredient name is required and cannot be empty.")
        validated["name"] = raw_name.strip()

    if not partial or "quantity" in data:
        if "quantity" not in data or data.get("quantity") is None:
            raise ValidationError("quantity is required.")
        validated["quantity"] = validate_quantity(data["quantity"])

    if "unit" in data:
        raw_unit = data.get("unit")
        if raw_unit is not None:
            if not isinstance(raw_unit, str) or not raw_unit.strip():
                raise ValidationError("unit must be a non-empty string.")
            validated["unit"] = raw_unit.strip()
    elif not partial:
        validated["unit"] = "pieces"

    if "category" in data:
        raw_category = data.get("category")
        if raw_category is not None:
            if not isinstance(raw_category, str) or not raw_category.strip():
                raise ValidationError("category must be a non-empty string.")
            validated["category"] = raw_category.strip()
    elif not partial:
        validated["category"] = "Other"

    if "expiry_date" in data:
        validated["expiry_date"] = validate_expiry_date(data.get("expiry_date"))
    elif not partial:
        validated["expiry_date"] = None

    if partial and not validated:
        raise ValidationError("At least one valid ingredient field must be provided.")

    return validated


def validate_uploaded_image(
    file_storage: Any,
    max_size_bytes: int,
) -> tuple[bytes, str]:
    """Validate an uploaded Werkzeug FileStorage image and return (bytes, mime_type)."""
    if file_storage is None or not getattr(file_storage, "filename", ""):
        raise ValidationError("An image file is required in the 'image' field.")

    mime_type = (getattr(file_storage, "mimetype", "") or "").lower().strip()
    if mime_type == "image/jpg":
        mime_type = "image/jpeg"

    if mime_type not in ALLOWED_IMAGE_MIME_TYPES:
        allowed = ", ".join(sorted(ALLOWED_IMAGE_MIME_TYPES))
        raise ValidationError(
            f"Unsupported image format '{mime_type or 'unknown'}'. Allowed: {allowed}."
        )

    image_bytes = file_storage.read()
    if not image_bytes:
        raise ValidationError("Uploaded image file is empty.")

    if len(image_bytes) > max_size_bytes:
        max_mb = round(max_size_bytes / (1024 * 1024), 2)
        raise ValidationError(
            f"Image file exceeds the maximum allowed size of {max_mb} MB.",
            status_code=413,
        )

    return image_bytes, mime_type


def validate_recipe_generation_payload(data: Any) -> dict[str, Any]:
    """Validate and normalize input payload for POST /api/recipes/generate."""
    if not isinstance(data, dict) or not data:
        raise ValidationError("Request body must be a non-empty JSON object.")

    raw_ingredients = data.get("ingredients")
    if not isinstance(raw_ingredients, list) or len(raw_ingredients) == 0:
        raise ValidationError("ingredients must be a non-empty list of ingredient names.")

    cleaned_ingredients: list[str] = []
    seen: set[str] = set()
    for item in raw_ingredients:
        if not isinstance(item, str) or not item.strip():
            raise ValidationError("Each ingredient must be a non-empty string.")
        normalized = item.strip()
        key = normalized.lower()
        if key not in seen:
            seen.add(key)
            cleaned_ingredients.append(normalized)

    cuisine = data.get("cuisine", "Any")
    if cuisine is None or (isinstance(cuisine, str) and not cuisine.strip()):
        cuisine = "Any"
    elif not isinstance(cuisine, str):
        raise ValidationError("cuisine must be a string.")
    else:
        cuisine = cuisine.strip()

    diet = data.get("diet", "Any")
    if diet is None or (isinstance(diet, str) and not diet.strip()):
        diet = "Any"
    elif not isinstance(diet, str):
        raise ValidationError("diet must be a string.")
    else:
        diet = diet.strip()

    max_time = data.get("max_time", 45)
    if isinstance(max_time, bool) or not isinstance(max_time, int) or max_time <= 0:
        raise ValidationError("max_time must be a positive integer (in minutes).")

    servings = data.get("servings", 2)
    if isinstance(servings, bool) or not isinstance(servings, int) or servings <= 0:
        raise ValidationError("servings must be a positive integer.")

    return {
        "ingredients": cleaned_ingredients,
        "cuisine": cuisine,
        "diet": diet,
        "max_time": max_time,
        "servings": servings,
    }


def validate_substitute_payload(data: Any) -> dict[str, Any]:
    """Validate input payload for POST /api/recipes/substitute."""
    if not isinstance(data, dict) or not data:
        raise ValidationError("Request body must be a non-empty JSON object.")

    recipe_name = data.get("recipe_name")
    if not isinstance(recipe_name, str) or not recipe_name.strip():
        raise ValidationError("recipe_name is required and cannot be empty.")

    missing_ingredient = data.get("missing_ingredient")
    if not isinstance(missing_ingredient, str) or not missing_ingredient.strip():
        raise ValidationError("missing_ingredient is required and cannot be empty.")

    diet = data.get("diet", "Any")
    if diet is None or (isinstance(diet, str) and not diet.strip()):
        diet = "Any"
    elif not isinstance(diet, str):
        raise ValidationError("diet must be a string.")
    else:
        diet = diet.strip()

    raw_allergies = data.get("allergies", [])
    if raw_allergies is None:
        raw_allergies = []
    if not isinstance(raw_allergies, list):
        raise ValidationError("allergies must be a list of strings.")
    allergies: list[str] = []
    for item in raw_allergies:
        if not isinstance(item, str) or not item.strip():
            raise ValidationError("Each allergy must be a non-empty string.")
        allergies.append(item.strip())

    return {
        "recipe_name": recipe_name.strip(),
        "missing_ingredient": missing_ingredient.strip(),
        "diet": diet,
        "allergies": allergies,
    }


def validate_adjust_servings_payload(data: Any) -> dict[str, Any]:
    """Validate input payload for POST /api/recipes/adjust."""
    if not isinstance(data, dict) or not data:
        raise ValidationError("Request body must be a non-empty JSON object.")

    orig = data.get("original_servings")
    if isinstance(orig, bool) or not isinstance(orig, (int, float)) or orig <= 0:
        raise ValidationError("original_servings must be a positive number.")

    new = data.get("new_servings")
    if isinstance(new, bool) or not isinstance(new, (int, float)) or new <= 0:
        raise ValidationError("new_servings must be a positive number.")

    raw_ingredients = data.get("ingredients")
    if not isinstance(raw_ingredients, list) or len(raw_ingredients) == 0:
        raise ValidationError("ingredients must be a non-empty list.")

    cleaned_ingredients: list[dict[str, Any]] = []
    for item in raw_ingredients:
        if not isinstance(item, dict):
            raise ValidationError("Each ingredient must be a JSON object.")
        name = item.get("name")
        if not isinstance(name, str) or not name.strip():
            raise ValidationError("Each ingredient must have a non-empty name.")
        qty = validate_quantity(item.get("quantity"))
        unit = item.get("unit", "")
        if unit is None:
            unit = ""
        elif not isinstance(unit, str):
            raise ValidationError("Ingredient unit must be a string.")
        cleaned_ingredients.append({
            "name": name.strip(),
            "quantity": qty,
            "unit": unit.strip(),
        })

    return {
        "original_servings": orig,
        "new_servings": new,
        "ingredients": cleaned_ingredients,
    }


def validate_chat_payload(data: Any) -> dict[str, Any]:
    """Validate input payload for POST /api/chat."""
    if not isinstance(data, dict) or not data:
        raise ValidationError("Request body must be a non-empty JSON object.")

    question = data.get("question")
    if not isinstance(question, str) or not question.strip():
        raise ValidationError("question is required and cannot be empty.")

    recipe_name = data.get("recipe_name")
    if not isinstance(recipe_name, str) or not recipe_name.strip():
        raise ValidationError("recipe_name is required and cannot be empty.")

    raw_ingredients = data.get("ingredients", [])
    if raw_ingredients is None:
        raw_ingredients = []
    if not isinstance(raw_ingredients, list):
        raise ValidationError("ingredients must be a list of strings.")

    ingredients: list[str] = []
    for item in raw_ingredients:
        if not isinstance(item, str) or not item.strip():
            raise ValidationError("Each ingredient must be a non-empty string.")
        ingredients.append(item.strip())

    return {
        "recipe_name": recipe_name.strip(),
        "ingredients": ingredients,
        "question": question.strip(),
    }


def validate_leftover_payload(
    data: Any,
    *,
    partial: bool = False,
) -> dict[str, Any]:
    """Validate and normalize a leftover food payload for create or update."""
    if not isinstance(data, dict) or not data:
        raise ValidationError("Request body must be a non-empty JSON object.")

    validated: dict[str, Any] = {}

    if not partial or "name" in data:
        raw_name = data.get("name")
        if not isinstance(raw_name, str) or not raw_name.strip():
            raise ValidationError("Leftover name is required and cannot be empty.")
        validated["name"] = raw_name.strip()

    if not partial or "quantity" in data:
        if "quantity" not in data or data.get("quantity") is None:
            raise ValidationError("quantity is required.")
        validated["quantity"] = validate_quantity(data["quantity"])

    if "unit" in data:
        raw_unit = data.get("unit")
        if raw_unit is not None:
            if not isinstance(raw_unit, str) or not raw_unit.strip():
                raise ValidationError("unit must be a non-empty string.")
            validated["unit"] = raw_unit.strip()
    elif not partial:
        validated["unit"] = "servings"

    if "expiry_date" in data:
        validated["expiry_date"] = validate_expiry_date(data.get("expiry_date"))
    elif not partial:
        validated["expiry_date"] = None

    if partial and not validated:
        raise ValidationError("At least one valid leftover field must be provided.")

    return validated


def validate_shopping_list_payload(data: Any) -> dict[str, Any]:
    """Validate input payload for POST /api/shopping-list."""
    if not isinstance(data, dict) or not data:
        raise ValidationError("Request body must be a non-empty JSON object.")

    recipe_id = data.get("recipe_id")
    if recipe_id is not None:
        if not isinstance(recipe_id, str) or not recipe_id.strip():
            raise ValidationError("recipe_id must be a non-empty string if provided.")
        recipe_id = recipe_id.strip()

    raw_ingredients = data.get("recipe_ingredients")
    if not isinstance(raw_ingredients, list) or len(raw_ingredients) == 0:
        raise ValidationError("recipe_ingredients must be a non-empty list.")

    cleaned: list[dict[str, Any]] = []
    for item in raw_ingredients:
        if not isinstance(item, dict):
            raise ValidationError("Each recipe ingredient must be a JSON object.")
        name = item.get("name")
        if not isinstance(name, str) or not name.strip():
            raise ValidationError("Each recipe ingredient must have a non-empty name.")
        qty = validate_quantity(item.get("quantity"))
        unit = item.get("unit", "")
        if unit is None:
            unit = ""
        elif not isinstance(unit, str):
            raise ValidationError("Ingredient unit must be a string.")
        cleaned.append({
            "name": name.strip(),
            "quantity": qty,
            "unit": unit.strip(),
        })

    return {
        "recipe_id": recipe_id,
        "recipe_ingredients": cleaned,
    }


def validate_purchased_status_payload(data: Any) -> bool:
    """Validate input payload for PATCH /api/shopping-list/<item_id>."""
    if not isinstance(data, dict) or "purchased" not in data:
        raise ValidationError("Request body must include a boolean 'purchased' field.")
    purchased = data["purchased"]
    if not isinstance(purchased, bool):
        raise ValidationError("'purchased' must be a boolean (true or false).")
    return purchased

"""Routes for manual ingredient CRUD and AI image identification."""

from flask import Blueprint, current_app, jsonify, request

from database import (
    FirebaseInitializationError,
    FirestoreOperationError,
    add_user_document,
    delete_user_document,
    get_user_documents,
    update_user_document,
)
from services import (
    GeminiConfigurationError,
    GeminiServiceError,
    identify_ingredients_from_image,
)
from utils import (
    ValidationError,
    error_response,
    extract_user_id,
    validate_ingredient_payload,
    validate_uploaded_image,
)

ingredients_bp = Blueprint("ingredients", __name__, url_prefix="/api/ingredients")

INGREDIENTS_COLLECTION = "ingredients"


def _get_json_body():
    """Parse JSON body safely, returning None if missing or malformed."""
    return request.get_json(silent=True)


@ingredients_bp.route("", methods=["POST"])
def create_ingredient():
    """Add a new ingredient under the current user's Firestore document."""
    payload = _get_json_body()
    try:
        user_id = extract_user_id(request.headers, payload)
        validated = validate_ingredient_payload(payload, partial=False)
        created = add_user_document(user_id, INGREDIENTS_COLLECTION, validated)
    except ValidationError as exc:
        return error_response(exc.message, exc.status_code)
    except (FirebaseInitializationError, FirestoreOperationError) as exc:
        return error_response(str(exc), 503)

    return jsonify({
        "success": True,
        "message": "Ingredient added",
        "data": created,
    }), 201


@ingredients_bp.route("", methods=["GET"])
def list_ingredients():
    """Return all ingredients belonging to the current user."""
    try:
        user_id = extract_user_id(request.headers)
        items = get_user_documents(user_id, INGREDIENTS_COLLECTION)
    except ValidationError as exc:
        return error_response(exc.message, exc.status_code)
    except (FirebaseInitializationError, FirestoreOperationError) as exc:
        return error_response(str(exc), 503)

    return jsonify({
        "success": True,
        "data": items,
    }), 200


@ingredients_bp.route("/<ingredient_id>", methods=["PUT"])
def update_ingredient(ingredient_id: str):
    """Update an existing ingredient owned by the current user."""
    payload = _get_json_body()
    try:
        user_id = extract_user_id(request.headers, payload)
        validated = validate_ingredient_payload(payload, partial=True)
        updated = update_user_document(
            user_id,
            INGREDIENTS_COLLECTION,
            ingredient_id,
            validated,
        )
    except ValidationError as exc:
        return error_response(exc.message, exc.status_code)
    except ValueError as exc:
        return error_response(str(exc), 400)
    except (FirebaseInitializationError, FirestoreOperationError) as exc:
        return error_response(str(exc), 503)

    if updated is None:
        return error_response("Ingredient not found.", 404)

    return jsonify({
        "success": True,
        "message": "Ingredient updated",
        "data": updated,
    }), 200


@ingredients_bp.route("/<ingredient_id>", methods=["DELETE"])
def delete_ingredient(ingredient_id: str):
    """Delete an existing ingredient owned by the current user."""
    try:
        user_id = extract_user_id(request.headers)
        deleted = delete_user_document(user_id, INGREDIENTS_COLLECTION, ingredient_id)
    except ValidationError as exc:
        return error_response(exc.message, exc.status_code)
    except ValueError as exc:
        return error_response(str(exc), 400)
    except (FirebaseInitializationError, FirestoreOperationError) as exc:
        return error_response(str(exc), 503)

    if not deleted:
        return error_response("Ingredient not found.", 404)

    return jsonify({
        "success": True,
        "message": "Ingredient deleted",
    }), 200


@ingredients_bp.route("/identify", methods=["POST"])
def identify_ingredients():
    """Identify visible food ingredients from an uploaded image for user confirmation."""
    try:
        extract_user_id(request.headers)
        image_file = request.files.get("image")
        max_bytes = current_app.config["MAX_IMAGE_SIZE_BYTES"]
        image_bytes, mime_type = validate_uploaded_image(image_file, max_bytes)
        identified = identify_ingredients_from_image(image_bytes, mime_type)
    except ValidationError as exc:
        return error_response(exc.message, exc.status_code)
    except (GeminiConfigurationError, GeminiServiceError) as exc:
        return error_response(str(exc), 502)

    return jsonify({
        "success": True,
        "data": {
            "ingredients": identified,
            "confirmed": False,
        },
    }), 200

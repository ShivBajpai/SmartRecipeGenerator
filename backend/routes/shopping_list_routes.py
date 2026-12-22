"""Routes for Smart Shopping List generation and management."""

from flask import Blueprint, jsonify, request

from database import (
    FirebaseInitializationError,
    FirestoreOperationError,
    add_user_document,
    delete_user_document,
    get_user_documents,
    update_user_document,
)
from services import calculate_missing_shopping_items
from utils import (
    ValidationError,
    error_response,
    extract_user_id,
    validate_purchased_status_payload,
    validate_shopping_list_payload,
)

shopping_list_bp = Blueprint("shopping_list", __name__, url_prefix="/api/shopping-list")

INGREDIENTS_COLLECTION = "ingredients"
SHOPPING_LIST_COLLECTION = "shopping_list"


def _get_json_body():
    """Parse JSON body safely, returning None if missing or malformed."""
    return request.get_json(silent=True)


@shopping_list_bp.route("", methods=["POST"])
def generate_shopping_list():
    """
    Compare recipe_ingredients against the user's Firestore pantry inventory
    and save missing items to users/{user_id}/shopping_list.
    """
    payload = _get_json_body()
    try:
        user_id = extract_user_id(request.headers, payload)
        params = validate_shopping_list_payload(payload)
        pantry_items = get_user_documents(user_id, INGREDIENTS_COLLECTION)
        existing_items = get_user_documents(user_id, SHOPPING_LIST_COLLECTION)

        to_create, to_update = calculate_missing_shopping_items(
            recipe_ingredients=params["recipe_ingredients"],
            pantry_ingredients=pantry_items,
            existing_shopping_items=existing_items,
            recipe_id=params["recipe_id"],
        )

        added_items = []
        for item_data in to_create:
            created = add_user_document(user_id, SHOPPING_LIST_COLLECTION, item_data)
            added_items.append(created)

        updated_items = []
        for item_id, updates in to_update:
            updated = update_user_document(
                user_id,
                SHOPPING_LIST_COLLECTION,
                item_id,
                updates,
            )
            if updated is not None:
                updated_items.append(updated)

        shopping_list = get_user_documents(user_id, SHOPPING_LIST_COLLECTION)
    except ValidationError as exc:
        return error_response(exc.message, exc.status_code)
    except (FirebaseInitializationError, FirestoreOperationError) as exc:
        return error_response(str(exc), 503)

    status_code = 201 if (added_items or updated_items) else 200
    return jsonify({
        "success": True,
        "recipe_id": params["recipe_id"],
        "added_items": added_items,
        "updated_items": updated_items,
        "shopping_list": shopping_list,
    }), status_code


@shopping_list_bp.route("", methods=["GET"])
def get_shopping_list():
    """Return all shopping list items belonging to the current user."""
    try:
        user_id = extract_user_id(request.headers)
        items = get_user_documents(user_id, SHOPPING_LIST_COLLECTION)
    except ValidationError as exc:
        return error_response(exc.message, exc.status_code)
    except (FirebaseInitializationError, FirestoreOperationError) as exc:
        return error_response(str(exc), 503)

    return jsonify({
        "success": True,
        "data": items,
    }), 200


@shopping_list_bp.route("/<item_id>", methods=["PATCH"])
def update_purchased_status(item_id: str):
    """Toggle/set the purchased status of a shopping list item."""
    payload = _get_json_body()
    try:
        user_id = extract_user_id(request.headers, payload)
        purchased = validate_purchased_status_payload(payload)
        updated = update_user_document(
            user_id,
            SHOPPING_LIST_COLLECTION,
            item_id,
            {"purchased": purchased},
        )
    except ValidationError as exc:
        return error_response(exc.message, exc.status_code)
    except ValueError as exc:
        return error_response(str(exc), 400)
    except (FirebaseInitializationError, FirestoreOperationError) as exc:
        return error_response(str(exc), 503)

    if updated is None:
        return error_response("Shopping list item not found.", 404)

    return jsonify({
        "success": True,
        "message": "Shopping list item updated",
        "data": updated,
    }), 200


@shopping_list_bp.route("/<item_id>", methods=["DELETE"])
def delete_shopping_list_item(item_id: str):
    """Delete a shopping list item owned by the current user."""
    try:
        user_id = extract_user_id(request.headers)
        deleted = delete_user_document(user_id, SHOPPING_LIST_COLLECTION, item_id)
    except ValidationError as exc:
        return error_response(exc.message, exc.status_code)
    except ValueError as exc:
        return error_response(str(exc), 400)
    except (FirebaseInitializationError, FirestoreOperationError) as exc:
        return error_response(str(exc), 503)

    if not deleted:
        return error_response("Shopping list item not found.", 404)

    return jsonify({
        "success": True,
        "message": "Shopping list item deleted",
    }), 200

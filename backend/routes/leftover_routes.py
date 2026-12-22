"""Routes for Leftover Food Manager CRUD, expiry tracking, and AI recommendations."""

from flask import Blueprint, jsonify, request

from database import (
    FirebaseInitializationError,
    FirestoreOperationError,
    add_user_document,
    delete_user_document,
    get_user_documents,
    update_user_document,
)
from services import (
    FOOD_SAFETY_NOTE,
    GeminiConfigurationError,
    GeminiServiceError,
    compute_expiry_info,
    enrich_and_sort_leftovers,
    recommend_leftover_recipes,
)
from utils import (
    ValidationError,
    error_response,
    extract_user_id,
    validate_leftover_payload,
)

leftovers_bp = Blueprint("leftovers", __name__, url_prefix="/api/leftovers")

LEFTOVERS_COLLECTION = "leftovers"


def _get_json_body():
    """Parse JSON body safely, returning None if missing or malformed."""
    return request.get_json(silent=True)


@leftovers_bp.route("", methods=["POST"])
def create_leftover():
    """Add a new leftover item under the current user's Firestore subcollection."""
    payload = _get_json_body()
    try:
        user_id = extract_user_id(request.headers, payload)
        validated = validate_leftover_payload(payload, partial=False)
        created = add_user_document(user_id, LEFTOVERS_COLLECTION, validated)
    except ValidationError as exc:
        return error_response(exc.message, exc.status_code)
    except (FirebaseInitializationError, FirestoreOperationError) as exc:
        return error_response(str(exc), 503)

    expiry_info = compute_expiry_info(created.get("expiry_date"))
    return jsonify({
        "success": True,
        "message": "Leftover item added",
        "data": {**created, **expiry_info},
        "food_safety_note": FOOD_SAFETY_NOTE,
    }), 201


@leftovers_bp.route("", methods=["GET"])
def list_leftovers():
    """Return all leftovers for the current user enriched with expiry tracking."""
    try:
        user_id = extract_user_id(request.headers)
        items = get_user_documents(user_id, LEFTOVERS_COLLECTION)
    except ValidationError as exc:
        return error_response(exc.message, exc.status_code)
    except (FirebaseInitializationError, FirestoreOperationError) as exc:
        return error_response(str(exc), 503)

    enriched = enrich_and_sort_leftovers(items)
    expiring_soon = [
        item for item in enriched
        if item["expiry_status"] in ("expired", "expires_today", "expiring_soon")
    ]

    return jsonify({
        "success": True,
        "data": enriched,
        "expiring_items": expiring_soon,
        "food_safety_note": FOOD_SAFETY_NOTE,
    }), 200


@leftovers_bp.route("/<leftover_id>", methods=["PUT"])
def update_leftover(leftover_id: str):
    """Update an existing leftover item owned by the current user."""
    payload = _get_json_body()
    try:
        user_id = extract_user_id(request.headers, payload)
        validated = validate_leftover_payload(payload, partial=True)
        updated = update_user_document(
            user_id,
            LEFTOVERS_COLLECTION,
            leftover_id,
            validated,
        )
    except ValidationError as exc:
        return error_response(exc.message, exc.status_code)
    except ValueError as exc:
        return error_response(str(exc), 400)
    except (FirebaseInitializationError, FirestoreOperationError) as exc:
        return error_response(str(exc), 503)

    if updated is None:
        return error_response("Leftover item not found.", 404)

    expiry_info = compute_expiry_info(updated.get("expiry_date"))
    return jsonify({
        "success": True,
        "message": "Leftover item updated",
        "data": {**updated, **expiry_info},
        "food_safety_note": FOOD_SAFETY_NOTE,
    }), 200


@leftovers_bp.route("/<leftover_id>", methods=["DELETE"])
def delete_leftover(leftover_id: str):
    """Delete an existing leftover item owned by the current user."""
    try:
        user_id = extract_user_id(request.headers)
        deleted = delete_user_document(user_id, LEFTOVERS_COLLECTION, leftover_id)
    except ValidationError as exc:
        return error_response(exc.message, exc.status_code)
    except ValueError as exc:
        return error_response(str(exc), 400)
    except (FirebaseInitializationError, FirestoreOperationError) as exc:
        return error_response(str(exc), 503)

    if not deleted:
        return error_response("Leftover item not found.", 404)

    return jsonify({
        "success": True,
        "message": "Leftover item deleted",
    }), 200


@leftovers_bp.route("/recommend", methods=["POST"])
def recommend_from_leftovers():
    """Recommend 3 recipes prioritizing leftovers nearing their stored expiry date."""
    payload = _get_json_body() or {}
    try:
        user_id = extract_user_id(request.headers, payload if isinstance(payload, dict) else None)
        leftovers = get_user_documents(user_id, LEFTOVERS_COLLECTION)
    except ValidationError as exc:
        return error_response(exc.message, exc.status_code)
    except (FirebaseInitializationError, FirestoreOperationError) as exc:
        return error_response(str(exc), 503)

    if not leftovers:
        return error_response(
            "No leftovers found. Add leftover items before requesting recommendations.",
            400,
        )

    cuisine = str(payload.get("cuisine") or "Any").strip() if isinstance(payload, dict) else "Any"
    diet = str(payload.get("diet") or "Any").strip() if isinstance(payload, dict) else "Any"
    raw_max_time = payload.get("max_time", 30) if isinstance(payload, dict) else 30
    if isinstance(raw_max_time, bool) or not isinstance(raw_max_time, int) or raw_max_time <= 0:
        return error_response("max_time must be a positive integer (in minutes).", 400)

    try:
        result = recommend_leftover_recipes(
            leftovers,
            cuisine=cuisine or "Any",
            diet=diet or "Any",
            max_time=raw_max_time,
        )
    except (GeminiConfigurationError, GeminiServiceError) as exc:
        return error_response(str(exc), 502)

    return jsonify({
        "success": True,
        **result,
    }), 200

"""Routes for User Dashboard, Favourites, Cooking History, and User Preferences."""

from flask import Blueprint, g, jsonify, request

from database import (
    FirebaseInitializationError,
    FirestoreOperationError,
    add_user_document,
    delete_user_document,
    get_user_documents,
    get_user_preferences,
    get_user_profile,
    save_user_preferences,
    upsert_user_profile,
)
from services import FOOD_SAFETY_NOTE, enrich_and_sort_leftovers
from utils import (
    ValidationError,
    error_response,
    get_authenticated_user_id,
    require_auth,
    validate_favourite_payload,
    validate_history_payload,
    validate_preferences_payload,
)

dashboard_bp = Blueprint("dashboard", __name__, url_prefix="/api")

INGREDIENTS_COLLECTION = "ingredients"
LEFTOVERS_COLLECTION = "leftovers"
FAVOURITES_COLLECTION = "favourites"
HISTORY_COLLECTION = "history"


def _get_json_body():
    """Parse JSON body safely, returning None if missing or malformed."""
    return request.get_json(silent=True)


def _sort_newest_first(items: list[dict]) -> list[dict]:
    """Sort Firestore records newest-first using created_at ISO timestamps."""
    return sorted(
        items,
        key=lambda item: str(item.get("created_at") or ""),
        reverse=True,
    )


@dashboard_bp.route("/auth/sync", methods=["POST"])
@require_auth
def sync_authenticated_user():
    """Store or update the verified Google user's profile in Firestore on login."""
    try:
        user_id = get_authenticated_user_id()
        stored = upsert_user_profile(user_id, g.user)
    except (FirebaseInitializationError, FirestoreOperationError) as exc:
        return error_response(str(exc), 503)

    return jsonify({
        "success": True,
        "message": "User account synced",
        "user": stored,
    }), 200


@dashboard_bp.route("/auth/me", methods=["GET"])
@require_auth
def get_authenticated_user():
    """Return the currently authenticated user's stored profile and preferences."""
    try:
        user_id = get_authenticated_user_id()
        stored = get_user_profile(user_id)
    except (FirebaseInitializationError, FirestoreOperationError) as exc:
        return error_response(str(exc), 503)

    if stored is None:
        return jsonify({
            "success": True,
            "user": {**g.user, "preferences": {}},
        }), 200

    return jsonify({
        "success": True,
        "user": stored,
    }), 200


@dashboard_bp.route("/dashboard", methods=["GET"])
@require_auth
def get_dashboard():
    """Return aggregated dashboard data for the authenticated user."""
    try:
        user_id = get_authenticated_user_id()
        ingredients = get_user_documents(user_id, INGREDIENTS_COLLECTION)
        leftovers = get_user_documents(user_id, LEFTOVERS_COLLECTION)
        favourites = get_user_documents(user_id, FAVOURITES_COLLECTION)
        history = get_user_documents(user_id, HISTORY_COLLECTION)
        preferences = get_user_preferences(user_id)
    except (FirebaseInitializationError, FirestoreOperationError) as exc:
        return error_response(str(exc), 503)

    # Combine ingredients and leftovers to surface anything nearing stored expiry dates
    all_tracked = [
        {**item, "source": "ingredient"} for item in ingredients
    ] + [
        {**item, "source": "leftover"} for item in leftovers
    ]
    enriched_tracked = enrich_and_sort_leftovers(all_tracked)
    expiring_ingredients = [
        item for item in enriched_tracked
        if item["expiry_status"] in ("expired", "expires_today", "expiring_soon")
    ]

    recent_recipes = _sort_newest_first(history)[:5]
    sorted_favourites = _sort_newest_first(favourites)

    return jsonify({
        "success": True,
        "user": {
            **g.user,
            "preferences": preferences,
        },
        "statistics": {
            "total_ingredients": len(ingredients),
            "total_favourites": len(favourites),
            "total_recipes_generated": len(history),
            "expiring_ingredients": len(expiring_ingredients),
        },
        "recent_recipes": recent_recipes,
        "favourites": sorted_favourites,
        "expiring_ingredients": expiring_ingredients,
        "food_safety_note": FOOD_SAFETY_NOTE,
    }), 200


@dashboard_bp.route("/favourites", methods=["POST"])
@require_auth
def add_favourite():
    """Save a recipe to the authenticated user's favourites subcollection."""
    payload = _get_json_body()
    try:
        user_id = get_authenticated_user_id()
        validated = validate_favourite_payload(payload)
        existing = get_user_documents(user_id, FAVOURITES_COLLECTION)

        recipe_id = validated.get("recipe_id")
        if recipe_id:
            for item in existing:
                if item.get("recipe_id") == recipe_id:
                    return error_response("Recipe is already in favourites.", 409)

        created = add_user_document(user_id, FAVOURITES_COLLECTION, validated)
    except ValidationError as exc:
        return error_response(exc.message, exc.status_code)
    except (FirebaseInitializationError, FirestoreOperationError) as exc:
        return error_response(str(exc), 503)

    return jsonify({
        "success": True,
        "message": "Recipe added to favourites",
        "data": created,
    }), 201


@dashboard_bp.route("/favourites", methods=["GET"])
@require_auth
def list_favourites():
    """Return all favourite recipes for the authenticated user."""
    try:
        user_id = get_authenticated_user_id()
        items = get_user_documents(user_id, FAVOURITES_COLLECTION)
    except (FirebaseInitializationError, FirestoreOperationError) as exc:
        return error_response(str(exc), 503)

    return jsonify({
        "success": True,
        "data": _sort_newest_first(items),
    }), 200


@dashboard_bp.route("/favourites/<favourite_id>", methods=["DELETE"])
@require_auth
def delete_favourite(favourite_id: str):
    """Remove a recipe from the authenticated user's favourites."""
    try:
        user_id = get_authenticated_user_id()
        deleted = delete_user_document(user_id, FAVOURITES_COLLECTION, favourite_id)
    except ValueError as exc:
        return error_response(str(exc), 400)
    except (FirebaseInitializationError, FirestoreOperationError) as exc:
        return error_response(str(exc), 503)

    if not deleted:
        return error_response("Favourite recipe not found.", 404)

    return jsonify({
        "success": True,
        "message": "Recipe removed from favourites",
    }), 200


@dashboard_bp.route("/history", methods=["POST"])
@require_auth
def save_history():
    """Save a generated recipe that the user chose to keep in their history."""
    payload = _get_json_body()
    try:
        user_id = get_authenticated_user_id()
        validated = validate_history_payload(payload)
        created = add_user_document(user_id, HISTORY_COLLECTION, validated)
    except ValidationError as exc:
        return error_response(exc.message, exc.status_code)
    except (FirebaseInitializationError, FirestoreOperationError) as exc:
        return error_response(str(exc), 503)

    return jsonify({
        "success": True,
        "message": "Recipe saved to history",
        "data": created,
    }), 201


@dashboard_bp.route("/history", methods=["GET"])
@require_auth
def list_history():
    """Return the authenticated user's cooking history (newest first)."""
    try:
        user_id = get_authenticated_user_id()
        items = get_user_documents(user_id, HISTORY_COLLECTION)
    except (FirebaseInitializationError, FirestoreOperationError) as exc:
        return error_response(str(exc), 503)

    return jsonify({
        "success": True,
        "data": _sort_newest_first(items),
    }), 200


@dashboard_bp.route("/preferences", methods=["GET"])
@require_auth
def get_preferences():
    """Return the authenticated user's saved preferences."""
    try:
        user_id = get_authenticated_user_id()
        preferences = get_user_preferences(user_id)
    except (FirebaseInitializationError, FirestoreOperationError) as exc:
        return error_response(str(exc), 503)

    return jsonify({
        "success": True,
        "data": preferences,
    }), 200


@dashboard_bp.route("/preferences", methods=["PUT"])
@require_auth
def update_preferences():
    """Update the authenticated user's saved preferences."""
    payload = _get_json_body()
    try:
        user_id = get_authenticated_user_id()
        validated = validate_preferences_payload(payload)
        saved = save_user_preferences(user_id, validated)
    except ValidationError as exc:
        return error_response(exc.message, exc.status_code)
    except (FirebaseInitializationError, FirestoreOperationError) as exc:
        return error_response(str(exc), 503)

    return jsonify({
        "success": True,
        "message": "Preferences updated",
        "data": saved,
    }), 200

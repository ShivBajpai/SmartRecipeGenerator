"""Firebase Admin SDK initialization and user-scoped Firestore helpers."""

from datetime import datetime, timezone
import logging
import os
from typing import Any

import firebase_admin
from firebase_admin import credentials, firestore
from firebase_admin.exceptions import FirebaseError

from config import Config

logger = logging.getLogger(__name__)

# Subcollections allowed under users/{user_id}
ALLOWED_USER_SUBCOLLECTIONS = frozenset({
    "ingredients",
    "favourites",
    "history",
    "leftovers",
    "shopping_list",
})

# Cached Firestore client so we only initialize once
_db_client = None


class FirebaseInitializationError(Exception):
    """Raised when Firebase Admin SDK cannot be initialized."""


class FirestoreOperationError(Exception):
    """Raised when a Firestore read or write operation fails."""


def _resolve_credentials_path(raw_path: str) -> str:
    """Resolve a relative credentials path against the backend directory."""
    if os.path.isabs(raw_path):
        return raw_path

    backend_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    candidate = os.path.join(backend_dir, raw_path)
    if os.path.exists(candidate):
        return candidate
    return os.path.abspath(raw_path)


def initialize_firebase():
    """Initialize Firebase Admin SDK once and return the Firestore client."""
    global _db_client

    if _db_client is not None:
        return _db_client

    if not firebase_admin._apps:
        raw_path = os.getenv("FIREBASE_CREDENTIALS_PATH") or Config.FIREBASE_CREDENTIALS_PATH
        if not raw_path or not raw_path.strip():
            raise FirebaseInitializationError(
                "FIREBASE_CREDENTIALS_PATH is not configured in environment variables."
            )

        cred_path = _resolve_credentials_path(raw_path.strip())
        if not os.path.isfile(cred_path):
            raise FirebaseInitializationError(
                "Firebase service-account credentials file was not found."
            )

        project_id = (os.getenv("FIREBASE_PROJECT_ID") or Config.FIREBASE_PROJECT_ID or "").strip()
        options = {"projectId": project_id} if project_id else None

        try:
            cred = credentials.Certificate(cred_path)
            firebase_admin.initialize_app(cred, options=options)
        except (ValueError, OSError, FirebaseError) as exc:
            logger.exception("Failed to initialize Firebase Admin SDK: %s", exc)
            raise FirebaseInitializationError(
                "Failed to initialize Firebase Admin SDK. Check your credentials file."
            ) from exc

    try:
        _db_client = firestore.client()
    except (ValueError, FirebaseError) as exc:
        logger.exception("Failed to create Firestore client: %s", exc)
        raise FirebaseInitializationError(
            "Firebase initialized, but creating the Firestore client failed."
        ) from exc

    return _db_client


def get_firestore_client():
    """Return the singleton Firestore client, initializing Firebase if needed."""
    return initialize_firebase()


def _validate_user_scope(user_id: str, collection_name: str) -> None:
    """Validate that user_id and subcollection name are safe and supported."""
    if not isinstance(user_id, str) or not user_id.strip() or "/" in user_id:
        raise ValueError("user_id must be a non-empty string without '/'.")
    if collection_name not in ALLOWED_USER_SUBCOLLECTIONS:
        allowed = ", ".join(sorted(ALLOWED_USER_SUBCOLLECTIONS))
        raise ValueError(
            f"Unsupported collection '{collection_name}'. Allowed: {allowed}."
        )


def _get_user_subcollection(user_id: str, collection_name: str):
    """Return a Firestore reference to users/{user_id}/{collection_name}."""
    _validate_user_scope(user_id, collection_name)
    db = get_firestore_client()
    return db.collection("users").document(user_id.strip()).collection(collection_name)


def _utc_now_iso() -> str:
    """Return the current UTC timestamp as an ISO-8601 string."""
    return datetime.now(timezone.utc).isoformat()


def add_user_document(
    user_id: str,
    collection_name: str,
    data: dict[str, Any],
    doc_id: str | None = None,
) -> dict[str, Any]:
    """Add a document under users/{user_id}/{collection_name}."""
    if not isinstance(data, dict) or not data:
        raise ValueError("Document data must be a non-empty dictionary.")

    collection_ref = _get_user_subcollection(user_id, collection_name)
    now = _utc_now_iso()
    payload = {
        **data,
        "created_at": data.get("created_at", now),
        "updated_at": now,
    }

    try:
        if doc_id:
            if not isinstance(doc_id, str) or not doc_id.strip() or "/" in doc_id:
                raise ValueError("doc_id must be a non-empty string without '/'.")
            doc_ref = collection_ref.document(doc_id.strip())
            doc_ref.set(payload)
        else:
            _, doc_ref = collection_ref.add(payload)
    except ValueError:
        raise
    except FirebaseError as exc:
        logger.exception("Firestore add error: %s", exc)
        raise FirestoreOperationError("Failed to save document to Firestore.") from exc

    return {"id": doc_ref.id, **payload}


def get_user_documents(
    user_id: str,
    collection_name: str,
    doc_id: str | None = None,
) -> list[dict[str, Any]] | dict[str, Any] | None:
    """Fetch all documents or a single document from users/{user_id}/{collection_name}."""
    collection_ref = _get_user_subcollection(user_id, collection_name)

    try:
        if doc_id is not None:
            if not isinstance(doc_id, str) or not doc_id.strip() or "/" in doc_id:
                raise ValueError("doc_id must be a non-empty string without '/'.")
            snapshot = collection_ref.document(doc_id.strip()).get()
            if not snapshot.exists:
                return None
            return {"id": snapshot.id, **(snapshot.to_dict() or {})}

        snapshots = collection_ref.stream()
        return [
            {"id": snap.id, **(snap.to_dict() or {})}
            for snap in snapshots
        ]
    except ValueError:
        raise
    except FirebaseError as exc:
        logger.exception("Firestore read error: %s", exc)
        raise FirestoreOperationError("Failed to read documents from Firestore.") from exc


def update_user_document(
    user_id: str,
    collection_name: str,
    doc_id: str,
    data: dict[str, Any],
) -> dict[str, Any] | None:
    """Update an existing document under users/{user_id}/{collection_name}."""
    if not isinstance(doc_id, str) or not doc_id.strip() or "/" in doc_id:
        raise ValueError("doc_id must be a non-empty string without '/'.")
    if not isinstance(data, dict) or not data:
        raise ValueError("Update data must be a non-empty dictionary.")

    collection_ref = _get_user_subcollection(user_id, collection_name)
    doc_ref = collection_ref.document(doc_id.strip())

    try:
        snapshot = doc_ref.get()
        if not snapshot.exists:
            return None

        updates = {**data, "updated_at": _utc_now_iso()}
        doc_ref.update(updates)
        updated_snapshot = doc_ref.get()
        return {"id": updated_snapshot.id, **(updated_snapshot.to_dict() or {})}
    except FirebaseError as exc:
        logger.exception("Firestore update error: %s", exc)
        raise FirestoreOperationError("Failed to update document in Firestore.") from exc


def delete_user_document(
    user_id: str,
    collection_name: str,
    doc_id: str,
) -> bool:
    """Delete a document under users/{user_id}/{collection_name}. Returns True if deleted."""
    if not isinstance(doc_id, str) or not doc_id.strip() or "/" in doc_id:
        raise ValueError("doc_id must be a non-empty string without '/'.")

    collection_ref = _get_user_subcollection(user_id, collection_name)
    doc_ref = collection_ref.document(doc_id.strip())

    try:
        snapshot = doc_ref.get()
        if not snapshot.exists:
            return False
        doc_ref.delete()
        return True
    except FirebaseError as exc:
        logger.exception("Firestore delete error: %s", exc)
        raise FirestoreOperationError("Failed to delete document from Firestore.") from exc


def check_firestore_connection() -> dict[str, Any]:
    """Verify Firebase initialization and Firestore connectivity."""
    try:
        db = get_firestore_client()
        # Lightweight query to confirm credentials and Firestore access work
        db.collection("users").limit(1).get()
        return {
            "connected": True,
            "message": "Firestore connection successful",
        }
    except FirebaseInitializationError as exc:
        return {
            "connected": False,
            "message": str(exc),
        }
    except Exception as exc:
        logger.exception("Firestore connection check failed: %s", exc)
        return {
            "connected": False,
            "message": "Unable to connect to Firestore.",
        }


def get_user_preferences(user_id: str) -> dict[str, Any]:
    """Fetch saved preferences from users/{user_id}, returning defaults if unset."""
    if not isinstance(user_id, str) or not user_id.strip() or "/" in user_id:
        raise ValueError("user_id must be a non-empty string without '/'.")

    db = get_firestore_client()
    try:
        snapshot = db.collection("users").document(user_id.strip()).get()
        if not snapshot.exists:
            return {}
        doc_data = snapshot.to_dict() or {}
        prefs = doc_data.get("preferences")
        return prefs if isinstance(prefs, dict) else {}
    except FirebaseError as exc:
        logger.exception("Firestore read preferences error: %s", exc)
        raise FirestoreOperationError("Failed to read user preferences.") from exc


def save_user_preferences(user_id: str, preferences: dict[str, Any]) -> dict[str, Any]:
    """Merge and save user preferences on users/{user_id}."""
    if not isinstance(user_id, str) or not user_id.strip() or "/" in user_id:
        raise ValueError("user_id must be a non-empty string without '/'.")
    if not isinstance(preferences, dict) or not preferences:
        raise ValueError("preferences must be a non-empty dictionary.")

    db = get_firestore_client()
    doc_ref = db.collection("users").document(user_id.strip())
    try:
        existing = doc_ref.get()
        current_prefs = {}
        if existing.exists:
            existing_prefs = (existing.to_dict() or {}).get("preferences")
            if isinstance(existing_prefs, dict):
                current_prefs = existing_prefs

        merged = {**current_prefs, **preferences}
        doc_ref.set(
            {"preferences": merged, "updated_at": _utc_now_iso()},
            merge=True,
        )
        return merged
    except FirebaseError as exc:
        logger.exception("Firestore save preferences error: %s", exc)
        raise FirestoreOperationError("Failed to save user preferences.") from exc


def upsert_user_profile(user_id: str, profile: dict[str, Any]) -> dict[str, Any]:
    """Create or update a Google-authenticated user's profile on users/{user_id}."""
    if not isinstance(user_id, str) or not user_id.strip() or "/" in user_id:
        raise ValueError("user_id must be a non-empty string without '/'.")

    db = get_firestore_client()
    doc_ref = db.collection("users").document(user_id.strip())
    now = _utc_now_iso()

    try:
        snapshot = doc_ref.get()
        existing = (snapshot.to_dict() or {}) if snapshot.exists else {}
        payload = {
            "uid": user_id.strip(),
            "email": profile.get("email") or existing.get("email"),
            "name": profile.get("name") or existing.get("name") or "YumAi User",
            "picture": profile.get("picture") or existing.get("picture"),
            "auth_provider": "google",
            "created_at": existing.get("created_at") or now,
            "last_login_at": now,
            "updated_at": now,
        }
        doc_ref.set(payload, merge=True)
        return {
            **payload,
            "preferences": existing.get("preferences") if isinstance(existing.get("preferences"), dict) else {},
        }
    except FirebaseError as exc:
        logger.exception("Firestore upsert user profile error: %s", exc)
        raise FirestoreOperationError("Failed to save user profile.") from exc


def get_user_profile(user_id: str) -> dict[str, Any] | None:
    """Fetch a user's stored profile document from users/{user_id}."""
    if not isinstance(user_id, str) or not user_id.strip() or "/" in user_id:
        raise ValueError("user_id must be a non-empty string without '/'.")

    db = get_firestore_client()
    try:
        snapshot = db.collection("users").document(user_id.strip()).get()
        if not snapshot.exists:
            return None
        return snapshot.to_dict() or {}
    except FirebaseError as exc:
        logger.exception("Firestore read user profile error: %s", exc)
        raise FirestoreOperationError("Failed to read user profile.") from exc

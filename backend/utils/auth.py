"""Firebase ID token verification and reusable authentication middleware."""

from functools import wraps
import logging
from typing import Any, Callable

from firebase_admin import auth as firebase_auth
from flask import g, request

from database.firebase import FirebaseInitializationError, initialize_firebase
from utils.error_handlers import error_response

logger = logging.getLogger(__name__)


class AuthenticationError(Exception):
    """Raised when a request lacks a valid Firebase ID token."""

    def __init__(self, message: str, status_code: int = 401):
        super().__init__(message)
        self.message = message
        self.status_code = status_code


def _extract_bearer_token(headers: Any) -> str:
    """Extract the JWT from an 'Authorization: Bearer <token>' header."""
    auth_header = (headers.get("Authorization") or "").strip()
    if not auth_header:
        raise AuthenticationError("Missing Authorization header.", status_code=401)

    parts = auth_header.split()
    if len(parts) != 2 or parts[0].lower() != "bearer" or not parts[1].strip():
        raise AuthenticationError(
            "Invalid Authorization header format. Expected 'Bearer <FIREBASE_ID_TOKEN>'.",
            status_code=401,
        )
    return parts[1].strip()


def verify_firebase_token(id_token: str) -> dict[str, Any]:
    """Verify a Firebase ID token using Firebase Admin SDK."""
    if not id_token or not isinstance(id_token, str):
        raise AuthenticationError("Invalid Firebase ID token.", status_code=401)

    # Ensure Firebase Admin SDK is initialized once
    initialize_firebase()

    try:
        decoded = firebase_auth.verify_id_token(id_token)
    except firebase_auth.ExpiredIdTokenError as exc:
        raise AuthenticationError("Firebase ID token has expired.", status_code=401) from exc
    except firebase_auth.RevokedIdTokenError as exc:
        raise AuthenticationError("Firebase ID token has been revoked.", status_code=401) from exc
    except firebase_auth.InvalidIdTokenError as exc:
        raise AuthenticationError("Invalid Firebase ID token.", status_code=401) from exc
    except Exception as exc:
        logger.warning("Firebase token verification failed: %s", type(exc).__name__)
        raise AuthenticationError("Unable to verify Firebase ID token.", status_code=401) from exc

    uid = decoded.get("uid")
    if not uid or not isinstance(uid, str):
        raise AuthenticationError("Verified token is missing a valid user ID.", status_code=401)

    return decoded


def get_authenticated_user_id() -> str:
    """Return the verified Firebase UID set by @require_auth."""
    uid = getattr(g, "user_id", None)
    if not uid:
        raise AuthenticationError("User is not authenticated.", status_code=401)
    return uid


def require_auth(fn: Callable) -> Callable:
    """
    Flask route decorator that verifies Firebase ID tokens from
    `Authorization: Bearer <FIREBASE_ID_TOKEN>`.

    Sets `g.user_id` and `g.user` for downstream handlers.
    """

    @wraps(fn)
    def wrapper(*args, **kwargs):
        try:
            token = _extract_bearer_token(request.headers)
            decoded = verify_firebase_token(token)
        except AuthenticationError as exc:
            return error_response(exc.message, exc.status_code)
        except FirebaseInitializationError as exc:
            return error_response(str(exc), 503)

        g.user_id = decoded["uid"]
        g.user = {
            "uid": decoded["uid"],
            "email": decoded.get("email"),
            "name": decoded.get("name"),
            "picture": decoded.get("picture"),
        }
        return fn(*args, **kwargs)

    return wrapper

"""
Database package.

Exports Firebase Admin SDK initialization and user-scoped Firestore helpers.
"""

from .firebase import (
    ALLOWED_USER_SUBCOLLECTIONS,
    FirebaseInitializationError,
    FirestoreOperationError,
    add_user_document,
    check_firestore_connection,
    delete_user_document,
    get_firestore_client,
    get_user_documents,
    get_user_preferences,
    initialize_firebase,
    save_user_preferences,
    update_user_document,
)

__all__ = [
    "ALLOWED_USER_SUBCOLLECTIONS",
    "FirebaseInitializationError",
    "FirestoreOperationError",
    "add_user_document",
    "check_firestore_connection",
    "delete_user_document",
    "get_firestore_client",
    "get_user_documents",
    "get_user_preferences",
    "initialize_firebase",
    "save_user_preferences",
    "update_user_document",
]

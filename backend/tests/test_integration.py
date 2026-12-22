"""Cross-module integration, error-format, CORS, security, and WSGI tests."""

from unittest.mock import patch

import pytest

from app import create_app
from database.firebase import FirestoreOperationError
from utils.auth import AuthenticationError
import wsgi


@pytest.fixture
def client():
    """Create a Flask test client with strict request limit for testing."""
    app = create_app()
    app.config["TESTING"] = True
    app.config["MAX_CONTENT_LENGTH"] = 4096
    with app.test_client() as test_client:
        yield test_client


AUTH_HEADERS = {"Authorization": "Bearer valid-token"}
USER_HEADERS = {"X-User-ID": "user_123"}
MOCK_DECODED = {
    "uid": "firebase_uid_1",
    "email": "student@example.com",
    "name": "Test User",
    "picture": None,
}


def test_wsgi_exposes_flask_app():
    """wsgi.py should expose a configured Flask application instance."""
    assert wsgi.app is not None
    assert wsgi.app.config["MAX_CONTENT_LENGTH"] > 0


def test_consistent_error_format_404_and_405(client):
    """404 and 405 errors should return success=False and top-level message."""
    res_404 = client.get("/api/nonexistent")
    assert res_404.status_code == 404
    body_404 = res_404.get_json()
    assert body_404["success"] is False
    assert isinstance(body_404["message"], str) and body_404["message"]
    assert body_404["error"]["code"] == 404

    res_405 = client.delete("/api/health")
    assert res_405.status_code == 405
    body_405 = res_405.get_json()
    assert body_405["success"] is False
    assert isinstance(body_405["message"], str) and body_405["message"]


def test_oversized_request_returns_413(client):
    """Requests exceeding MAX_CONTENT_LENGTH should return 413 JSON error."""
    res = client.post(
        "/api/recipes/generate",
        data="x" * 5000,
        content_type="application/json",
    )
    assert res.status_code == 413
    body = res.get_json()
    assert body["success"] is False
    assert isinstance(body["message"], str)


def test_unhandled_exception_does_not_leak_stack_trace():
    """500 responses must never expose stack traces or secrets."""
    app = create_app()
    app.config["TESTING"] = False
    app.config["PROPAGATE_EXCEPTIONS"] = False

    @app.route("/api/_boom")
    def boom():
        raise RuntimeError("SECRET_DB_PASSWORD_LEAK")

    with app.test_client() as c:
        res = c.get("/api/_boom")

    assert res.status_code == 500
    body = res.get_json()
    assert body["success"] is False
    assert "SECRET_DB_PASSWORD_LEAK" not in str(body)
    assert "Traceback" not in str(body)


def test_cors_preflight_allows_frontend_headers(client):
    """OPTIONS preflight should allow Origin, Authorization, Content-Type, and X-User-ID."""
    res = client.options(
        "/api/dashboard",
        headers={
            "Origin": "http://localhost:5173",
            "Access-Control-Request-Method": "GET",
            "Access-Control-Request-Headers": "Authorization,Content-Type",
        },
    )
    assert res.status_code in (200, 204)
    assert res.headers.get("Access-Control-Allow-Origin") == "http://localhost:5173"


def test_firestore_errors_return_503_json(client):
    """FirestoreOperationError across modules should return 503 with consistent JSON."""
    with patch(
        "routes.ingredients.get_user_documents",
        side_effect=FirestoreOperationError("Database unavailable"),
    ):
        res_ing = client.get("/api/ingredients", headers=USER_HEADERS)
    assert res_ing.status_code == 503
    assert res_ing.get_json()["success"] is False
    assert res_ing.get_json()["message"] == "Database unavailable"

    with (
        patch("utils.auth.verify_firebase_token", return_value=MOCK_DECODED),
        patch(
            "routes.dashboard_routes.get_user_documents",
            side_effect=FirestoreOperationError("Database unavailable"),
        ),
    ):
        res_dash = client.get("/api/dashboard", headers=AUTH_HEADERS)
    assert res_dash.status_code == 503
    assert res_dash.get_json()["success"] is False


def test_empty_database_responses_across_modules(client):
    """Empty Firestore collections should return clean empty lists and zero counts."""
    with patch("routes.ingredients.get_user_documents", return_value=[]):
        assert client.get("/api/ingredients", headers=USER_HEADERS).get_json()["data"] == []

    with patch("routes.leftover_routes.get_user_documents", return_value=[]):
        res_left = client.get("/api/leftovers", headers=USER_HEADERS).get_json()
        assert res_left["data"] == []
        assert res_left["expiring_items"] == []

    with patch("routes.shopping_list_routes.get_user_documents", return_value=[]):
        assert client.get("/api/shopping-list", headers=USER_HEADERS).get_json()["data"] == []

    with (
        patch("utils.auth.verify_firebase_token", return_value=MOCK_DECODED),
        patch("routes.dashboard_routes.get_user_documents", return_value=[]),
        patch("routes.dashboard_routes.get_user_preferences", return_value={}),
    ):
        res_dash = client.get("/api/dashboard", headers=AUTH_HEADERS).get_json()
        assert res_dash["statistics"] == {
            "total_ingredients": 0,
            "total_favourites": 0,
            "total_recipes_generated": 0,
            "expiring_ingredients": 0,
        }
        assert res_dash["recent_recipes"] == []
        assert res_dash["favourites"] == []
        assert res_dash["expiring_ingredients"] == []


def test_bearer_token_works_on_existing_ingredient_routes(client):
    """Existing routes using extract_user_id should accept verified Bearer tokens."""
    with (
        patch("utils.auth.verify_firebase_token", return_value=MOCK_DECODED),
        patch("routes.ingredients.get_user_documents", return_value=[]) as mock_get,
    ):
        res = client.get("/api/ingredients", headers=AUTH_HEADERS)

    assert res.status_code == 200
    mock_get.assert_called_once_with("firebase_uid_1", "ingredients")

    with patch(
        "utils.auth.verify_firebase_token",
        side_effect=AuthenticationError("Invalid Firebase ID token.", 401),
    ):
        res_bad = client.get("/api/ingredients", headers={"Authorization": "Bearer bad"})
    assert res_bad.status_code == 401

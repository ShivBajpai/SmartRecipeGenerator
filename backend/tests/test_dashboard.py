from datetime import date, timedelta
from unittest.mock import patch

import pytest

from app import create_app
from utils.auth import AuthenticationError


@pytest.fixture
def client():
    """Create a Flask test client for each test."""
    app = create_app()
    app.config["TESTING"] = True
    with app.test_client() as test_client:
        yield test_client


AUTH_HEADERS = {"Authorization": "Bearer valid-test-token"}
MOCK_DECODED = {
    "uid": "firebase_uid_1",
    "email": "student@example.com",
    "name": "Test User",
    "picture": None,
}


def test_dashboard_requires_bearer_token(client):
    """Protected routes should reject missing or malformed Authorization headers."""
    assert client.get("/api/dashboard").status_code == 401
    assert client.get("/api/dashboard", headers={"Authorization": "Basic abc"}).status_code == 401
    assert client.get("/api/favourites", headers={"X-User-ID": "spoofed"}).status_code == 401


def test_dashboard_rejects_invalid_token(client):
    """Invalid or expired Firebase ID tokens should return 401."""
    with patch(
        "utils.auth.verify_firebase_token",
        side_effect=AuthenticationError("Firebase ID token has expired.", 401),
    ):
        response = client.get("/api/dashboard", headers={"Authorization": "Bearer expired"})

    assert response.status_code == 401
    data = response.get_json()
    assert data["success"] is False
    assert "expired" in data["error"]["message"].lower()


def test_dashboard_returns_real_aggregated_stats(client):
    """GET /api/dashboard returns user info, statistics, recent_recipes, favourites, expiring."""
    soon = (date.today() + timedelta(days=1)).strftime("%Y-%m-%d")
    later = (date.today() + timedelta(days=15)).strftime("%Y-%m-%d")

    ingredients = [
        {"id": "i1", "name": "Milk", "quantity": 1, "expiry_date": soon},
        {"id": "i2", "name": "Rice", "quantity": 2, "expiry_date": later},
    ]
    leftovers = [
        {"id": "l1", "name": "Cooked Dal", "quantity": 1, "expiry_date": soon},
    ]
    favourites = [
        {"id": "f1", "name": "Paneer Butter Masala", "created_at": "2026-12-20T10:00:00+00:00"},
    ]
    history = [
        {"id": "h1", "name": "Aloo Matar", "created_at": "2026-12-21T10:00:00+00:00"},
        {"id": "h2", "name": "Jeera Rice", "created_at": "2026-12-22T10:00:00+00:00"},
    ]
    prefs = {"dietary_preference": "Vegetarian", "preferred_cuisine": "Indian"}

    def fake_get_docs(user_id, collection_name):
        assert user_id == "firebase_uid_1"
        return {
            "ingredients": ingredients,
            "leftovers": leftovers,
            "favourites": favourites,
            "history": history,
        }[collection_name]

    with (
        patch("utils.auth.verify_firebase_token", return_value=MOCK_DECODED),
        patch("routes.dashboard_routes.get_user_documents", side_effect=fake_get_docs),
        patch("routes.dashboard_routes.get_user_preferences", return_value=prefs),
    ):
        response = client.get("/api/dashboard", headers=AUTH_HEADERS)

    assert response.status_code == 200
    data = response.get_json()
    assert data["success"] is True
    assert data["user"]["uid"] == "firebase_uid_1"
    assert data["user"]["preferences"] == prefs
    assert data["statistics"] == {
        "total_ingredients": 2,
        "total_favourites": 1,
        "total_recipes_generated": 2,
        "expiring_ingredients": 2,
    }
    assert data["recent_recipes"][0]["name"] == "Jeera Rice"
    assert len(data["favourites"]) == 1
    assert len(data["expiring_ingredients"]) == 2


def test_favourites_crud_and_duplicate_check(client):
    """Test POST, duplicate 409, GET, DELETE, and 404 on /api/favourites."""
    recipe = {"recipe_id": "rec_1", "name": "Chana Masala", "cuisine": "Indian"}
    saved = {"id": "fav_1", **recipe, "created_at": "2026-12-22T12:00:00+00:00"}

    with (
        patch("utils.auth.verify_firebase_token", return_value=MOCK_DECODED),
        patch("routes.dashboard_routes.get_user_documents", return_value=[]),
        patch("routes.dashboard_routes.add_user_document", return_value=saved) as mock_add,
    ):
        res_post = client.post(
            "/api/favourites",
            json={**recipe, "user_id": "someone_else"},
            headers=AUTH_HEADERS,
        )
    assert res_post.status_code == 201
    # Ownership comes from verified UID, NOT body user_id
    mock_add.assert_called_once_with("firebase_uid_1", "favourites", recipe)

    # Duplicate recipe_id -> 409
    with (
        patch("utils.auth.verify_firebase_token", return_value=MOCK_DECODED),
        patch("routes.dashboard_routes.get_user_documents", return_value=[saved]),
    ):
        res_dup = client.post("/api/favourites", json=recipe, headers=AUTH_HEADERS)
    assert res_dup.status_code == 409

    # GET favourites
    with (
        patch("utils.auth.verify_firebase_token", return_value=MOCK_DECODED),
        patch("routes.dashboard_routes.get_user_documents", return_value=[saved]),
    ):
        res_get = client.get("/api/favourites", headers=AUTH_HEADERS)
    assert res_get.status_code == 200
    assert res_get.get_json()["data"] == [saved]

    # DELETE success & 404
    with (
        patch("utils.auth.verify_firebase_token", return_value=MOCK_DECODED),
        patch("routes.dashboard_routes.delete_user_document", return_value=True),
    ):
        assert client.delete("/api/favourites/fav_1", headers=AUTH_HEADERS).status_code == 200

    with (
        patch("utils.auth.verify_firebase_token", return_value=MOCK_DECODED),
        patch("routes.dashboard_routes.delete_user_document", return_value=False),
    ):
        assert client.delete("/api/favourites/other", headers=AUTH_HEADERS).status_code == 404


def test_history_post_and_get(client):
    """Test saving and listing cooking history for the authenticated user."""
    entry = {"name": "Veg Pulao", "cuisine": "Indian", "cooking_time": 25}
    saved = {"id": "hist_1", **entry, "created_at": "2026-12-22T15:00:00+00:00"}

    with (
        patch("utils.auth.verify_firebase_token", return_value=MOCK_DECODED),
        patch("routes.dashboard_routes.add_user_document", return_value=saved) as mock_add,
    ):
        res_post = client.post("/api/history", json=entry, headers=AUTH_HEADERS)
    assert res_post.status_code == 201
    mock_add.assert_called_once_with("firebase_uid_1", "history", entry)

    with (
        patch("utils.auth.verify_firebase_token", return_value=MOCK_DECODED),
        patch("routes.dashboard_routes.get_user_documents", return_value=[saved]),
    ):
        res_get = client.get("/api/history", headers=AUTH_HEADERS)
    assert res_get.status_code == 200
    assert res_get.get_json()["data"] == [saved]

    with patch("utils.auth.verify_firebase_token", return_value=MOCK_DECODED):
        assert client.post("/api/history", json={}, headers=AUTH_HEADERS).status_code == 400


def test_preferences_get_and_put(client):
    """Test reading and updating saved user preferences."""
    prefs = {
        "dietary_preference": "Vegan",
        "preferred_cuisine": "Mediterranean",
        "default_servings": 4,
        "max_cooking_time": 40,
    }

    with (
        patch("utils.auth.verify_firebase_token", return_value=MOCK_DECODED),
        patch("routes.dashboard_routes.save_user_preferences", return_value=prefs) as mock_save,
    ):
        res_put = client.put("/api/preferences", json=prefs, headers=AUTH_HEADERS)
    assert res_put.status_code == 200
    assert res_put.get_json()["data"] == prefs
    mock_save.assert_called_once_with("firebase_uid_1", prefs)

    with (
        patch("utils.auth.verify_firebase_token", return_value=MOCK_DECODED),
        patch("routes.dashboard_routes.get_user_preferences", return_value=prefs),
    ):
        res_get = client.get("/api/preferences", headers=AUTH_HEADERS)
    assert res_get.status_code == 200
    assert res_get.get_json()["data"] == prefs

    with patch("utils.auth.verify_firebase_token", return_value=MOCK_DECODED):
        assert client.put("/api/preferences", json={"default_servings": 0}, headers=AUTH_HEADERS).status_code == 400
        assert client.put("/api/preferences", json={"unknown_key": "x"}, headers=AUTH_HEADERS).status_code == 400


def test_auth_sync_and_me(client):
    """POST /api/auth/sync stores Google profile in Firestore; GET /api/auth/me reads it."""
    stored_profile = {
        "uid": "firebase_uid_1",
        "email": "student@example.com",
        "name": "Test User",
        "picture": None,
        "auth_provider": "google",
        "preferences": {},
    }

    with (
        patch("utils.auth.verify_firebase_token", return_value=MOCK_DECODED),
        patch("routes.dashboard_routes.upsert_user_profile", return_value=stored_profile) as mock_upsert,
    ):
        res_sync = client.post("/api/auth/sync", headers=AUTH_HEADERS)
    assert res_sync.status_code == 200
    assert res_sync.get_json()["success"] is True
    assert res_sync.get_json()["user"]["uid"] == "firebase_uid_1"
    mock_upsert.assert_called_once()

    with (
        patch("utils.auth.verify_firebase_token", return_value=MOCK_DECODED),
        patch("routes.dashboard_routes.get_user_profile", return_value=stored_profile),
    ):
        res_me = client.get("/api/auth/me", headers=AUTH_HEADERS)
    assert res_me.status_code == 200
    assert res_me.get_json()["user"]["auth_provider"] == "google"

    # Unauthenticated requests must be rejected with 401
    assert client.post("/api/auth/sync").status_code == 401
    assert client.get("/api/auth/me").status_code == 401

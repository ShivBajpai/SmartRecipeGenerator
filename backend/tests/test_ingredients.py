import io
from unittest.mock import patch

import pytest

from app import create_app


@pytest.fixture
def client():
    """Create a Flask test client with a small max image size for testing."""
    app = create_app()
    app.config["TESTING"] = True
    app.config["MAX_IMAGE_SIZE_BYTES"] = 1024  # 1 KB for upload size tests
    with app.test_client() as test_client:
        yield test_client


USER_HEADERS = {"X-User-ID": "user_123"}


def test_create_ingredient_success(client):
    """POST /api/ingredients should validate and save under the user's Firestore doc."""
    payload = {
        "name": "Potato",
        "quantity": 3,
        "unit": "pieces",
        "category": "Vegetables",
        "expiry_date": "2026-12-25",
    }
    saved = {"id": "ing_1", **payload}

    with patch("routes.ingredients.add_user_document", return_value=saved) as mock_add:
        response = client.post("/api/ingredients", json=payload, headers=USER_HEADERS)

    assert response.status_code == 201
    data = response.get_json()
    assert data["success"] is True
    assert data["data"] == saved
    mock_add.assert_called_once_with("user_123", "ingredients", payload)


@pytest.mark.parametrize(
    "bad_payload",
    [
        {"name": "   ", "quantity": 2},
        {"quantity": 2},
        {"name": "Potato", "quantity": 0},
        {"name": "Potato", "quantity": -1},
        {"name": "Potato", "quantity": True},
        {"name": "Potato", "quantity": 2, "expiry_date": "25-12-2026"},
        {"name": "Potato", "quantity": 2, "expiry_date": "2026-02-30"},
    ],
)
def test_create_ingredient_validation_errors(client, bad_payload):
    """Invalid ingredient fields should return 400 with consistent JSON error."""
    response = client.post("/api/ingredients", json=bad_payload, headers=USER_HEADERS)
    assert response.status_code == 400
    data = response.get_json()
    assert data["success"] is False
    assert data["error"]["code"] == 400


def test_missing_user_header_returns_401(client):
    """Requests without X-User-ID should be rejected with 401."""
    response = client.get("/api/ingredients")
    assert response.status_code == 401
    assert response.get_json()["success"] is False


def test_cross_user_access_in_body_returns_403(client):
    """Supplying a different user_id in the body should return 403 Forbidden."""
    payload = {"name": "Onion", "quantity": 2, "user_id": "other_user"}
    response = client.post("/api/ingredients", json=payload, headers=USER_HEADERS)
    assert response.status_code == 403
    assert response.get_json()["success"] is False


def test_list_ingredients_scoped_to_user(client):
    """GET /api/ingredients should fetch only the current user's ingredients."""
    items = [{"id": "ing_1", "name": "Potato", "quantity": 3}]
    with patch("routes.ingredients.get_user_documents", return_value=items) as mock_get:
        response = client.get("/api/ingredients", headers=USER_HEADERS)

    assert response.status_code == 200
    assert response.get_json() == {"success": True, "data": items}
    mock_get.assert_called_once_with("user_123", "ingredients")


def test_update_ingredient_success_and_not_found(client):
    """PUT /api/ingredients/<id> should update owned items and 404 on missing/other-user items."""
    updated = {"id": "ing_1", "name": "Sweet Potato", "quantity": 4}
    with patch("routes.ingredients.update_user_document", return_value=updated):
        res_ok = client.put(
            "/api/ingredients/ing_1",
            json={"name": "Sweet Potato", "quantity": 4},
            headers=USER_HEADERS,
        )
    assert res_ok.status_code == 200
    assert res_ok.get_json()["data"] == updated

    with patch("routes.ingredients.update_user_document", return_value=None):
        res_404 = client.put(
            "/api/ingredients/other_users_id",
            json={"quantity": 2},
            headers=USER_HEADERS,
        )
    assert res_404.status_code == 404
    assert res_404.get_json()["success"] is False


def test_delete_ingredient_success_and_not_found(client):
    """DELETE /api/ingredients/<id> should delete owned items and 404 on missing items."""
    with patch("routes.ingredients.delete_user_document", return_value=True):
        res_ok = client.delete("/api/ingredients/ing_1", headers=USER_HEADERS)
    assert res_ok.status_code == 200
    assert res_ok.get_json()["success"] is True

    with patch("routes.ingredients.delete_user_document", return_value=False):
        res_404 = client.delete("/api/ingredients/missing_id", headers=USER_HEADERS)
    assert res_404.status_code == 404
    assert res_404.get_json()["success"] is False


def test_identify_ingredients_success_does_not_autosave(client):
    """POST /api/ingredients/identify should return predictions without saving to Firestore."""
    predictions = [{"name": "Tomato", "description": "Fresh ripe red tomatoes"}]
    image_data = (io.BytesIO(b"\x89PNG\r\n\x1a\nfake-png"), "fridge.png", "image/png")

    with (
        patch("routes.ingredients.identify_ingredients_from_image", return_value=predictions) as mock_ai,
        patch("routes.ingredients.add_user_document") as mock_add,
    ):
        response = client.post(
            "/api/ingredients/identify",
            data={"image": image_data},
            content_type="multipart/form-data",
            headers=USER_HEADERS,
        )

    assert response.status_code == 200
    assert response.get_json() == {
        "success": True,
        "data": {
            "ingredients": predictions,
            "confirmed": False,
        },
    }
    mock_ai.assert_called_once()
    mock_add.assert_not_called()


def test_identify_ingredients_validation_errors(client):
    """Image upload should reject missing files, bad formats, empty files, and oversized files."""
    # Missing file
    res_missing = client.post("/api/ingredients/identify", headers=USER_HEADERS)
    assert res_missing.status_code == 400

    # Unsupported format
    res_bad_type = client.post(
        "/api/ingredients/identify",
        data={"image": (io.BytesIO(b"hello"), "notes.txt", "text/plain")},
        content_type="multipart/form-data",
        headers=USER_HEADERS,
    )
    assert res_bad_type.status_code == 400

    # Empty file
    res_empty = client.post(
        "/api/ingredients/identify",
        data={"image": (io.BytesIO(b""), "empty.jpg", "image/jpeg")},
        content_type="multipart/form-data",
        headers=USER_HEADERS,
    )
    assert res_empty.status_code == 400

    # Oversized file (> 1024 bytes configured in fixture)
    res_large = client.post(
        "/api/ingredients/identify",
        data={"image": (io.BytesIO(b"x" * 2048), "big.jpg", "image/jpeg")},
        content_type="multipart/form-data",
        headers=USER_HEADERS,
    )
    assert res_large.status_code == 413

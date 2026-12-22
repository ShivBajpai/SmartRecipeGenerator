from datetime import date
from unittest.mock import patch

import pytest

from app import create_app
from services.gemini_service import GeminiServiceError
from services.leftover_service import FOOD_SAFETY_NOTE, compute_expiry_info, enrich_and_sort_leftovers


@pytest.fixture
def client():
    """Create a Flask test client for each test."""
    app = create_app()
    app.config["TESTING"] = True
    with app.test_client() as test_client:
        yield test_client


USER_HEADERS = {"X-User-ID": "user_123"}


def test_compute_expiry_info_statuses():
    """compute_expiry_info should accurately classify date proximity statuses."""
    ref = date(2026, 12, 23)
    assert compute_expiry_info("2026-12-21", reference_date=ref) == {
        "days_remaining": -2,
        "expiry_status": "expired",
    }
    assert compute_expiry_info("2026-12-23", reference_date=ref) == {
        "days_remaining": 0,
        "expiry_status": "expires_today",
    }
    assert compute_expiry_info("2026-12-25", reference_date=ref) == {
        "days_remaining": 2,
        "expiry_status": "expiring_soon",
    }
    assert compute_expiry_info("2026-12-30", reference_date=ref) == {
        "days_remaining": 7,
        "expiry_status": "fresh",
    }
    assert compute_expiry_info(None, reference_date=ref) == {
        "days_remaining": None,
        "expiry_status": "unknown",
    }


def test_enrich_and_sort_leftovers_orders_soonest_first():
    """Items closest to expiry should appear first; unknown dates last."""
    ref = date(2026, 12, 23)
    items = [
        {"id": "1", "name": "Pasta", "quantity": 1, "expiry_date": None},
        {"id": "2", "name": "Soup", "quantity": 2, "expiry_date": "2026-12-30"},
        {"id": "3", "name": "Cooked Rice", "quantity": 2, "expiry_date": "2026-12-24"},
    ]
    sorted_items = enrich_and_sort_leftovers(items, reference_date=ref)
    assert [i["name"] for i in sorted_items] == ["Cooked Rice", "Soup", "Pasta"]


def test_create_leftover_success(client):
    """POST /api/leftovers should save under user's leftovers subcollection."""
    payload = {
        "name": "Cooked Rice",
        "quantity": 2,
        "unit": "cups",
        "expiry_date": "2026-12-24",
    }
    saved = {"id": "left_1", **payload}
    with patch("routes.leftover_routes.add_user_document", return_value=saved) as mock_add:
        response = client.post("/api/leftovers", json=payload, headers=USER_HEADERS)

    assert response.status_code == 201
    data = response.get_json()
    assert data["success"] is True
    assert data["data"]["id"] == "left_1"
    assert "days_remaining" in data["data"]
    assert "expiry_status" in data["data"]
    assert data["food_safety_note"] == FOOD_SAFETY_NOTE
    mock_add.assert_called_once_with("user_123", "leftovers", payload)


@pytest.mark.parametrize(
    "bad_payload",
    [
        {},
        {"name": "  ", "quantity": 2},
        {"name": "Rice", "quantity": 0},
        {"name": "Rice", "quantity": True},
        {"name": "Rice", "quantity": 1, "expiry_date": "22-12-2026"},
    ],
)
def test_create_leftover_validation_errors(client, bad_payload):
    """Invalid leftover payloads should return 400."""
    response = client.post("/api/leftovers", json=bad_payload, headers=USER_HEADERS)
    assert response.status_code == 400
    assert response.get_json()["success"] is False


def test_leftover_user_isolation(client):
    """Missing X-User-ID returns 401; spoofed body user_id returns 403."""
    assert client.get("/api/leftovers").status_code == 401
    res = client.post(
        "/api/leftovers",
        json={"name": "Rice", "quantity": 1, "user_id": "other_user"},
        headers=USER_HEADERS,
    )
    assert res.status_code == 403


def test_list_leftovers_returns_expiring_items_and_safety_note(client):
    """GET /api/leftovers should return enriched items, expiring_items, and safety note."""
    items = [
        {"id": "1", "name": "Cooked Rice", "quantity": 2, "unit": "cups", "expiry_date": "2026-12-23"},
        {"id": "2", "name": "Dal", "quantity": 1, "unit": "bowl", "expiry_date": "2027-01-10"},
    ]
    with patch("routes.leftover_routes.get_user_documents", return_value=items):
        response = client.get("/api/leftovers", headers=USER_HEADERS)

    assert response.status_code == 200
    data = response.get_json()
    assert data["success"] is True
    assert len(data["data"]) == 2
    assert "expiring_items" in data
    assert data["food_safety_note"] == FOOD_SAFETY_NOTE


def test_update_and_delete_leftover(client):
    """PUT and DELETE should handle owned items and 404 on missing items."""
    updated = {"id": "left_1", "name": "Cooked Rice", "quantity": 1, "unit": "cups", "expiry_date": "2026-12-24"}
    with patch("routes.leftover_routes.update_user_document", return_value=updated):
        res_put = client.put("/api/leftovers/left_1", json={"quantity": 1}, headers=USER_HEADERS)
    assert res_put.status_code == 200
    assert res_put.get_json()["data"]["quantity"] == 1

    with patch("routes.leftover_routes.update_user_document", return_value=None):
        assert client.put("/api/leftovers/missing", json={"quantity": 1}, headers=USER_HEADERS).status_code == 404

    with patch("routes.leftover_routes.delete_user_document", return_value=True):
        assert client.delete("/api/leftovers/left_1", headers=USER_HEADERS).status_code == 200

    with patch("routes.leftover_routes.delete_user_document", return_value=False):
        assert client.delete("/api/leftovers/missing", headers=USER_HEADERS).status_code == 404


def _sample_leftover_recipes():
    return {
        "recipes": [
            {
                "name": "Quick Fried Rice",
                "ingredients": [
                    {"name": "Cooked Rice", "quantity": 2, "unit": "cups"},
                    {"name": "Soy Sauce", "quantity": 1, "unit": "tbsp"},
                ],
                "instructions": ["Heat pan.", "Toss rice with soy sauce."],
                "cooking_time": 10,
            },
            {
                "name": "Lemon Rice",
                "ingredients": [
                    {"name": "Cooked Rice", "quantity": 2, "unit": "cups"},
                    {"name": "Lemon", "quantity": 1, "unit": "pieces"},
                ],
                "instructions": ["Warm rice.", "Mix in lemon juice."],
                "cooking_time": 10,
            },
            {
                "name": "Rice Cutlets",
                "ingredients": [
                    {"name": "Cooked Rice", "quantity": 2, "unit": "cups"},
                    {"name": "Breadcrumbs", "quantity": 0.5, "unit": "cups"},
                ],
                "instructions": ["Shape patties.", "Pan-fry until crisp."],
                "cooking_time": 20,
            },
        ]
    }


def test_recommend_leftover_recipes_success(client):
    """POST /api/leftovers/recommend returns 3 recipes prioritizing expiring items."""
    leftovers = [
        {"id": "1", "name": "Cooked Rice", "quantity": 2, "unit": "cups", "expiry_date": "2026-12-23"},
    ]
    with (
        patch("routes.leftover_routes.get_user_documents", return_value=leftovers),
        patch("services.leftover_service.generate_content", return_value=_sample_leftover_recipes()),
    ):
        response = client.post("/api/leftovers/recommend", json={"cuisine": "Indian"}, headers=USER_HEADERS)

    assert response.status_code == 200
    data = response.get_json()
    assert data["success"] is True
    assert len(data["recipes"]) == 3
    assert data["food_safety_note"] == FOOD_SAFETY_NOTE
    assert data["recipes"][0]["missing_ingredients"] == ["Soy Sauce"]
    for rec in data["recipes"]:
        assert {"name", "ingredients", "instructions", "cooking_time", "missing_ingredients"}.issubset(rec.keys())


def test_recommend_leftover_recipes_empty_and_errors(client):
    """POST /api/leftovers/recommend returns 400 when empty and 502 on Gemini error."""
    with patch("routes.leftover_routes.get_user_documents", return_value=[]):
        res_empty = client.post("/api/leftovers/recommend", headers=USER_HEADERS)
    assert res_empty.status_code == 400

    leftovers = [{"id": "1", "name": "Cooked Rice", "quantity": 2, "unit": "cups", "expiry_date": "2026-12-23"}]
    with (
        patch("routes.leftover_routes.get_user_documents", return_value=leftovers),
        patch("services.leftover_service.generate_content", side_effect=GeminiServiceError("API failed")),
    ):
        res_err = client.post("/api/leftovers/recommend", headers=USER_HEADERS)
    assert res_err.status_code == 502

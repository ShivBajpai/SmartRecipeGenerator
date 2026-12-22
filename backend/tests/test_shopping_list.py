from unittest.mock import patch

import pytest

from app import create_app
from services.shopping_list_service import calculate_missing_shopping_items


@pytest.fixture
def client():
    """Create a Flask test client for each test."""
    app = create_app()
    app.config["TESTING"] = True
    with app.test_client() as test_client:
        yield test_client


USER_HEADERS = {"X-User-ID": "user_123"}


def test_missing_ingredient_and_quantity_subtraction():
    """Subtract available pantry quantity for compatible units; add missing items."""
    recipe_ingredients = [
        {"name": "Rice", "quantity": 3, "unit": "cups"},
        {"name": "Capsicum", "quantity": 1, "unit": "piece"},
        {"name": "Onion", "quantity": 2, "unit": "pieces"},
    ]
    pantry = [
        {"name": "Rice", "quantity": 2, "unit": "cups"},
        {"name": "Onion", "quantity": 2, "unit": "pieces"},
    ]

    to_create, to_update = calculate_missing_shopping_items(
        recipe_ingredients, pantry, existing_shopping_items=[], recipe_id="recipe101"
    )

    assert to_update == []
    assert len(to_create) == 2
    assert to_create[0]["name"] == "Rice"
    assert to_create[0]["quantity"] == 1
    assert to_create[0]["unit"] == "cups"
    assert to_create[0]["purchased"] is False

    assert to_create[1]["name"] == "Capsicum"
    assert to_create[1]["quantity"] == 1
    assert to_create[1]["unit"] == "piece"


def test_metric_unit_conversion_mass_and_volume():
    """Compatible metric units (g/kg, ml/l) should subtract accurately."""
    recipe_ingredients = [
        {"name": "Flour", "quantity": 1, "unit": "kg"},
        {"name": "Milk", "quantity": 1, "unit": "l"},
    ]
    pantry = [
        {"name": "Flour", "quantity": 500, "unit": "g"},
        {"name": "Milk", "quantity": 1000, "unit": "ml"},
    ]

    to_create, _ = calculate_missing_shopping_items(recipe_ingredients, pantry)
    assert len(to_create) == 1
    assert to_create[0]["name"] == "Flour"
    assert to_create[0]["quantity"] == 0.5
    assert to_create[0]["unit"] == "kg"


def test_incompatible_units_handled_conservatively():
    """Incompatible units should add the full required quantity with a warning note."""
    recipe_ingredients = [{"name": "Rice", "quantity": 2, "unit": "cups"}]
    pantry = [{"name": "Rice", "quantity": 200, "unit": "grams"}]

    to_create, _ = calculate_missing_shopping_items(recipe_ingredients, pantry)
    assert len(to_create) == 1
    assert to_create[0]["quantity"] == 2
    assert to_create[0]["unit"] == "cups"
    assert "Unit mismatch" in to_create[0]["note"]


def test_duplicate_prevention_same_and_different_recipe():
    """Same recipe_id is skipped; different recipe_id merges quantity into existing item."""
    existing = [
        {
            "id": "item101",
            "name": "Capsicum",
            "quantity": 1,
            "unit": "piece",
            "purchased": False,
            "recipe_ids": ["recipe101"],
        }
    ]

    # Same recipe_id -> skipped
    to_create_same, to_update_same = calculate_missing_shopping_items(
        [{"name": "Capsicum", "quantity": 1, "unit": "piece"}],
        pantry_ingredients=[],
        existing_shopping_items=existing,
        recipe_id="recipe101",
    )
    assert to_create_same == []
    assert to_update_same == []

    # Different recipe_id -> merged into item101
    to_create_new, to_update_new = calculate_missing_shopping_items(
        [{"name": "Capsicum", "quantity": 2, "unit": "pieces"}],
        pantry_ingredients=[],
        existing_shopping_items=existing,
        recipe_id="recipe202",
    )
    assert to_create_new == []
    assert len(to_update_new) == 1
    item_id, updates = to_update_new[0]
    assert item_id == "item101"
    assert updates["quantity"] == 3
    assert updates["recipe_ids"] == ["recipe101", "recipe202"]


def test_post_shopping_list_endpoint(client):
    """POST /api/shopping-list compares against pantry and saves missing items."""
    payload = {
        "recipe_id": "recipe101",
        "recipe_ingredients": [
            {"name": "Rice", "quantity": 2, "unit": "cups"},
            {"name": "Capsicum", "quantity": 1, "unit": "piece"},
        ],
    }
    pantry = [{"id": "ing1", "name": "Rice", "quantity": 2, "unit": "cups"}]
    created_item = {"id": "item101", "name": "Capsicum", "quantity": 1, "unit": "piece", "purchased": False}

    with (
        patch("routes.shopping_list_routes.get_user_documents", side_effect=[pantry, [], [created_item]]),
        patch("routes.shopping_list_routes.add_user_document", return_value=created_item) as mock_add,
    ):
        response = client.post("/api/shopping-list", json=payload, headers=USER_HEADERS)

    assert response.status_code == 201
    data = response.get_json()
    assert data["success"] is True
    assert len(data["added_items"]) == 1
    assert data["added_items"][0]["name"] == "Capsicum"
    mock_add.assert_called_once()


def test_get_patch_delete_shopping_list(client):
    """Test GET, PATCH purchased status, and DELETE shopping list items."""
    items = [{"id": "item101", "name": "Capsicum", "quantity": 1, "unit": "piece", "purchased": False}]
    with patch("routes.shopping_list_routes.get_user_documents", return_value=items):
        res_get = client.get("/api/shopping-list", headers=USER_HEADERS)
    assert res_get.status_code == 200
    assert res_get.get_json() == {"success": True, "data": items}

    updated = {**items[0], "purchased": True}
    with patch("routes.shopping_list_routes.update_user_document", return_value=updated):
        res_patch = client.patch("/api/shopping-list/item101", json={"purchased": True}, headers=USER_HEADERS)
    assert res_patch.status_code == 200
    assert res_patch.get_json()["data"]["purchased"] is True

    # Invalid purchased type
    assert client.patch("/api/shopping-list/item101", json={"purchased": "yes"}, headers=USER_HEADERS).status_code == 400
    assert client.patch("/api/shopping-list/item101", json={}, headers=USER_HEADERS).status_code == 400

    # Delete success & 404
    with patch("routes.shopping_list_routes.delete_user_document", return_value=True):
        assert client.delete("/api/shopping-list/item101", headers=USER_HEADERS).status_code == 200
    with patch("routes.shopping_list_routes.delete_user_document", return_value=False):
        assert client.delete("/api/shopping-list/missing", headers=USER_HEADERS).status_code == 404


def test_shopping_list_user_isolation(client):
    """Missing X-User-ID returns 401; spoofed user_id returns 403."""
    assert client.get("/api/shopping-list").status_code == 401
    res = client.post(
        "/api/shopping-list",
        json={"user_id": "other_user", "recipe_ingredients": [{"name": "Salt", "quantity": 1, "unit": "tsp"}]},
        headers=USER_HEADERS,
    )
    assert res.status_code == 403

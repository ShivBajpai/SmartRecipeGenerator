from unittest.mock import patch

import pytest

from app import create_app
from services.gemini_service import GeminiServiceError


@pytest.fixture
def client():
    """Create a Flask test client for each test."""
    app = create_app()
    app.config["TESTING"] = True
    with app.test_client() as test_client:
        yield test_client


def test_substitute_ingredient_success(client):
    """POST /api/recipes/substitute returns structured, diet-safe substitutes."""
    mock_ai_result = {
        "substitutes": [
            {
                "name": "Nutritional Yeast",
                "suggested_quantity": "2 tbsp",
                "reason": "Adds a savory, cheesy umami flavor to pasta.",
                "taste_texture_differences": "Nutty flavor without melting stretch.",
                "dietary_warnings": "None",
            }
        ]
    }
    payload = {
        "recipe_name": "Vegetable Pasta",
        "missing_ingredient": "Cheese",
        "diet": "Vegetarian",
    }

    with patch("services.assistant_service.generate_content", return_value=mock_ai_result):
        response = client.post("/api/recipes/substitute", json=payload)

    assert response.status_code == 200
    data = response.get_json()
    assert data["success"] is True
    assert data["recipe_name"] == "Vegetable Pasta"
    assert data["missing_ingredient"] == "Cheese"
    assert len(data["substitutes"]) == 1
    sub = data["substitutes"][0]
    assert set(sub.keys()) == {
        "name",
        "suggested_quantity",
        "reason",
        "taste_texture_differences",
        "dietary_warnings",
    }


@pytest.mark.parametrize(
    "bad_payload",
    [
        {},
        {"missing_ingredient": "Cheese"},
        {"recipe_name": "Vegetable Pasta"},
        {"recipe_name": "  ", "missing_ingredient": "Cheese"},
        {"recipe_name": "Vegetable Pasta", "missing_ingredient": "Cheese", "allergies": "Peanuts"},
    ],
)
def test_substitute_validation_errors(client, bad_payload):
    """Invalid substitute requests should return 400 with consistent JSON error."""
    response = client.post("/api/recipes/substitute", json=bad_payload)
    assert response.status_code == 400
    assert response.get_json()["success"] is False


def test_adjust_servings_python_math(client):
    """POST /api/recipes/adjust scales quantities using exact Python arithmetic."""
    payload = {
        "original_servings": 2,
        "new_servings": 5,
        "ingredients": [
            {"name": "Potato", "quantity": 2, "unit": "pieces"},
            {"name": "Salt", "quantity": 1, "unit": "tsp"},
        ],
    }

    response = client.post("/api/recipes/adjust", json=payload)
    assert response.status_code == 200
    data = response.get_json()
    assert data == {
        "success": True,
        "original_servings": 2,
        "new_servings": 5,
        "ingredients": [
            {"name": "Potato", "quantity": 5, "unit": "pieces"},
            {"name": "Salt", "quantity": 2.5, "unit": "tsp"},
        ],
    }


@pytest.mark.parametrize(
    "bad_payload",
    [
        {},
        {"original_servings": 0, "new_servings": 4, "ingredients": [{"name": "Salt", "quantity": 1}]},
        {"original_servings": True, "new_servings": 4, "ingredients": [{"name": "Salt", "quantity": 1}]},
        {"original_servings": 2, "new_servings": -1, "ingredients": [{"name": "Salt", "quantity": 1}]},
        {"original_servings": 2, "new_servings": 4, "ingredients": []},
        {"original_servings": 2, "new_servings": 4, "ingredients": [{"name": "", "quantity": 1}]},
        {"original_servings": 2, "new_servings": 4, "ingredients": [{"name": "Salt", "quantity": 0}]},
    ],
)
def test_adjust_servings_validation_errors(client, bad_payload):
    """Invalid serving adjustment payloads should return 400."""
    response = client.post("/api/recipes/adjust", json=bad_payload)
    assert response.status_code == 400
    assert response.get_json()["success"] is False


def test_cooking_chat_success(client):
    """POST /api/chat returns the AI answer with recipe context."""
    payload = {
        "recipe_name": "Vegetable Fried Rice",
        "ingredients": ["Rice", "Onion"],
        "question": "How can I make this spicier?",
    }

    with patch(
        "services.assistant_service.generate_content",
        return_value="Add finely chopped green chilies or a teaspoon of chili flakes while stir-frying.",
    ):
        response = client.post("/api/chat", json=payload)

    assert response.status_code == 200
    assert response.get_json() == {
        "success": True,
        "answer": "Add finely chopped green chilies or a teaspoon of chili flakes while stir-frying.",
    }


@pytest.mark.parametrize(
    "bad_payload",
    [
        {},
        {"recipe_name": "Fried Rice"},
        {"question": "How to make it spicier?"},
        {"recipe_name": "Fried Rice", "question": "   "},
        {"recipe_name": "Fried Rice", "question": "Tip?", "ingredients": "Rice"},
    ],
)
def test_cooking_chat_validation_errors(client, bad_payload):
    """Invalid chat requests should return 400."""
    response = client.post("/api/chat", json=bad_payload)
    assert response.status_code == 400
    assert response.get_json()["success"] is False


def test_assistant_handles_gemini_errors(client):
    """AI failures in substitute and chat should return 502 with consistent JSON error."""
    with patch(
        "services.assistant_service.generate_content",
        side_effect=GeminiServiceError("Gemini API request failed."),
    ):
        res_sub = client.post(
            "/api/recipes/substitute",
            json={"recipe_name": "Pasta", "missing_ingredient": "Cheese"},
        )
        res_chat = client.post(
            "/api/chat",
            json={"recipe_name": "Pasta", "question": "Any tips?"},
        )

    assert res_sub.status_code == 502
    assert res_sub.get_json()["success"] is False
    assert res_chat.status_code == 502
    assert res_chat.get_json()["success"] is False

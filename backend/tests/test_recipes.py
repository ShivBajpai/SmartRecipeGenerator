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


REQUIRED_RECIPE_KEYS = {
    "id",
    "name",
    "description",
    "cuisine",
    "cooking_time",
    "preparation_time",
    "difficulty",
    "servings",
    "ingredients",
    "missing_ingredients",
    "instructions",
    "substitutions",
    "match_percentage",
}


def _sample_gemini_recipes():
    return {
        "recipes": [
            {
                "name": "Aloo Tamatar Sabzi",
                "description": "Classic spiced potato and tomato curry.",
                "cuisine": "Indian",
                "preparation_time": 10,
                "cooking_time": 20,
                "difficulty": "Easy",
                "servings": 2,
                "ingredients": [
                    {"name": "Potatoes", "quantity": 2, "unit": "pieces"},
                    {"name": "Tomatoes", "quantity": 2, "unit": "pieces"},
                    {"name": "Onion", "quantity": 1, "unit": "pieces"},
                    {"name": "Cumin Seeds", "quantity": 1, "unit": "tsp"},
                ],
                "instructions": ["Chop veggies.", "Saute onion and spices.", "Simmer potatoes and tomatoes."],
                "substitutions": ["Use turmeric powder if cumin is unavailable."],
            },
            {
                "name": "Jeera Aloo",
                "description": "Quick cumin-spiced potatoes.",
                "cuisine": "Indian",
                "preparation_time": 5,
                "cooking_time": 15,
                "difficulty": "Easy",
                "servings": 2,
                "ingredients": [
                    {"name": "Potato", "quantity": 3, "unit": "pieces"},
                    {"name": "Cumin", "quantity": 1, "unit": "tsp"},
                ],
                "instructions": ["Dice potatoes.", "Pan-fry with cumin."],
                "substitutions": [],
            },
            {
                "name": "Onion Tomato Masala",
                "description": "Rich onion tomato base.",
                "cuisine": "Indian",
                "preparation_time": 5,
                "cooking_time": 15,
                "difficulty": "Easy",
                "servings": 2,
                "ingredients": [
                    {"name": "Onion", "quantity": 2, "unit": "pieces"},
                    {"name": "Tomato", "quantity": 2, "unit": "pieces"},
                ],
                "instructions": ["Slice onions.", "Cook with tomatoes."],
                "substitutions": [],
            },
        ]
    }


def test_generate_recipes_success_and_python_matching(client):
    """POST /api/recipes/generate returns 3 validated recipes with Python-computed matching."""
    payload = {
        "ingredients": ["Potato", "Tomato", "Onion"],
        "cuisine": "Indian",
        "diet": "Vegetarian",
        "max_time": 30,
        "servings": 2,
    }

    with (
        patch("services.recipe_service.generate_content", return_value=_sample_gemini_recipes()),
        patch("database.firebase.add_user_document") as mock_save,
    ):
        response = client.post("/api/recipes/generate", json=payload)

    assert response.status_code == 200
    data = response.get_json()
    assert data["success"] is True
    assert len(data["recipes"]) == 3

    for recipe in data["recipes"]:
        assert REQUIRED_RECIPE_KEYS.issubset(recipe.keys())
        assert isinstance(recipe["id"], str) and recipe["id"]
        assert isinstance(recipe["match_percentage"], int)
        assert isinstance(recipe["missing_ingredients"], list)

    # Onion Tomato Masala matches 2/2 (100%), Aloo Tamatar Sabzi matches 3/4 (75%), Jeera Aloo 1/2 (50%)
    assert data["recipes"][0]["name"] == "Onion Tomato Masala"
    assert data["recipes"][0]["match_percentage"] == 100
    assert data["recipes"][0]["missing_ingredients"] == []

    sabzi = next(r for r in data["recipes"] if r["name"] == "Aloo Tamatar Sabzi")
    assert sabzi["match_percentage"] == 75
    assert sabzi["missing_ingredients"] == ["Cumin Seeds"]

    # Ensure recipes are NOT automatically saved to Firestore
    mock_save.assert_not_called()


@pytest.mark.parametrize(
    "bad_payload",
    [
        {},
        {"ingredients": []},
        {"ingredients": ["  "]},
        {"ingredients": "Potato"},
        {"ingredients": ["Potato"], "max_time": 0},
        {"ingredients": ["Potato"], "max_time": True},
        {"ingredients": ["Potato"], "servings": -2},
    ],
)
def test_generate_recipes_validation_errors(client, bad_payload):
    """Invalid request payloads should return 400 with consistent JSON error."""
    response = client.post("/api/recipes/generate", json=bad_payload)
    assert response.status_code == 400
    data = response.get_json()
    assert data["success"] is False
    assert data["error"]["code"] == 400


def test_generate_recipes_handles_fewer_than_three_recipes(client):
    """If Gemini returns fewer than 3 recipes, return 502 with consistent JSON error."""
    incomplete = {"recipes": _sample_gemini_recipes()["recipes"][:2]}
    with patch("services.recipe_service.generate_content", return_value=incomplete):
        response = client.post("/api/recipes/generate", json={"ingredients": ["Potato"]})

    assert response.status_code == 502
    data = response.get_json()
    assert data["success"] is False
    assert data["error"]["code"] == 502


def test_generate_recipes_handles_gemini_service_error(client):
    """Gemini timeouts or API errors should return 502 with consistent JSON error."""
    with patch(
        "services.recipe_service.generate_content",
        side_effect=GeminiServiceError("Gemini API request timed out."),
    ):
        response = client.post("/api/recipes/generate", json={"ingredients": ["Potato"]})

    assert response.status_code == 502
    data = response.get_json()
    assert data["success"] is False
    assert "timed out" in data["error"]["message"]

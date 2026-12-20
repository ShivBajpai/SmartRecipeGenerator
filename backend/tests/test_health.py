import pytest

from app import create_app


@pytest.fixture
def client():
    """Create a Flask test client for each test."""
    app = create_app()
    app.config["TESTING"] = True
    with app.test_client() as test_client:
        yield test_client


def test_health_check(client):
    """GET /api/health should return 200 and the expected JSON payload."""
    response = client.get("/api/health")
    assert response.status_code == 200
    assert response.get_json() == {
        "success": True,
        "message": "Backend is running",
    }


def test_cors_header_for_react_dev_server(client):
    """Responses to /api/health should allow the React dev server origin."""
    response = client.get("/api/health", headers={"Origin": "http://localhost:5173"})
    assert response.status_code == 200
    assert response.headers.get("Access-Control-Allow-Origin") == "http://localhost:5173"


def test_not_found_returns_consistent_json_error(client):
    """Unknown routes should return a consistent JSON error payload."""
    response = client.get("/api/does-not-exist")
    assert response.status_code == 404
    data = response.get_json()
    assert data["success"] is False
    assert data["error"]["code"] == 404
    assert isinstance(data["error"]["message"], str)

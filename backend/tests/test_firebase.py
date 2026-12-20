from unittest.mock import MagicMock, patch

import pytest

from app import create_app
import database.firebase as fb


@pytest.fixture(autouse=True)
def reset_firebase_singleton():
    """Reset the cached Firestore client before and after each test."""
    fb._db_client = None
    yield
    fb._db_client = None


def test_initialize_firebase_missing_credentials_path(monkeypatch):
    """Missing FIREBASE_CREDENTIALS_PATH should raise FirebaseInitializationError."""
    monkeypatch.delenv("FIREBASE_CREDENTIALS_PATH", raising=False)
    monkeypatch.setattr(fb.Config, "FIREBASE_CREDENTIALS_PATH", "")

    with patch.object(fb.firebase_admin, "_apps", {}):
        with pytest.raises(fb.FirebaseInitializationError, match="not configured"):
            fb.initialize_firebase()


def test_initialize_firebase_nonexistent_file(monkeypatch):
    """A nonexistent credentials file should raise FirebaseInitializationError."""
    monkeypatch.setenv("FIREBASE_CREDENTIALS_PATH", "does_not_exist.json")

    with patch.object(fb.firebase_admin, "_apps", {}):
        with pytest.raises(fb.FirebaseInitializationError, match="not found"):
            fb.initialize_firebase()


def test_initialize_firebase_avoids_duplicate_init(tmp_path, monkeypatch):
    """initialize_app should only be called once across repeated client requests."""
    cred_file = tmp_path / "serviceAccountKey.json"
    cred_file.write_text('{"type": "service_account"}', encoding="utf-8")
    monkeypatch.setenv("FIREBASE_CREDENTIALS_PATH", str(cred_file))

    mock_client = MagicMock()
    mock_apps = {}

    def fake_init_app(cred, options=None):
        mock_apps["[DEFAULT]"] = MagicMock()

    with (
        patch.object(fb.firebase_admin, "_apps", mock_apps),
        patch.object(fb.credentials, "Certificate", return_value=MagicMock()) as mock_cert,
        patch.object(fb.firebase_admin, "initialize_app", side_effect=fake_init_app) as mock_init,
        patch.object(fb.firestore, "client", return_value=mock_client),
    ):
        first = fb.get_firestore_client()
        second = fb.get_firestore_client()

    assert first is mock_client
    assert second is mock_client
    mock_cert.assert_called_once()
    mock_init.assert_called_once()


def test_user_scope_validation():
    """Invalid user_id or unsupported subcollections should raise ValueError."""
    with pytest.raises(ValueError):
        fb.add_user_document("", "ingredients", {"name": "Tomato"})

    with pytest.raises(ValueError):
        fb.add_user_document("user/1", "ingredients", {"name": "Tomato"})

    with pytest.raises(ValueError):
        fb.add_user_document("user123", "unknown_collection", {"name": "Tomato"})


def test_user_scoped_crud_helpers():
    """CRUD helpers should target users/{user_id}/{subcollection}."""
    mock_db = MagicMock()
    mock_subcollection = MagicMock()
    mock_db.collection.return_value.document.return_value.collection.return_value = mock_subcollection

    # Mock add()
    mock_doc_ref = MagicMock()
    mock_doc_ref.id = "ing_1"
    mock_subcollection.add.return_value = (None, mock_doc_ref)

    with patch.object(fb, "get_firestore_client", return_value=mock_db):
        created = fb.add_user_document("user_42", "ingredients", {"name": "Garlic"})

    assert created["id"] == "ing_1"
    assert created["name"] == "Garlic"
    assert "created_at" in created
    mock_db.collection.assert_called_with("users")
    mock_db.collection.return_value.document.assert_called_with("user_42")
    mock_db.collection.return_value.document.return_value.collection.assert_called_with("ingredients")

    # Mock get() all
    snap = MagicMock()
    snap.id = "ing_1"
    snap.to_dict.return_value = {"name": "Garlic"}
    mock_subcollection.stream.return_value = [snap]

    with patch.object(fb, "get_firestore_client", return_value=mock_db):
        items = fb.get_user_documents("user_42", "ingredients")

    assert items == [{"id": "ing_1", "name": "Garlic"}]

    # Mock update()
    existing_snap = MagicMock()
    existing_snap.exists = True
    updated_snap = MagicMock()
    updated_snap.id = "ing_1"
    updated_snap.to_dict.return_value = {"name": "Roasted Garlic"}
    mock_subcollection.document.return_value.get.side_effect = [existing_snap, updated_snap]

    with patch.object(fb, "get_firestore_client", return_value=mock_db):
        updated = fb.update_user_document("user_42", "ingredients", "ing_1", {"name": "Roasted Garlic"})

    assert updated == {"id": "ing_1", "name": "Roasted Garlic"}

    # Mock delete()
    delete_snap = MagicMock()
    delete_snap.exists = True
    mock_subcollection.document.return_value.get.side_effect = [delete_snap]

    with patch.object(fb, "get_firestore_client", return_value=mock_db):
        deleted = fb.delete_user_document("user_42", "ingredients", "ing_1")

    assert deleted is True
    mock_subcollection.document.return_value.delete.assert_called_once()


def test_health_db_endpoint_when_unconfigured(monkeypatch):
    """GET /api/health/db returns 503 gracefully when Firebase is not configured."""
    monkeypatch.delenv("FIREBASE_CREDENTIALS_PATH", raising=False)
    monkeypatch.setattr(fb.Config, "FIREBASE_CREDENTIALS_PATH", "")

    app = create_app()
    app.config["TESTING"] = True
    client = app.test_client()

    with patch.object(fb.firebase_admin, "_apps", {}):
        response = client.get("/api/health/db")

    assert response.status_code == 503
    data = response.get_json()
    assert data["success"] is False
    assert data["error"]["code"] == 503


def test_health_db_endpoint_when_connected():
    """GET /api/health/db returns 200 when Firestore connection succeeds."""
    mock_db = MagicMock()
    mock_db.collection.return_value.limit.return_value.get.return_value = []

    app = create_app()
    app.config["TESTING"] = True
    client = app.test_client()

    with patch.object(fb, "get_firestore_client", return_value=mock_db):
        response = client.get("/api/health/db")

    assert response.status_code == 200
    assert response.get_json() == {
        "success": True,
        "message": "Firestore connection successful",
    }

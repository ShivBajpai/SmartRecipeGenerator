from unittest.mock import MagicMock, patch

import pytest

import services.gemini_service as gs


@pytest.fixture(autouse=True)
def reset_gemini_singleton():
    """Reset the cached Gemini client before and after each test."""
    gs._gemini_client = None
    yield
    gs._gemini_client = None


def test_missing_api_key_raises_configuration_error(monkeypatch):
    """Missing GEMINI_API_KEY should raise GeminiConfigurationError."""
    monkeypatch.delenv("GEMINI_API_KEY", raising=False)
    monkeypatch.setattr(gs.Config, "GEMINI_API_KEY", "")

    with pytest.raises(gs.GeminiConfigurationError, match="GEMINI_API_KEY"):
        gs.get_gemini_client()


def test_missing_model_name_raises_configuration_error(monkeypatch):
    """Missing GEMINI_MODEL should raise GeminiConfigurationError."""
    monkeypatch.delenv("GEMINI_MODEL", raising=False)
    monkeypatch.setattr(gs.Config, "GEMINI_MODEL", "")

    with pytest.raises(gs.GeminiConfigurationError, match="GEMINI_MODEL"):
        gs._get_model_name()


def test_client_is_initialized_only_once(monkeypatch):
    """get_gemini_client should reuse the same Client instance."""
    monkeypatch.setenv("GEMINI_API_KEY", "test-key-not-real")
    mock_client = MagicMock()

    with patch.object(gs.genai, "Client", return_value=mock_client) as mock_ctor:
        first = gs.get_gemini_client()
        second = gs.get_gemini_client()

    assert first is mock_client
    assert second is mock_client
    mock_ctor.assert_called_once()


def test_generate_content_text_prompt(monkeypatch):
    """Text prompts should call models.generate_content and return stripped text."""
    monkeypatch.setenv("GEMINI_MODEL", "gemini-2.5-flash")
    mock_client = MagicMock()
    mock_response = MagicMock()
    mock_response.text = "  Use milk with lemon juice.  "
    mock_client.models.generate_content.return_value = mock_response

    with patch.object(gs, "get_gemini_client", return_value=mock_client):
        result = gs.generate_content("Substitute for buttermilk?")

    assert result == "Use milk with lemon juice."
    mock_client.models.generate_content.assert_called_once()


def test_generate_content_multimodal_image_input(monkeypatch):
    """Image bytes should be attached as a Part alongside the text prompt."""
    monkeypatch.setenv("GEMINI_MODEL", "gemini-2.5-flash")
    mock_client = MagicMock()
    mock_response = MagicMock()
    mock_response.text = "I see tomatoes and garlic."
    mock_client.models.generate_content.return_value = mock_response

    with (
        patch.object(gs, "get_gemini_client", return_value=mock_client),
        patch.object(gs.types.Part, "from_bytes", return_value="IMAGE_PART") as mock_part,
    ):
        result = gs.generate_content(
            "What ingredients are in this photo?",
            image_bytes=b"\x89PNG\r\n\x1a\n",
            image_mime_type="image/png",
        )

    assert result == "I see tomatoes and garlic."
    mock_part.assert_called_once_with(data=b"\x89PNG\r\n\x1a\n", mime_type="image/png")
    call_kwargs = mock_client.models.generate_content.call_args.kwargs
    assert call_kwargs["contents"] == ["What ingredients are in this photo?", "IMAGE_PART"]


def test_generate_content_structured_json_validation(monkeypatch):
    """Structured JSON responses should be parsed and validated against required_keys."""
    monkeypatch.setenv("GEMINI_MODEL", "gemini-2.5-flash")
    mock_client = MagicMock()
    mock_response = MagicMock()
    mock_response.text = '```json\n{"title": "Pasta", "minutes": 15}\n```'
    mock_client.models.generate_content.return_value = mock_response

    with patch.object(gs, "get_gemini_client", return_value=mock_client):
        result = gs.generate_content(
            "Give me a quick pasta recipe as JSON.",
            response_json=True,
            required_keys=["title", "minutes"],
        )

    assert result == {"title": "Pasta", "minutes": 15}


def test_generate_content_invalid_json_raises(monkeypatch):
    """Invalid JSON in structured mode should raise GeminiServiceError."""
    monkeypatch.setenv("GEMINI_MODEL", "gemini-2.5-flash")
    mock_client = MagicMock()
    mock_response = MagicMock()
    mock_response.text = "Not valid JSON"
    mock_client.models.generate_content.return_value = mock_response

    with patch.object(gs, "get_gemini_client", return_value=mock_client):
        with pytest.raises(gs.GeminiServiceError, match="invalid JSON"):
            gs.generate_content("Return JSON", response_json=True)


def test_generate_content_empty_response_raises(monkeypatch):
    """Empty responses from Gemini should raise GeminiServiceError."""
    monkeypatch.setenv("GEMINI_MODEL", "gemini-2.5-flash")
    mock_client = MagicMock()
    mock_response = MagicMock()
    mock_response.text = "   "
    mock_client.models.generate_content.return_value = mock_response

    with patch.object(gs, "get_gemini_client", return_value=mock_client):
        with pytest.raises(gs.GeminiServiceError, match="empty response"):
            gs.generate_content("Hello")


def test_generate_content_timeout_raises(monkeypatch):
    """Timeouts should raise GeminiServiceError."""
    monkeypatch.setenv("GEMINI_MODEL", "gemini-2.5-flash")
    mock_client = MagicMock()
    mock_client.models.generate_content.side_effect = TimeoutError("timed out")

    with patch.object(gs, "get_gemini_client", return_value=mock_client):
        with pytest.raises(gs.GeminiServiceError, match="timed out"):
            gs.generate_content("Hello")


def test_test_gemini_connection_sends_cooking_question():
    """test_gemini_connection should send a cooking question via generate_content."""
    with patch.object(gs, "generate_content", return_value="Use yogurt or lemon + milk.") as mock_gen:
        answer = gs.test_gemini_connection()

    assert answer == "Use yogurt or lemon + milk."
    mock_gen.assert_called_once()

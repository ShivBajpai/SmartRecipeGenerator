"""Google Gemini AI client initialization and reusable prompt helpers."""

import json
import logging
import os
import re
from typing import Any

from google import genai
from google.genai import types
from google.genai.errors import APIError

from config import Config

logger = logging.getLogger(__name__)

# Cached Gemini client so we only initialize once
_gemini_client = None

ALLOWED_IMAGE_MIME_TYPES = frozenset({
    "image/jpeg",
    "image/png",
    "image/webp",
    "image/heic",
    "image/heif",
})


class GeminiConfigurationError(Exception):
    """Raised when required Gemini configuration (API key or model) is missing."""


class GeminiServiceError(Exception):
    """Raised when a Gemini API call fails, times out, or returns invalid data."""


def _get_api_key() -> str:
    """Read the Gemini API key from environment variables without exposing it."""
    api_key = (os.getenv("GEMINI_API_KEY") or Config.GEMINI_API_KEY or "").strip()
    if not api_key:
        raise GeminiConfigurationError(
            "GEMINI_API_KEY is not configured in environment variables."
        )
    return api_key


def _get_model_name(model_name: str | None = None) -> str:
    """Read the Gemini model name from argument or environment variables."""
    resolved = (
        model_name
        or os.getenv("GEMINI_MODEL")
        or Config.GEMINI_MODEL
        or ""
    ).strip()
    if not resolved:
        raise GeminiConfigurationError(
            "GEMINI_MODEL is not configured in environment variables."
        )
    return resolved


def _get_timeout_ms(timeout_seconds: int | None = None) -> int:
    """Return HTTP request timeout in milliseconds."""
    seconds = timeout_seconds if timeout_seconds is not None else Config.GEMINI_TIMEOUT_SECONDS
    if not isinstance(seconds, (int, float)) or seconds <= 0:
        raise ValueError("timeout_seconds must be a positive number.")
    return int(seconds * 1000)


def get_gemini_client(timeout_seconds: int | None = None) -> genai.Client:
    """Initialize and return the singleton Google Gen AI client."""
    global _gemini_client

    if _gemini_client is not None:
        return _gemini_client

    api_key = _get_api_key()
    timeout_ms = _get_timeout_ms(timeout_seconds)

    try:
        _gemini_client = genai.Client(
            api_key=api_key,
            http_options=types.HttpOptions(timeout=timeout_ms),
        )
    except Exception as exc:
        logger.exception("Failed to initialize Gemini client.")
        raise GeminiConfigurationError(
            "Failed to initialize the Gemini client. Check your configuration."
        ) from exc

    return _gemini_client


def _build_contents(
    prompt: str,
    image_bytes: bytes | None = None,
    image_mime_type: str = "image/jpeg",
) -> list[Any]:
    """Build the contents list for text-only or multimodal (text + image) prompts."""
    if not isinstance(prompt, str) or not prompt.strip():
        raise ValueError("prompt must be a non-empty string.")

    contents: list[Any] = [prompt.strip()]

    if image_bytes is not None:
        if not isinstance(image_bytes, (bytes, bytearray)) or len(image_bytes) == 0:
            raise ValueError("image_bytes must be a non-empty bytes object.")
        if image_mime_type not in ALLOWED_IMAGE_MIME_TYPES:
            allowed = ", ".join(sorted(ALLOWED_IMAGE_MIME_TYPES))
            raise ValueError(
                f"Unsupported image_mime_type '{image_mime_type}'. Allowed: {allowed}."
            )
        contents.append(
            types.Part.from_bytes(
                data=bytes(image_bytes),
                mime_type=image_mime_type,
            )
        )

    return contents


def _strip_markdown_fences(raw_text: str) -> str:
    """Remove optional ```json ... ``` code fences around JSON output."""
    cleaned = raw_text.strip()
    fence_match = re.match(r"^```(?:json)?\s*(.*?)\s*```$", cleaned, re.DOTALL | re.IGNORECASE)
    if fence_match:
        return fence_match.group(1).strip()
    return cleaned


def validate_json_response(
    raw_text: str,
    required_keys: list[str] | tuple[str, ...] | None = None,
) -> dict[str, Any] | list[Any]:
    """Parse and validate AI-generated JSON text."""
    if not isinstance(raw_text, str) or not raw_text.strip():
        raise GeminiServiceError("Gemini returned an empty response.")

    cleaned = _strip_markdown_fences(raw_text)
    try:
        parsed = json.loads(cleaned)
    except json.JSONDecodeError as exc:
        raise GeminiServiceError("Gemini returned invalid JSON.") from exc

    if not isinstance(parsed, (dict, list)):
        raise GeminiServiceError("Gemini JSON response must be a JSON object or array.")

    if required_keys:
        if not isinstance(parsed, dict):
            raise GeminiServiceError(
                "Gemini JSON response must be a JSON object when required_keys are specified."
            )
        missing = [key for key in required_keys if key not in parsed]
        if missing:
            raise GeminiServiceError(
                f"Gemini JSON response is missing required keys: {', '.join(missing)}."
            )

    return parsed


def generate_content(
    prompt: str,
    *,
    image_bytes: bytes | None = None,
    image_mime_type: str = "image/jpeg",
    system_instruction: str | None = None,
    response_json: bool = False,
    response_schema: Any = None,
    required_keys: list[str] | tuple[str, ...] | None = None,
    temperature: float | None = None,
    model_name: str | None = None,
) -> str | dict[str, Any] | list[Any]:
    """
    Send a text or multimodal (text + image) prompt to Gemini.

    When `response_json=True` or `response_schema` is provided, requests
    structured JSON output and returns the parsed, validated Python object.
    Otherwise returns the response text string.
    """
    contents = _build_contents(
        prompt=prompt,
        image_bytes=image_bytes,
        image_mime_type=image_mime_type,
    )
    resolved_model = _get_model_name(model_name)
    client = get_gemini_client()

    config_kwargs: dict[str, Any] = {}
    if system_instruction:
        config_kwargs["system_instruction"] = system_instruction
    if temperature is not None:
        config_kwargs["temperature"] = temperature
    if response_json or response_schema is not None:
        config_kwargs["response_mime_type"] = "application/json"
    if response_schema is not None:
        config_kwargs["response_schema"] = response_schema

    gen_config = types.GenerateContentConfig(**config_kwargs) if config_kwargs else None

    try:
        response = client.models.generate_content(
            model=resolved_model,
            contents=contents,
            config=gen_config,
        )
    except APIError as exc:
        logger.warning("Gemini API error (status=%s).", getattr(exc, "code", "unknown"))
        raise GeminiServiceError("Gemini API request failed.") from exc
    except TimeoutError as exc:
        logger.warning("Gemini API request timed out.")
        raise GeminiServiceError("Gemini API request timed out.") from exc
    except Exception as exc:
        logger.exception("Unexpected error calling Gemini API.")
        raise GeminiServiceError("Failed to get a response from Gemini.") from exc

    raw_text = getattr(response, "text", None)
    if not isinstance(raw_text, str) or not raw_text.strip():
        raise GeminiServiceError("Gemini returned an empty response.")

    if response_json or response_schema is not None:
        return validate_json_response(raw_text, required_keys=required_keys)

    return raw_text.strip()


def test_gemini_connection() -> str:
    """Send a simple cooking-related question to Gemini and return its response."""
    return generate_content(
        "What are 3 quick substitutes for buttermilk in baking? Reply in 2 short sentences."
    )

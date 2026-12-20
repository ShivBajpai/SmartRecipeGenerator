"""
Services package.

Exports Gemini AI client initialization and reusable prompt helpers.
"""

from .gemini_service import (
    ALLOWED_IMAGE_MIME_TYPES,
    GeminiConfigurationError,
    GeminiServiceError,
    generate_content,
    get_gemini_client,
    test_gemini_connection,
    validate_json_response,
)

__all__ = [
    "ALLOWED_IMAGE_MIME_TYPES",
    "GeminiConfigurationError",
    "GeminiServiceError",
    "generate_content",
    "get_gemini_client",
    "test_gemini_connection",
    "validate_json_response",
]

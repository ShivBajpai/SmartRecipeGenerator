import os
from pathlib import Path
from dotenv import load_dotenv

# Load environment variables from backend/.env if present
load_dotenv(Path(__file__).resolve().parent / ".env")


class Config:
    """Base configuration for the Smart Recipe Generator backend."""

    # Disabled by default for production safety; set FLASK_DEBUG=True locally if needed
    DEBUG = os.getenv("FLASK_DEBUG", "False").lower() in ("true", "1", "yes")
    PORT = int(os.getenv("PORT", 5000))

    # Comma-separated list of allowed frontend origins for CORS
    _raw_origins = os.getenv("CORS_ORIGIN", "http://localhost:5173")
    CORS_ORIGINS = [origin.strip() for origin in _raw_origins.split(",") if origin.strip()]
    CORS_ORIGIN = CORS_ORIGINS[0] if len(CORS_ORIGINS) == 1 else CORS_ORIGINS

    # Request and upload size limits
    MAX_IMAGE_SIZE_MB = int(os.getenv("MAX_IMAGE_SIZE_MB", 5))
    MAX_IMAGE_SIZE_BYTES = MAX_IMAGE_SIZE_MB * 1024 * 1024
    MAX_REQUEST_SIZE_MB = int(os.getenv("MAX_REQUEST_SIZE_MB", 10))
    MAX_CONTENT_LENGTH = MAX_REQUEST_SIZE_MB * 1024 * 1024

    # Gemini AI configuration
    GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "")
    GEMINI_MODEL = os.getenv("GEMINI_MODEL", "gemini-3.5-flash-lite")
    GEMINI_TIMEOUT_SECONDS = int(os.getenv("GEMINI_TIMEOUT_SECONDS", 30))

    # Firebase Firestore configuration
    FIREBASE_CREDENTIALS_PATH = os.getenv("FIREBASE_CREDENTIALS_PATH", "")
    FIREBASE_PROJECT_ID = os.getenv("FIREBASE_PROJECT_ID", "")

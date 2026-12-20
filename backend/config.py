import os
from pathlib import Path
from dotenv import load_dotenv

# Load environment variables from backend/.env if present
load_dotenv(Path(__file__).resolve().parent / ".env")


class Config:
    """Base configuration for the Smart Recipe Generator backend."""

    DEBUG = os.getenv("FLASK_DEBUG", "True").lower() in ("true", "1", "yes")
    PORT = int(os.getenv("PORT", 5000))

    # Allow requests from the React + Vite development server
    CORS_ORIGIN = os.getenv("CORS_ORIGIN", "http://localhost:5173")

    # Placeholders for future Firebase Firestore and Gemini API integration
    GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "")
    FIREBASE_CREDENTIALS_PATH = os.getenv("FIREBASE_CREDENTIALS_PATH", "")
    FIREBASE_PROJECT_ID = os.getenv("FIREBASE_PROJECT_ID", "")

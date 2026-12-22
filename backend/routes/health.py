from flask import Blueprint, jsonify

from database import check_firestore_connection
from utils import error_response

health_bp = Blueprint("health", __name__)


@health_bp.route("/api/health", methods=["GET"])
def health_check():
    """Return a simple JSON status confirming the backend is running."""
    return jsonify({
        "success": True,
        "message": "Backend is running",
    }), 200


@health_bp.route("/api/health/db", methods=["GET"])
def database_health_check():
    """Verify Firestore connectivity without exposing sensitive credentials."""
    status = check_firestore_connection()
    if status["connected"]:
        return jsonify({
            "success": True,
            "message": status["message"],
        }), 200

    return error_response(status["message"], 503)

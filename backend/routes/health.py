from flask import Blueprint, jsonify

health_bp = Blueprint("health", __name__)


@health_bp.route("/api/health", methods=["GET"])
def health_check():
    """Return a simple JSON status confirming the backend is running."""
    return jsonify({
        "success": True,
        "message": "Backend is running",
    }), 200

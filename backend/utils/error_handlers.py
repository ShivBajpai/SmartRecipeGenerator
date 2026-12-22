from flask import jsonify
from werkzeug.exceptions import HTTPException


def error_response(message: str, status_code: int = 400):
    """Build a consistent JSON error response without exposing internal details."""
    return jsonify({
        "success": False,
        "message": message,
        "error": {
            "code": status_code,
            "message": message,
        },
    }), status_code


def register_error_handlers(app):
    """Register consistent JSON error handlers on the Flask app."""

    @app.errorhandler(HTTPException)
    def handle_http_exception(error: HTTPException):
        return error_response(error.description or error.name, error.code or 500)

    @app.errorhandler(Exception)
    def handle_unexpected_exception(error: Exception):
        app.logger.exception("Unhandled exception: %s", error)
        return error_response("An unexpected internal server error occurred.", 500)

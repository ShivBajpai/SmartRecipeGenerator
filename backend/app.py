from flask import Flask
from flask_cors import CORS

from config import Config
from routes import (
    assistant_bp,
    dashboard_bp,
    health_bp,
    ingredients_bp,
    leftovers_bp,
    recipes_bp,
    shopping_list_bp,
)
from utils import register_error_handlers


def create_app(config_class=Config) -> Flask:
    """Create and configure the Flask application."""
    app = Flask(__name__)
    app.config.from_object(config_class)

    # Enable CORS for configured React frontend origin(s)
    CORS(
        app,
        resources={
            r"/api/*": {
                "origins": app.config["CORS_ORIGINS"],
                "methods": ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
                "allow_headers": ["Content-Type", "Authorization", "X-User-ID"],
            }
        },
    )

    # Register route blueprints
    app.register_blueprint(assistant_bp)
    app.register_blueprint(dashboard_bp)
    app.register_blueprint(health_bp)
    app.register_blueprint(ingredients_bp)
    app.register_blueprint(leftovers_bp)
    app.register_blueprint(recipes_bp)
    app.register_blueprint(shopping_list_bp)

    # Register consistent JSON error handlers
    register_error_handlers(app)

    return app


app = create_app()

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=app.config["PORT"], debug=app.config["DEBUG"])

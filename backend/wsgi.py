"""Production WSGI entry point for Gunicorn / Waitress / cloud hosts."""

from app import create_app

app = create_app()

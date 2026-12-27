import uuid
from flask import Flask, g, request

from app.routes.weather_routes import weather_bp


def create_app():
    app = Flask(__name__)

    @app.before_request
    def attach_request_id():
        g.request_id = request.headers.get("X-Request-ID") or str(uuid.uuid4())[:8]

    app.register_blueprint(weather_bp)
    return app

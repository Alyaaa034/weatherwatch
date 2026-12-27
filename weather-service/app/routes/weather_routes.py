from flask import Blueprint

from app.controllers.weather_controller import (
    get_weather_handler,
    health,
    refresh_weather_handler,
)

weather_bp = Blueprint("weather", __name__)

weather_bp.get("/health")(health)
weather_bp.get("/weather")(get_weather_handler)
weather_bp.post("/weather/refresh")(refresh_weather_handler)

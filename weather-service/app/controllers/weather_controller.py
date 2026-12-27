from flask import jsonify, request

from app.logger import log_json
from app.services.weather_service import check_health, get_weather, refresh_weather


def health():
    try:
        check_health()
        return jsonify({"status": "ok", "service": "weather-service", "mongodb": "connected"}), 200
    except Exception as err:
        log_json("ERROR", "Koneksi MongoDB gagal", error=str(err))
        return jsonify({"status": "error", "service": "weather-service", "mongodb": "disconnected"}), 503


def get_weather_handler():
    city = (request.args.get("city") or "").strip()
    if not city:
        return jsonify({"error": "Parameter 'city' wajib diisi"}), 400
    body, status = get_weather(city)
    return jsonify(body), status


def refresh_weather_handler():
    data = request.get_json(silent=True) or {}
    city = (data.get("city") or "").strip()
    if not city:
        return jsonify({"error": "Field 'city' wajib diisi"}), 400
    body, status = refresh_weather(city)
    return jsonify(body), status

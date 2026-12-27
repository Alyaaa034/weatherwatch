import json
import os
import uuid
from datetime import datetime, timedelta, timezone

from dotenv import load_dotenv
from flask import Flask, g, has_request_context, jsonify, request
from pymongo import MongoClient

from weather_client import CityNotFoundError, get_weather_from_open_meteo

load_dotenv()

app = Flask(__name__)

PORT = int(os.getenv("PORT", os.getenv("WEATHER_SERVICE_PORT", 3001)))
MONGO_URI = os.getenv("MONGO_URI", "mongodb://localhost:27017/weather_db")
CACHE_MINUTES = 15

client = MongoClient(MONGO_URI, serverSelectionTimeoutMS=5000)
db = client.get_default_database(default="weather_db")
weather_col = db["weather_cache"]


def log_json(level, message, **extra):
    request_id = getattr(g, "request_id", "-") if has_request_context() else "-"
    entry = {
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "level": level,
        "service": "weather-service",
        "request_id": request_id,
        "message": message,
        **extra,
    }
    print(json.dumps(entry), flush=True)


@app.before_request
def attach_request_id():
    g.request_id = request.headers.get("X-Request-ID") or str(uuid.uuid4())[:8]


def format_response(doc, stale=False):
    return {
        "location": doc["location"],
        "current": doc["current"],
        "hourly": doc["hourly"],
        "daily": doc["daily"],
        "updated_at": doc["updated_at"],
        "stale": stale,
    }


def is_fresh(doc):
    updated_at = datetime.fromisoformat(doc["updated_at"])
    return datetime.now(timezone.utc) - updated_at < timedelta(minutes=CACHE_MINUTES)


def fetch_and_save(city, cached_doc):
    city_key = city.lower()
    try:
        data = get_weather_from_open_meteo(city)
        now = datetime.now(timezone.utc).isoformat()
        doc = {"city_key": city_key, **data, "updated_at": now}
        weather_col.replace_one({"city_key": city_key}, doc, upsert=True)
        log_json("INFO", "Data cuaca berhasil diperbarui", city=city)
        return jsonify(format_response(doc, stale=False)), 200
    except CityNotFoundError as err:
        log_json("WARN", str(err), city=city)
        return jsonify({"error": str(err)}), 404
    except Exception as err:
        log_json("ERROR", "Gagal mengambil data Open-Meteo", city=city, error=str(err))
        if cached_doc:
            log_json("WARN", "Mengembalikan data cache lama (stale)", city=city)
            return jsonify(format_response(cached_doc, stale=True)), 200
        return jsonify({"error": "Layanan cuaca sedang tidak tersedia dan data cadangan belum ada"}), 503


@app.get("/health")
def health():
    try:
        client.admin.command("ping")
        return jsonify({"status": "ok", "service": "weather-service", "mongodb": "connected"}), 200
    except Exception as err:
        log_json("ERROR", "Koneksi MongoDB gagal", error=str(err))
        return jsonify({"status": "error", "service": "weather-service", "mongodb": "disconnected"}), 503


@app.get("/weather")
def get_weather():
    city = (request.args.get("city") or "").strip()
    if not city:
        return jsonify({"error": "Parameter 'city' wajib diisi"}), 400

    cached = weather_col.find_one({"city_key": city.lower()})
    if cached and is_fresh(cached):
        log_json("INFO", "Mengambil data cuaca dari cache MongoDB", city=city)
        return jsonify(format_response(cached, stale=False)), 200

    return fetch_and_save(city, cached)


@app.post("/weather/refresh")
def refresh_weather():
    body = request.get_json(silent=True) or {}
    city = (body.get("city") or "").strip()
    if not city:
        return jsonify({"error": "Field 'city' wajib diisi"}), 400

    cached = weather_col.find_one({"city_key": city.lower()})
    return fetch_and_save(city, cached)


if __name__ == "__main__":
    log_json("INFO", f"Weather service berjalan di port {PORT}")
    app.run(host="0.0.0.0", port=PORT)

from datetime import datetime, timedelta, timezone
from flask import g, has_request_context

from app.clients.open_meteo import CityNotFoundError, get_weather_from_open_meteo
from app.clients.rabbit_publisher import publish_weather_updated
from app.logger import log_json
from app.models.weather_model import find_cached, ping_db, save_weather

CACHE_MINUTES = 15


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
        save_weather(city_key, doc)
        log_json("INFO", "Data cuaca berhasil diperbarui", city=city)
        req_id = getattr(g, "request_id", "-") if has_request_context() else "-"
        rain_chance = doc["hourly"][0]["rain_chance"] if doc.get("hourly") else 0
        publish_weather_updated(
            doc["location"]["name"], now, doc["current"]["temperature"], rain_chance, req_id
        )
        return format_response(doc, stale=False), 200
    except CityNotFoundError as err:
        log_json("WARN", str(err), city=city)
        return {"error": str(err)}, 404
    except Exception as err:
        log_json("ERROR", "Gagal mengambil data Open-Meteo", city=city, error=str(err))
        if cached_doc:
            log_json("WARN", "Mengembalikan data cache lama (stale)", city=city)
            return format_response(cached_doc, stale=True), 200
        return {"error": "Layanan cuaca sedang tidak tersedia dan data cadangan belum ada"}, 503


def get_weather(city):
    cached = find_cached(city.lower())
    if cached and is_fresh(cached):
        log_json("INFO", "Mengambil data cuaca dari cache MongoDB", city=city)
        return format_response(cached, stale=False), 200
    return fetch_and_save(city, cached)


def refresh_weather(city):
    cached = find_cached(city.lower())
    return fetch_and_save(city, cached)


def check_health():
    ping_db()

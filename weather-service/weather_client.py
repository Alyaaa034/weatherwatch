import time
import requests

GEOCODING_URL = "https://geocoding-api.open-meteo.com/v1/search"
FORECAST_URL = "https://api.open-meteo.com/v1/forecast"
TIMEOUT_SECONDS = 5
MAX_RETRIES = 3


class CityNotFoundError(Exception):
    pass


def fetch_json(url, params):
    last_error = None
    for attempt in range(1, MAX_RETRIES + 1):
        try:
            res = requests.get(url, params=params, timeout=TIMEOUT_SECONDS)
            res.raise_for_status()
            return res.json()
        except requests.RequestException as err:
            last_error = err
            if attempt < MAX_RETRIES:
                time.sleep(1)
    raise last_error


def get_weather_from_open_meteo(city):
    geo = fetch_json(GEOCODING_URL, {"name": city, "count": 1, "format": "json"})
    results = geo.get("results") or []
    if not results:
        raise CityNotFoundError(f"Kota '{city}' tidak ditemukan")

    loc = results[0]
    forecast = fetch_json(
        FORECAST_URL,
        {
            "latitude": loc["latitude"],
            "longitude": loc["longitude"],
            "current": "temperature_2m,relative_humidity_2m,apparent_temperature,wind_speed_10m,weather_code,uv_index",
            "hourly": "temperature_2m,weather_code,precipitation_probability",
            "daily": "temperature_2m_max,temperature_2m_min,weather_code,sunrise,sunset",
            "forecast_days": 7,
            "timezone": "auto",
        },
    )

    cur = forecast.get("current", {})
    hr = forecast.get("hourly", {})
    dy = forecast.get("daily", {})

    # Ambil 24 jam ke depan mulai dari jam saat ini
    times = hr.get("time", [])
    cur_hour = cur.get("time", "")[:13]
    start = next((i for i, t in enumerate(times) if t.startswith(cur_hour)), 0)

    hourly_list = [
        {
            "time": times[i],
            "temperature": hr["temperature_2m"][i],
            "weather_code": hr["weather_code"][i],
            "rain_chance": hr["precipitation_probability"][i],
        }
        for i in range(start, min(start + 24, len(times)))
    ]

    daily_list = [
        {
            "date": dy["time"][i],
            "temp_max": dy["temperature_2m_max"][i],
            "temp_min": dy["temperature_2m_min"][i],
            "weather_code": dy["weather_code"][i],
            "sunrise": dy["sunrise"][i],
            "sunset": dy["sunset"][i],
        }
        for i in range(len(dy.get("time", [])))
    ]

    return {
        "location": {
            "name": loc.get("name", city),
            "country": loc.get("country", ""),
            "latitude": loc["latitude"],
            "longitude": loc["longitude"],
            "timezone": forecast.get("timezone", "auto"),
        },
        "current": {
            "time": cur.get("time"),
            "temperature": cur.get("temperature_2m"),
            "humidity": cur.get("relative_humidity_2m"),
            "apparent_temperature": cur.get("apparent_temperature"),
            "wind_speed": cur.get("wind_speed_10m"),
            "weather_code": cur.get("weather_code"),
            "uv_index": cur.get("uv_index"),
        },
        "hourly": hourly_list,
        "daily": daily_list,
    }

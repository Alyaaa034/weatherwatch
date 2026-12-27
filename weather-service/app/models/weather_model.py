import os
from pymongo import MongoClient

MONGO_URI = os.getenv("MONGO_URI", "mongodb://localhost:27017/weather_db")

client = MongoClient(MONGO_URI, serverSelectionTimeoutMS=5000)
db = client.get_default_database(default="weather_db")
weather_col = db["weather_cache"]


def ping_db():
    client.admin.command("ping")


def find_cached(city_key):
    return weather_col.find_one({"city_key": city_key})


def save_weather(city_key, doc):
    weather_col.replace_one({"city_key": city_key}, doc, upsert=True)

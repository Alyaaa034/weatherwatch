import os
from dotenv import load_dotenv

load_dotenv()

from app import create_app
from app.logger import log_json

PORT = int(os.getenv("PORT", os.getenv("WEATHER_SERVICE_PORT", 3001)))
app = create_app()

if __name__ == "__main__":
    log_json("INFO", f"Weather service berjalan di port {PORT}")
    app.run(host="0.0.0.0", port=PORT)

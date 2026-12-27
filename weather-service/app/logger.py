import json
from datetime import datetime, timezone
from flask import g, has_request_context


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

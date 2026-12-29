import json
import os
import pika

from app.logger import log_json

RABBITMQ_URL = os.getenv("RABBITMQ_URL", "amqp://localhost:5672/")
QUEUE_NAME = "weather.updated"


def publish_weather_updated(city, updated_at, temperature, rain_chance, request_id):
    payload = {
        "city": city,
        "updated_at": updated_at,
        "temperature": temperature,
        "rain_chance": rain_chance,
        "request_id": request_id,
    }
    try:
        params = pika.URLParameters(RABBITMQ_URL)
        params.socket_timeout = 3
        params.blocked_connection_timeout = 3
        params.connection_attempts = 1
        conn = pika.BlockingConnection(params)
        ch = conn.channel()
        ch.queue_declare(queue=QUEUE_NAME, durable=True)
        ch.basic_publish(
            exchange="",
            routing_key=QUEUE_NAME,
            body=json.dumps(payload),
            properties=pika.BasicProperties(delivery_mode=2),
        )
        conn.close()
        log_json("INFO", "Event weather.updated dikirim ke RabbitMQ", city=city)
    except Exception as err:
        log_json("WARN", "Gagal mengirim event ke RabbitMQ", city=city, error=str(err))

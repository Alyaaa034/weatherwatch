const amqp = require("amqplib");
const { logJson } = require("../logger");
const { findSubscribersByCity, insertNotification } = require("../models/subscriptionModel");

const RABBITMQ_URL = process.env.RABBITMQ_URL || "amqp://localhost:5672/";
const QUEUE_NAME = "weather.updated";

async function startConsumer() {
  try {
    const conn = await amqp.connect(RABBITMQ_URL);
    conn.on("close", () => {
      logJson("WARN", "Koneksi RabbitMQ terputus, mencoba sambung ulang...");
      setTimeout(startConsumer, 3000);
    });
    conn.on("error", () => {});

    const ch = await conn.createChannel();
    await ch.assertQueue(QUEUE_NAME, { durable: true });
    ch.prefetch(1);
    logJson("INFO", "Consumer RabbitMQ aktif menunggu event weather.updated");

    ch.consume(
      QUEUE_NAME,
      async (msg) => {
        if (!msg) return;
        let data;
        try {
          data = JSON.parse(msg.content.toString());
          const { city, temperature, request_id: requestId = "-" } = data;
          const subs = await findSubscribersByCity(city);
          const text = `Cuaca ${city} diperbarui: ${temperature}°C`;

          for (const row of subs) {
            await insertNotification(row.user_id, city, text);
          }

          logJson("INFO", "Event weather.updated diproses", requestId, {
            city,
            subscribers: subs.length,
          });
          ch.ack(msg);
        } catch (err) {
          logJson("ERROR", "Gagal memproses event weather.updated", data?.request_id || "-", {
            error: err.message,
          });
          ch.nack(msg, false, true);
        }
      },
      { noAck: false }
    );
  } catch (err) {
    logJson("WARN", "RabbitMQ belum siap, mencoba ulang dalam 3 detik", "-", { error: err.message });
    setTimeout(startConsumer, 3000);
  }
}

module.exports = { startConsumer };

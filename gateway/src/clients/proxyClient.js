const { logJson } = require("../logger");

const TIMEOUT_MS = 20000;

async function forwardRequest(targetUrl, req, res) {
  const headers = { "X-Request-ID": req.requestId };
  if (req.userId) {
    headers["X-User-Id"] = String(req.userId);
  }
  if (req.body && Object.keys(req.body).length > 0) {
    headers["Content-Type"] = "application/json";
  }

  try {
    const response = await fetch(targetUrl, {
      method: req.method,
      headers,
      body: ["GET", "HEAD"].includes(req.method) ? undefined : JSON.stringify(req.body || {}),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });

    const text = await response.text();
    const contentType = response.headers.get("content-type") || "application/json";
    res.status(response.status).set("Content-Type", contentType).send(text);
  } catch (err) {
    logJson("ERROR", "Gagal menghubungi service tujuan", req.requestId, {
      target: targetUrl,
      error: err.message,
    });
    res.status(503).json({ message: "Layanan tujuan sedang tidak tersedia atau timeout" });
  }
}

module.exports = { forwardRequest };

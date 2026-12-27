function logJson(level, message, requestId = "-", extra = {}) {
  console.log(
    JSON.stringify({
      timestamp: new Date().toISOString(),
      level,
      service: "subscription-service",
      request_id: requestId,
      message,
      ...extra,
    })
  );
}

module.exports = { logJson };

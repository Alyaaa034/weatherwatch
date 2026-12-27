const crypto = require("crypto");
const express = require("express");
const cors = require("cors");
const routes = require("./routes");

const app = express();

app.use(cors({ origin: process.env.FRONTEND_ORIGIN || "http://localhost:5173" }));
app.use(express.json());

app.use((req, res, next) => {
  delete req.headers["x-user-id"];
  req.requestId = req.header("X-Request-ID") || crypto.randomBytes(4).toString("hex");
  next();
});

app.use(routes);

module.exports = app;

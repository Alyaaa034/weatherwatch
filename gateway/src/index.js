require("dotenv").config();
const app = require("./app");
const { logJson } = require("./logger");

const PORT = process.env.PORT || process.env.GATEWAY_PORT || 3000;

app.listen(PORT, () => logJson("INFO", `Gateway berjalan di port ${PORT}`));

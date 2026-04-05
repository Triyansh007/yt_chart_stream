//src/api/routes/index.js
const router = require("express").Router();

const chartsRoutes = require("./charts.routes");
const streamRoutes = require("./stream.routes");
const dashboardRoutes = require("./dashboard.routes");
const settingsRoutes = require("./settings.routes");
const presetsRoutes = require("./presets.routes");
const marketsRoutes = require("./markets.routes");
const cryptoRoutes = require("../../markets/crypto/crypto.routes");

router.use("/crypto", cryptoRoutes);
router.use("/charts", chartsRoutes);
router.use("/stream", streamRoutes);
router.use("/dashboard", dashboardRoutes);
router.use("/settings", settingsRoutes);
router.use("/presets", presetsRoutes);
router.use("/markets", marketsRoutes);

module.exports = router;

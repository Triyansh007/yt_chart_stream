//src/markets/crypto/crypto.routes.js
const router = require("express").Router();
const controller = require("./crypto.controller");

router.get("/status", controller.status);
router.get("/symbols", controller.symbols);
router.post("/symbols/:symbol/enable", controller.enableSymbol);
router.post("/symbols/:symbol/disable", controller.disableSymbol);
router.get("/candles", controller.candles);
router.post("/bootstrap", controller.bootstrap);
router.post("/stream/start", controller.startStream);
router.post("/stream/stop", controller.stopStream);

module.exports = router;

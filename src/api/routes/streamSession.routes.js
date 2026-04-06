//src/api/routes/streamSession.routes.js

const router = require("express").Router();
const controller = require("../controllers/streamSession.controller");

router.get("/status", controller.getSessionStatus);
router.post("/start", controller.startSession);
router.post("/stop", controller.stopSession);

module.exports = router;

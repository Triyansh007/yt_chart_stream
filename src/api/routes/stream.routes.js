//src/api/routes/stream.routes.js

const router = require("express").Router();
const controller = require("../controllers/stream.controller");

router.get("/status", controller.status);
router.post("/start", controller.start);
router.post("/stop", controller.stop);
router.post("/update", controller.update);

module.exports = router;

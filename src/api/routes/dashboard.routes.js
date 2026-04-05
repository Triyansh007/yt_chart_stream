//src/api/routes/dashboard.routes.js

const router = require("express").Router();
const controller = require("../controllers/dashboard.controller");

router.get("/state", controller.state);
router.post("/scene", controller.setScene);
router.post("/stop", controller.stopStream);

module.exports = router;

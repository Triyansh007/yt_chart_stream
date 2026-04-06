//src/api/routes/layout.routes.js

const router = require("express").Router();
const controller = require("../controllers/layout.controller");

router.get("/", controller.listLayouts);
router.post("/", controller.saveLayout);
router.post("/:name/load", controller.loadLayout);

module.exports = router;

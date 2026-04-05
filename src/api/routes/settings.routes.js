//src/api/routes/settings.routes.js

const router = require("express").Router();
const controller = require("../controllers/settings.controller");

router.get("/", controller.list);
router.get("/:key", controller.getOne);
router.post("/:key", controller.setOne);

module.exports = router;

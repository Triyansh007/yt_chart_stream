//src/api/routes/presets.routes.js

const router = require("express").Router();
const controller = require("../controllers/presets.controller");

router.get("/", controller.list);
router.get("/:name", controller.getOne);
router.post("/", controller.save);
router.delete("/:name", controller.remove);

module.exports = router;

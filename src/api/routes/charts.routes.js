//src/api/routes/charts.routes.js

const router = require("express").Router();
const controller = require("../controllers/charts.controller");

router.get("/render", controller.render);
router.get("/data", controller.data);

module.exports = router;

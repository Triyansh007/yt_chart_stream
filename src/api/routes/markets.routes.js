//src/api/routes/markets.routes.js

const router = require("express").Router();
const controller = require("../controllers/markets.controller");

router.get("/", controller.list);

module.exports = router;

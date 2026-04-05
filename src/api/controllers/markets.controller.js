//src/api/controllers/markets.controller.js

const { listMarkets } = require("../../services/marketRegistry");

async function list(req, res, next) {
  try {
    res.json({ ok: true, data: listMarkets() });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  list,
};

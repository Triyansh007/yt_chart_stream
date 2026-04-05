//src/api/controllers/charts.controller.js

const chartManager = require("../../chart/engine/chartManager");

async function render(req, res, next) {
  try {
    const {
      symbol = "BTCUSDT",
      interval = "5m",
      limit = 120,
      width = 1920,
      height = 1080,
      theme = "dark",
      format = "svg",
    } = req.query;

    const options = {
      symbol,
      interval,
      limit: Number(limit),
      width: Number(width),
      height: Number(height),
      theme,
    };

    if (String(format).toLowerCase() === "png") {
      const { pngBuffer } = await chartManager.renderPng(options);
      res.type("png").send(pngBuffer);
      return;
    }

    const { svg } = await chartManager.renderSvg(options);
    res.type("svg+xml").send(svg);
  } catch (err) {
    next(err);
  }
}

async function data(req, res, next) {
  try {
    const { symbol = "BTCUSDT", interval = "5m", limit = 120 } = req.query;
    const result = await chartManager.renderSvg({
      symbol,
      interval,
      limit: Number(limit),
    });

    res.json({
      ok: true,
      meta: result.meta,
      candleCount: result.candles.length,
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  render,
  data,
};

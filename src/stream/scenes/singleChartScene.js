//src/stream/scenes/singleChartScene.js

const chartManager = require("../../chart/engine/chartManager");

async function render(options = {}) {
  const {
    symbol = "BTCUSDT",
    interval = "5m",
    limit = 120,
    width = 1920,
    height = 1080,
    theme = "dark",
  } = options;

  return chartManager.renderPng({
    symbol,
    interval,
    limit,
    width,
    height,
    theme,
  });
}

module.exports = {
  name: "single",
  render,
};

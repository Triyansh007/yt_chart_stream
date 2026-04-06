//src/stream/scenes/sceneFactory.js

const { compileLayout } = require("../../services/layoutCompiler");

function buildSingleChartLayout(input = {}) {
  return compileLayout({
    ...input,
    cols: 1,
    rows: 1,
    tiles: [
      {
        market: input.market || "crypto",
        symbol: input.symbol || "BTCUSDT",
        interval: input.interval || "5m",
        theme: input.theme || "dark",
        title:
          input.title ||
          `${String(input.market || "crypto").toUpperCase()} · ${String(input.symbol || "BTCUSDT").toUpperCase()}`,
      },
    ],
  });
}

function buildMultiChartLayout(input = {}) {
  return compileLayout(input);
}

function createScene(scene = "singleChart", input = {}) {
  switch (scene) {
    case "singleChart":
      return buildSingleChartLayout(input);
    case "multiChart":
      return buildMultiChartLayout(input);
    case "watchlist":
      return buildMultiChartLayout({
        ...input,
        cols: input.cols || 2,
        rows: input.rows || 2,
      });
    case "marketOverview":
      return buildMultiChartLayout({
        ...input,
        cols: input.cols || 3,
        rows: input.rows || 2,
      });
    default:
      return buildSingleChartLayout(input);
  }
}

module.exports = {
  createScene,
};

//src/stream/scenes/multiChartScene.js

const sharp = require("sharp");
const chartManager = require("../../chart/engine/chartManager");

async function render(options = {}) {
  const {
    symbols = ["BTCUSDT", "ETHUSDT", "BNBUSDT", "SOLUSDT"],
    interval = "5m",
    limit = 80,
    width = 1920,
    height = 1080,
    theme = "dark",
    gridCols = 2,
    gridRows = 2,
  } = options;

  const cellWidth = Math.floor(width / gridCols);
  const cellHeight = Math.floor(height / gridRows);

  const canvas = sharp({
    create: {
      width,
      height,
      channels: 4,
      background: "#0b1220",
    },
  });

  const composites = [];

  for (let i = 0; i < Math.min(symbols.length, gridCols * gridRows); i++) {
    const symbol = symbols[i];
    const x = (i % gridCols) * cellWidth;
    const y = Math.floor(i / gridCols) * cellHeight;

    const { pngBuffer } = await chartManager.renderPng({
      symbol,
      interval,
      limit,
      width: cellWidth,
      height: cellHeight,
      theme,
    });

    composites.push({
      input: pngBuffer,
      left: x,
      top: y,
    });
  }

  const pngBuffer = await canvas.composite(composites).png().toBuffer();

  return {
    pngBuffer,
    meta: {
      scene: "multi",
      symbols,
      interval,
      width,
      height,
      gridCols,
      gridRows,
    },
  };
}

module.exports = {
  name: "multi",
  render,
};

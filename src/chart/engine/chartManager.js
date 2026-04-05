//src/chart/engine/chartManager.js

const sharp = require("sharp");
const { renderChart } = require("./chartEngine");

class ChartManager {
  async renderSvg(options = {}) {
    return renderChart(options);
  }

  async renderPng(options = {}) {
    const { svg, meta, candles } = renderChart(options);
    const pngBuffer = await sharp(Buffer.from(svg)).png().toBuffer();

    return {
      svg,
      pngBuffer,
      meta,
      candles,
    };
  }
}

module.exports = new ChartManager();

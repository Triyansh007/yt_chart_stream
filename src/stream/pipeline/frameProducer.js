//src/stream/pipeline/frameProducer.js
const sharp = require('sharp');
const chartManager = require('../../chart/engine/chartManager');

async function produceFrame({
  symbol = 'BTCUSDT',
  interval = '5m',
  limit = 120,
  width = 1920,
  height = 1080,
  theme = 'dark'
} = {}) {
  const { svg, meta, candles } = await chartManager.renderSvg({
    symbol,
    interval,
    limit,
    width,
    height,
    theme
  });

  const pngBuffer = await sharp(Buffer.from(svg)).png().toBuffer();

  return {
    svg,
    pngBuffer,
    meta,
    candles
  };
}

module.exports = {
  produceFrame
};
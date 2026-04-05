//src/chart/renderers/candlestickRenderer.js

const { priceToY, indexToX } = require("../engine/viewportManager");

function renderCandles({ candles, layout, viewport, theme }) {
  if (!candles.length) return "";

  const gap = layout.plot.width / Math.max(candles.length, 1);
  const bodyWidth = Math.max(2, Math.min(18, gap * theme.candleWidthFactor));

  let out = "";

  for (let i = 0; i < candles.length; i++) {
    const c = candles[i];
    const x = indexToX(i, candles.length, layout.plot);
    const openY = priceToY(Number(c.open), viewport, layout.plot);
    const closeY = priceToY(Number(c.close), viewport, layout.plot);
    const highY = priceToY(Number(c.high), viewport, layout.plot);
    const lowY = priceToY(Number(c.low), viewport, layout.plot);

    const bullish = Number(c.close) >= Number(c.open);
    const color = bullish ? theme.bullish : theme.bearish;

    const bodyTop = Math.min(openY, closeY);
    const bodyHeight = Math.max(1, Math.abs(closeY - openY));
    const bodyX = x - bodyWidth / 2;

    out += `
      <line
        x1="${x.toFixed(2)}"
        y1="${highY.toFixed(2)}"
        x2="${x.toFixed(2)}"
        y2="${lowY.toFixed(2)}"
        stroke="${color}"
        stroke-width="${theme.wickWidth}"
      />
      <rect
        x="${bodyX.toFixed(2)}"
        y="${bodyTop.toFixed(2)}"
        width="${bodyWidth.toFixed(2)}"
        height="${Math.max(1, bodyHeight).toFixed(2)}"
        fill="${color}"
        rx="1.5"
      />
    `;
  }

  return out;
}

module.exports = { renderCandles };

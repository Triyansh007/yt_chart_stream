//src/chart/renderers/volumeRenderer.js

const { volumeToY, indexToX } = require("../engine/viewportManager");

function renderVolume({ candles, layout, viewport, theme }) {
  if (!candles.length) return "";

  const gap = layout.volume.width / Math.max(candles.length, 1);
  const bodyWidth = Math.max(2, Math.min(18, gap * theme.candleWidthFactor));

  let out = "";

  for (let i = 0; i < candles.length; i++) {
    const c = candles[i];
    const x = indexToX(i, candles.length, layout.volume);
    const y = volumeToY(Number(c.volume || 0), viewport, layout.volume);
    const bullish = Number(c.close) >= Number(c.open);
    const color = bullish ? theme.volumeBull : theme.volumeBear;
    const barHeight = layout.volume.y + layout.volume.height - y;

    out += `
      <rect
        x="${(x - bodyWidth / 2).toFixed(2)}"
        y="${y.toFixed(2)}"
        width="${bodyWidth.toFixed(2)}"
        height="${Math.max(1, barHeight).toFixed(2)}"
        fill="${color}"
        rx="1"
      />
    `;
  }

  return out;
}

module.exports = { renderVolume };

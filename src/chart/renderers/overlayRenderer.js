//src/chart/renderers/overlayRenderer.js

const { priceToY } = require("../engine/viewportManager");
const { supportResistance } = require("../overlays/supportResistance");

function renderOverlays({ candles, layout, viewport, theme }) {
  if (!candles.length) return "";

  const sr = supportResistance(candles);
  let out = "";

  if (sr.support != null) {
    const y = priceToY(sr.support, viewport, layout.plot);
    out += `
      <line x1="${layout.plot.x}" y1="${y}" x2="${layout.plot.x + layout.plot.width}" y2="${y}"
        stroke="${theme.support}" stroke-opacity="0.35" stroke-dasharray="5 5" />
    `;
  }

  if (sr.resistance != null) {
    const y = priceToY(sr.resistance, viewport, layout.plot);
    out += `
      <line x1="${layout.plot.x}" y1="${y}" x2="${layout.plot.x + layout.plot.width}" y2="${y}"
        stroke="${theme.resistance}" stroke-opacity="0.35" stroke-dasharray="5 5" />
    `;
  }

  return out;
}

module.exports = { renderOverlays };

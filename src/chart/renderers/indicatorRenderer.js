//src/chart/renderers/indicatorRenderer.js

const { priceToY, indexToX } = require("../engine/viewportManager");

function buildPath(series, candles, layout, viewport, lineArea) {
  let d = "";
  for (let i = 0; i < series.length; i++) {
    const v = series[i];
    if (v == null) continue;

    const x = indexToX(i, candles.length, layout.plot);
    const y = priceToY(Number(v), viewport, lineArea);

    d +=
      d === ""
        ? `M ${x.toFixed(2)} ${y.toFixed(2)}`
        : ` L ${x.toFixed(2)} ${y.toFixed(2)}`;
  }
  return d;
}

function renderIndicators({
  candles,
  layout,
  viewport,
  theme,
  indicators = {},
}) {
  if (!candles.length) return "";

  const smaPath = indicators.sma20
    ? buildPath(indicators.sma20, candles, layout, viewport, layout.plot)
    : "";
  const emaPath = indicators.ema50
    ? buildPath(indicators.ema50, candles, layout, viewport, layout.plot)
    : "";
  const vwapPath = indicators.vwap
    ? buildPath(indicators.vwap, candles, layout, viewport, layout.plot)
    : "";

  let out = "";

  if (smaPath) {
    out += `<path d="${smaPath}" fill="none" stroke="${theme.sma}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" />`;
  }
  if (emaPath) {
    out += `<path d="${emaPath}" fill="none" stroke="${theme.ema}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" />`;
  }
  if (vwapPath) {
    out += `<path d="${vwapPath}" fill="none" stroke="${theme.accent}" stroke-width="1.6" stroke-dasharray="6 4" stroke-linejoin="round" stroke-linecap="round" />`;
  }

  return out;
}

module.exports = { renderIndicators };

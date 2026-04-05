//src/chart/engine/chartEngine.js

const { getCandles } = require("../../data/storage/candleRepository");
const { createLayout } = require("./layoutManager");
const { createViewport } = require("./viewportManager");
const { renderCandles } = require("../renderers/candlestickRenderer");
const { renderVolume } = require("../renderers/volumeRenderer");
const { renderIndicators } = require("../renderers/indicatorRenderer");
const { renderOverlays } = require("../renderers/overlayRenderer");
const { renderAnnotations } = require("../renderers/annotationRenderer");
const { sma } = require("../indicators/sma");
const { ema } = require("../indicators/ema");
const { vwap } = require("../indicators/vwap");
const darkTheme = require("../themes/darkTheme");
const lightTheme = require("../themes/lightTheme");

function escapeXml(str) {
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

function pickTheme(name = "dark") {
  return String(name).toLowerCase() === "light" ? lightTheme : darkTheme;
}

function renderGrid(layout, viewport, theme) {
  const gridLines = 6;
  let out = "";

  for (let i = 0; i <= gridLines; i++) {
    const y = layout.plot.y + (layout.plot.height / gridLines) * i;
    out += `<line x1="${layout.plot.x}" y1="${y}" x2="${layout.plot.x + layout.plot.width}" y2="${y}" stroke="${theme.grid}" stroke-width="1" />`;
  }

  for (let i = 0; i <= 8; i++) {
    const x = layout.plot.x + (layout.plot.width / 8) * i;
    out += `<line x1="${x}" y1="${layout.plot.y}" x2="${x}" y2="${layout.plot.y + layout.plot.height}" stroke="${theme.grid}" stroke-width="1" />`;
  }

  // price labels right side
  for (let i = 0; i <= gridLines; i++) {
    const price =
      viewport.maxPrice -
      ((viewport.maxPrice - viewport.minPrice) / gridLines) * i;
    const y = layout.plot.y + (layout.plot.height / gridLines) * i;
    out += `
      <text x="${layout.plot.x + layout.plot.width + 8}" y="${y + 4}" fill="${theme.mutedText}" font-size="11" font-family="${theme.fontFamily}">
        ${price.toFixed(2)}
      </text>
    `;
  }

  return out;
}

function emptyStateSvg({ width, height, symbol, interval, theme }) {
  return `
  <svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
    <rect width="100%" height="100%" fill="${theme.background}" />
    <text x="${Math.round(width / 2)}" y="${Math.round(height / 2) - 10}" text-anchor="middle" fill="${theme.text}" font-size="28" font-family="${theme.fontFamily}">No candle data yet</text>
    <text x="${Math.round(width / 2)}" y="${Math.round(height / 2) + 18}" text-anchor="middle" fill="${theme.mutedText}" font-size="14" font-family="${theme.fontFamily}">${escapeXml(symbol)} • ${escapeXml(interval)}</text>
  </svg>`;
}

function renderChart({
  symbol = "BTCUSDT",
  interval = "5m",
  limit = 120,
  width = 1920,
  height = 1080,
  theme = "dark",
} = {}) {
  const uiTheme = pickTheme(theme);
  const candles = getCandles({ symbol, interval, limit });

  if (!candles.length) {
    return {
      candles,
      svg: emptyStateSvg({ width, height, symbol, interval, theme: uiTheme }),
      meta: {
        symbol,
        interval,
        theme: uiTheme.name,
        candleCount: 0,
      },
    };
  }

  const layout = createLayout(width, height, uiTheme);
  const viewport = createViewport(candles);

  const closes = candles.map((c) => Number(c.close));
  const indicators = {
    sma20: sma(closes, 20),
    ema50: ema(closes, 50),
    vwap: vwap(candles),
  };

  const backgroundRect = `<rect width="100%" height="100%" fill="${uiTheme.background}" />`;
  const headerPanel = `<rect x="0" y="0" width="${width}" height="${layout.headerHeight}" fill="${uiTheme.panel}" />`;
  const footerPanel = `<rect x="0" y="${height - layout.footerHeight}" width="${width}" height="${layout.footerHeight}" fill="${uiTheme.panelAlt}" />`;
  const plotPanel = `<rect x="${layout.plot.x}" y="${layout.plot.y}" width="${layout.plot.width}" height="${layout.plot.height}" fill="transparent" />`;
  const volumePanel = `<rect x="${layout.volume.x}" y="${layout.volume.y}" width="${layout.volume.width}" height="${layout.volume.height}" fill="transparent" />`;

  const grid = renderGrid(layout, viewport, uiTheme);
  const candlesLayer = renderCandles({
    candles,
    layout,
    viewport,
    theme: uiTheme,
  });
  const volumeLayer = renderVolume({
    candles,
    layout,
    viewport,
    theme: uiTheme,
  });
  const indicatorLayer = renderIndicators({
    candles,
    layout,
    viewport,
    theme: uiTheme,
    indicators,
  });
  const overlayLayer = renderOverlays({
    candles,
    layout,
    viewport,
    theme: uiTheme,
  });
  const annotationLayer = renderAnnotations({
    symbol,
    interval,
    lastCandle: candles[candles.length - 1],
    layout,
    theme: uiTheme,
  });

  const svg = `
  <svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
    ${backgroundRect}
    ${headerPanel}
    ${footerPanel}
    ${plotPanel}
    ${volumePanel}
    ${grid}
    ${candlesLayer}
    ${indicatorLayer}
    ${overlayLayer}
    ${volumeLayer}
    ${annotationLayer}
    <text x="${layout.padding}" y="${height - 8}" fill="${uiTheme.mutedText}" font-size="11" font-family="${uiTheme.fontFamily}">
      yt-chart-system • ${escapeXml(symbol)} • ${escapeXml(interval)} • candles=${candles.length}
    </text>
  </svg>`;

  return {
    candles,
    svg,
    meta: {
      symbol,
      interval,
      theme: uiTheme.name,
      candleCount: candles.length,
      lastClose: candles[candles.length - 1].close,
    },
  };
}

module.exports = {
  renderChart,
};

//src/stream/scenes/watchlistScene.js
const sharp = require("sharp");
const { getCandles } = require("../../data/storage/candleRepository");

function pctChange(open, close) {
  const o = Number(open);
  const c = Number(close);
  if (!o) return 0;
  return ((c - o) / o) * 100;
}

async function render(options = {}) {
  const {
    symbols = ["BTCUSDT", "ETHUSDT", "BNBUSDT", "SOLUSDT", "XRPUSDT"],
    interval = "5m",
    width = 1920,
    height = 1080,
    theme = "dark",
  } = options;

  const rows = [];
  for (const symbol of symbols) {
    const candles = getCandles({ symbol, interval, limit: 2 });
    const last = candles[candles.length - 1];
    const prev = candles[candles.length - 2] || last;

    if (!last) continue;

    const change = pctChange(prev.open, last.close);
    rows.push({
      symbol,
      lastClose: Number(last.close).toFixed(2),
      change: change.toFixed(2),
      volume: Number(last.volume || 0).toFixed(2),
      color: Number(last.close) >= Number(last.open) ? "#22c55e" : "#ef4444",
    });
  }

  let svg = `
  <svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
    <rect width="100%" height="100%" fill="#0b1220"/>
    <text x="48" y="70" fill="#e5e7eb" font-size="34" font-family="Inter, Arial" font-weight="700">Watchlist</text>
    <text x="48" y="108" fill="#9ca3af" font-size="14" font-family="Inter, Arial">${interval}</text>
  `;

  const rowH = 84;
  const startY = 150;

  rows.forEach((r, idx) => {
    const y = startY + idx * rowH;
    svg += `
      <rect x="40" y="${y - 42}" width="${width - 80}" height="64" rx="16" fill="#111827" />
      <text x="64" y="${y}" fill="#e5e7eb" font-size="22" font-family="Inter, Arial" font-weight="700">${r.symbol}</text>
      <text x="420" y="${y}" fill="${r.color}" font-size="22" font-family="Inter, Arial" font-weight="700">${r.change}%</text>
      <text x="760" y="${y}" fill="#e5e7eb" font-size="22" font-family="Inter, Arial">${r.lastClose}</text>
      <text x="${width - 240}" y="${y}" fill="#9ca3af" font-size="16" font-family="Inter, Arial">Vol: ${r.volume}</text>
    `;
  });

  svg += `</svg>`;

  const pngBuffer = await sharp(Buffer.from(svg)).png().toBuffer();

  return {
    pngBuffer,
    meta: {
      scene: "watchlist",
      interval,
      symbols: rows.map((r) => r.symbol),
    },
  };
}

module.exports = {
  name: "watchlist",
  render,
};

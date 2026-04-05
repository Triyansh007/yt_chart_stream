//src/stream/scenes/marketOverviewScene.js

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
    symbols = ["BTCUSDT", "ETHUSDT", "BNBUSDT", "SOLUSDT"],
    interval = "5m",
    width = 1920,
    height = 1080,
  } = options;

  const cards = [];

  for (const symbol of symbols) {
    const candles = getCandles({ symbol, interval, limit: 2 });
    const last = candles[candles.length - 1];
    const prev = candles[candles.length - 2] || last;

    if (!last) continue;

    const change = pctChange(prev.open, last.close);
    const bullish = Number(last.close) >= Number(last.open);

    cards.push({
      symbol,
      price: Number(last.close).toFixed(2),
      change: `${change >= 0 ? "+" : ""}${change.toFixed(2)}%`,
      color: bullish ? "#22c55e" : "#ef4444",
    });
  }

  let svg = `
  <svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
    <rect width="100%" height="100%" fill="#0f172a"/>
    <text x="48" y="68" fill="#e5e7eb" font-size="36" font-family="Inter, Arial" font-weight="700">Market Overview</text>
    <text x="48" y="104" fill="#94a3b8" font-size="14" font-family="Inter, Arial">${interval}</text>
  `;

  const cols = 2;
  const cardW = Math.floor((width - 120) / cols);
  const cardH = 180;
  const startX = 40;
  const startY = 150;

  cards.forEach((c, i) => {
    const col = i % cols;
    const row = Math.floor(i / cols);
    const x = startX + col * (cardW + 20);
    const y = startY + row * (cardH + 20);

    svg += `
      <rect x="${x}" y="${y}" width="${cardW}" height="${cardH}" rx="22" fill="#111827" />
      <text x="${x + 28}" y="${y + 56}" fill="#e5e7eb" font-size="28" font-family="Inter, Arial" font-weight="700">${c.symbol}</text>
      <text x="${x + 28}" y="${y + 104}" fill="#e5e7eb" font-size="24" font-family="Inter, Arial">${c.price}</text>
      <text x="${x + 28}" y="${y + 146}" fill="${c.color}" font-size="24" font-family="Inter, Arial" font-weight="700">${c.change}</text>
    `;
  });

  svg += `</svg>`;

  const pngBuffer = await sharp(Buffer.from(svg)).png().toBuffer();

  return {
    pngBuffer,
    meta: {
      scene: "overview",
      interval,
      symbols: cards.map((c) => c.symbol),
    },
  };
}

module.exports = {
  name: "overview",
  render,
};

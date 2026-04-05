//src/chart/overlays/trendLines.js
function trendLines(candles) {
  if (!Array.isArray(candles) || candles.length < 2) return [];

  const first = candles[0];
  const last = candles[candles.length - 1];

  return [
    {
      name: "trend",
      startIndex: 0,
      startValue: Number(first.close),
      endIndex: candles.length - 1,
      endValue: Number(last.close),
    },
  ];
}

module.exports = { trendLines };

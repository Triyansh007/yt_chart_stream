//src/chart/indicators/atr.js

function atr(candles, period = 14) {
  const out = new Array(candles.length).fill(null);
  if (!Array.isArray(candles) || candles.length <= period) return out;

  const tr = candles.map((c, i) => {
    if (i === 0) return Number(c.high) - Number(c.low);
    const prevClose = Number(candles[i - 1].close);
    const high = Number(c.high);
    const low = Number(c.low);
    return Math.max(
      high - low,
      Math.abs(high - prevClose),
      Math.abs(low - prevClose),
    );
  });

  let sum = 0;
  for (let i = 1; i <= period; i++) sum += tr[i];
  out[period] = sum / period;

  for (let i = period + 1; i < tr.length; i++) {
    out[i] = (out[i - 1] * (period - 1) + tr[i]) / period;
  }

  return out;
}

module.exports = { atr };

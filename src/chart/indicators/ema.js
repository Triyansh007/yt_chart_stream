//src/chart/indicators/ema.js

function ema(values, period = 20) {
  const out = new Array(values.length).fill(null);
  if (!Array.isArray(values) || values.length === 0) return out;

  const k = 2 / (period + 1);
  let prev = Number(values[0]);
  out[0] = prev;

  for (let i = 1; i < values.length; i++) {
    const price = Number(values[i]);
    prev = price * k + prev * (1 - k);
    out[i] = prev;
  }

  return out;
}

module.exports = { ema };

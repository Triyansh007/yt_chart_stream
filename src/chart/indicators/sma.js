//src/chart/indicators/sma.js

function sma(values, period = 20) {
  const out = new Array(values.length).fill(null);
  if (!Array.isArray(values) || values.length < period) return out;

  let sum = 0;

  for (let i = 0; i < values.length; i++) {
    const v = Number(values[i]);
    sum += v;

    if (i >= period) {
      sum -= Number(values[i - period]);
    }

    if (i >= period - 1) {
      out[i] = sum / period;
    }
  }

  return out;
}

module.exports = { sma };

//src/chart/indicators/vwap.js

function vwap(candles) {
  const out = new Array(candles.length).fill(null);
  let cumPV = 0;
  let cumV = 0;

  for (let i = 0; i < candles.length; i++) {
    const c = candles[i];
    const typical = (Number(c.high) + Number(c.low) + Number(c.close)) / 3;
    const volume = Number(c.volume || 0);
    cumPV += typical * volume;
    cumV += volume;
    out[i] = cumV === 0 ? null : cumPV / cumV;
  }

  return out;
}

module.exports = { vwap };

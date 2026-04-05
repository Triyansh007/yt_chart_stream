//src/chart/indicators/macd.js

const { ema } = require("./ema");

function macd(values, fast = 12, slow = 26, signal = 9) {
  const fastEma = ema(values, fast);
  const slowEma = ema(values, slow);

  const macdLine = values.map((_, i) => {
    if (fastEma[i] == null || slowEma[i] == null) return null;
    return fastEma[i] - slowEma[i];
  });

  const signalLine = ema(
    macdLine.map((v) => (v == null ? 0 : v)),
    signal,
  );
  const histogram = macdLine.map((v, i) => {
    if (v == null || signalLine[i] == null) return null;
    return v - signalLine[i];
  });

  return { macdLine, signalLine, histogram };
}

module.exports = { macd };

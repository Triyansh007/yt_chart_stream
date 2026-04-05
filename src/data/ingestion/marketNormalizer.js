//src/data/ingestion/marketNormalizer.js
function toNumber(value, fallback = 0) {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

function normalizeCandle(input) {
  return {
    symbol: String(input.symbol).toUpperCase(),
    interval: String(input.interval),
    openTime: toNumber(input.openTime),
    closeTime: toNumber(input.closeTime),
    open: toNumber(input.open),
    high: toNumber(input.high),
    low: toNumber(input.low),
    close: toNumber(input.close),
    volume: toNumber(input.volume),
    quoteVolume: toNumber(input.quoteVolume),
    trades: Math.trunc(toNumber(input.trades)),
    takerBuyBaseVolume: toNumber(input.takerBuyBaseVolume),
    takerBuyQuoteVolume: toNumber(input.takerBuyQuoteVolume),
    isFinal: input.isFinal ? 1 : 0,
    eventTime: toNumber(input.eventTime),
    source: input.source || "rest",
  };
}

module.exports = {
  normalizeCandle,
};

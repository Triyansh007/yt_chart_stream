//src/markets/crypto/crypto.mapper.js
function toNumber(value, fallback = 0) {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

function mapRestKlineRow(symbol, interval, row) {
  return {
    symbol: String(symbol).toUpperCase(),
    interval,
    openTime: toNumber(row[0]),
    open: toNumber(row[1]),
    high: toNumber(row[2]),
    low: toNumber(row[3]),
    close: toNumber(row[4]),
    volume: toNumber(row[5]),
    closeTime: toNumber(row[6]),
    quoteVolume: toNumber(row[7]),
    trades: Math.trunc(toNumber(row[8])),
    takerBuyBaseVolume: toNumber(row[9]),
    takerBuyQuoteVolume: toNumber(row[10]),
    isFinal: 1,
    eventTime: toNumber(row[6]),
    source: "rest",
  };
}

function mapRestKlines(symbol, interval, rows) {
  if (!Array.isArray(rows)) return [];
  return rows.map((row) => mapRestKlineRow(symbol, interval, row));
}

function mapWsKlineEvent(payload) {
  const k = payload && payload.k;
  if (!k) return null;

  return {
    symbol: String(payload.s || k.s).toUpperCase(),
    interval: String(k.i),
    openTime: toNumber(k.t),
    open: toNumber(k.o),
    high: toNumber(k.h),
    low: toNumber(k.l),
    close: toNumber(k.c),
    volume: toNumber(k.v),
    closeTime: toNumber(k.T),
    quoteVolume: toNumber(k.q),
    trades: Math.trunc(toNumber(k.n)),
    takerBuyBaseVolume: toNumber(k.V),
    takerBuyQuoteVolume: toNumber(k.Q),
    isFinal: k.x ? 1 : 0,
    eventTime: toNumber(payload.E),
    source: "ws",
  };
}

module.exports = {
  mapRestKlines,
  mapWsKlineEvent,
};

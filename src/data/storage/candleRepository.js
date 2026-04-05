//src/data/storage/candleRepository.js

const { getDb } = require("./db");

function normalizeCandle(candle) {
  return {
    symbol: String(candle.symbol).toUpperCase(),
    interval: String(candle.interval),
    openTime: Number(candle.openTime),
    closeTime: Number(candle.closeTime),
    open: Number(candle.open),
    high: Number(candle.high),
    low: Number(candle.low),
    close: Number(candle.close),
    volume: Number(candle.volume),
    quoteVolume: Number(candle.quoteVolume || 0),
    trades: Number.isFinite(Number(candle.trades))
      ? Math.trunc(Number(candle.trades))
      : 0,
    takerBuyBaseVolume: Number(candle.takerBuyBaseVolume || 0),
    takerBuyQuoteVolume: Number(candle.takerBuyQuoteVolume || 0),
    isFinal: candle.isFinal ? 1 : 0,
    eventTime: Number(candle.eventTime || 0),
    source: candle.source || "rest",
  };
}

function upsertCandles(candles) {
  if (!Array.isArray(candles) || candles.length === 0) return 0;

  const db = getDb();

  const stmt = db.prepare(`
    INSERT INTO crypto_candles (
      symbol,
      interval,
      openTime,
      closeTime,
      open,
      high,
      low,
      close,
      volume,
      quoteVolume,
      trades,
      takerBuyBaseVolume,
      takerBuyQuoteVolume,
      isFinal,
      eventTime,
      source,
      updatedAt
    ) VALUES (
      @symbol,
      @interval,
      @openTime,
      @closeTime,
      @open,
      @high,
      @low,
      @close,
      @volume,
      @quoteVolume,
      @trades,
      @takerBuyBaseVolume,
      @takerBuyQuoteVolume,
      @isFinal,
      @eventTime,
      @source,
      CURRENT_TIMESTAMP
    )
    ON CONFLICT(symbol, interval, openTime) DO UPDATE SET
      closeTime = excluded.closeTime,
      open = excluded.open,
      high = excluded.high,
      low = excluded.low,
      close = excluded.close,
      volume = excluded.volume,
      quoteVolume = excluded.quoteVolume,
      trades = excluded.trades,
      takerBuyBaseVolume = excluded.takerBuyBaseVolume,
      takerBuyQuoteVolume = excluded.takerBuyQuoteVolume,
      isFinal = excluded.isFinal,
      eventTime = excluded.eventTime,
      source = excluded.source,
      updatedAt = CURRENT_TIMESTAMP
  `);

  const tx = db.transaction((items) => {
    for (const candle of items) {
      stmt.run(normalizeCandle(candle));
    }
  });

  tx(candles);
  return candles.length;
}

function getCandles({ symbol, interval, limit = 200 }) {
  const db = getDb();

  return db
    .prepare(
      `
    SELECT *
    FROM crypto_candles
    WHERE symbol = ? AND interval = ?
    ORDER BY openTime DESC
    LIMIT ?
  `,
    )
    .all(String(symbol).toUpperCase(), String(interval), Number(limit))
    .reverse();
}

function getLatestCandle(symbol, interval) {
  const db = getDb();

  return db
    .prepare(
      `
    SELECT *
    FROM crypto_candles
    WHERE symbol = ? AND interval = ?
    ORDER BY openTime DESC
    LIMIT 1
  `,
    )
    .get(String(symbol).toUpperCase(), String(interval));
}

function countCandles({ symbol, interval }) {
  const db = getDb();

  return db
    .prepare(
      `
    SELECT COUNT(*) AS total
    FROM crypto_candles
    WHERE symbol = ? AND interval = ?
  `,
    )
    .get(String(symbol).toUpperCase(), String(interval));
}

function deleteCandles({ symbol, interval }) {
  const db = getDb();

  return db
    .prepare(
      `
    DELETE FROM crypto_candles
    WHERE symbol = ? AND interval = ?
  `,
    )
    .run(String(symbol).toUpperCase(), String(interval));
}

module.exports = {
  upsertCandles,
  getCandles,
  getLatestCandle,
  countCandles,
  deleteCandles,
};

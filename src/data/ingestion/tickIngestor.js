//src/data/ingestion/tickIngestor.js

const eventBus = require("../../core/eventBus");
const { upsertCandles } = require("../storage/candleRepository");

function ingestTick(candle) {
  if (!candle || !candle.symbol || !candle.interval) {
    return null;
  }

  const normalized = {
    ...candle,
    source: candle.source || "ws",
  };

  upsertCandles([normalized]);

  eventBus.emit("crypto:tick", normalized);

  if (normalized.isFinal) {
    eventBus.emit("crypto:candleClosed", normalized);
  }

  return normalized;
}

module.exports = {
  ingestTick,
};

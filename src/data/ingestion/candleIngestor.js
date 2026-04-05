//src/data/ingestion/candleIngestor.js

const eventBus = require("../../core/eventBus");
const { upsertCandles } = require("../storage/candleRepository");

async function ingestCandles(candles, source = "rest") {
  if (!Array.isArray(candles) || candles.length === 0) {
    return 0;
  }

  const enriched = candles.map((candle) => ({
    ...candle,
    source,
  }));

  upsertCandles(enriched);

  eventBus.emit("crypto:candles", {
    source,
    count: enriched.length,
    candles: enriched,
  });

  return enriched.length;
}

module.exports = {
  ingestCandles,
};

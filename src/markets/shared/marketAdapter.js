//src/markets/shared/marketAdapter.js

const { resolveSymbol, buildMarketSymbolKey } = require("./symbolResolver");

class MarketAdapter {
  constructor({
    id,
    label,
    fetchCandles,
    normalizeCandles,
    symbolAliasMap = {},
    defaultInterval = "5m",
  } = {}) {
    if (!id) throw new Error("MarketAdapter: id is required");
    if (typeof fetchCandles !== "function")
      throw new Error("MarketAdapter: fetchCandles() is required");

    this.id = id;
    this.label = label || id;
    this.fetchCandles = fetchCandles;
    this.normalizeCandles =
      typeof normalizeCandles === "function" ? normalizeCandles : (x) => x;
    this.symbolAliasMap = symbolAliasMap;
    this.defaultInterval = defaultInterval;
  }

  resolveSymbol(symbol) {
    return resolveSymbol({
      market: this.id,
      symbol,
      aliasMap: this.symbolAliasMap,
    });
  }

  getKey({ symbol, interval = this.defaultInterval } = {}) {
    return buildMarketSymbolKey({
      market: this.id,
      symbol: this.resolveSymbol(symbol),
      interval,
    });
  }

  async loadCandles(params = {}) {
    const symbol = this.resolveSymbol(params.symbol);
    const interval = params.interval || this.defaultInterval;

    const raw = await this.fetchCandles({
      ...params,
      market: this.id,
      symbol,
      interval,
    });

    return this.normalizeCandles(raw, { market: this.id, symbol, interval });
  }
}

module.exports = MarketAdapter;

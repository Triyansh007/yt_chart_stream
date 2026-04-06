//src/markets/shared/symbolResolver.js

const DEFAULT_ALIAS = {
  crypto: {},
  forex: {},
  stock: {},
  mcx: {},
};

function normalizeSymbol(symbol = "") {
  return String(symbol).trim().toUpperCase().replace(/\s+/g, "");
}

function resolveSymbol({
  market = "crypto",
  symbol = "",
  aliasMap = DEFAULT_ALIAS,
} = {}) {
  const normalized = normalizeSymbol(symbol);
  const aliases = aliasMap[market] || {};
  return aliases[normalized] || normalized;
}

function buildMarketSymbolKey({
  market = "crypto",
  symbol = "",
  interval = "5m",
} = {}) {
  return `${String(market).toLowerCase()}:${normalizeSymbol(symbol)}:${String(interval).toLowerCase()}`;
}

module.exports = {
  normalizeSymbol,
  resolveSymbol,
  buildMarketSymbolKey,
};

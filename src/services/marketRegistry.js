//src/services/marketRegistry.js

const markets = [
  {
    id: "crypto",
    label: "Crypto",
    status: "live",
  },
  {
    id: "forex",
    label: "Forex",
    status: "scaffold",
  },
  {
    id: "stock",
    label: "Stock",
    status: "scaffold",
  },
  {
    id: "mcx",
    label: "MCX",
    status: "scaffold",
  },
];

function listMarkets() {
  return markets;
}

function isSupportedMarket(market) {
  return markets.some((m) => m.id === String(market).toLowerCase());
}

module.exports = {
  listMarkets,
  isSupportedMarket,
};

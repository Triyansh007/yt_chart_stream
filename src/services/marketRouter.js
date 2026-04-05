//src/services/marketRouter.js

const cryptoService = require("../markets/crypto/crypto.service");

const marketServices = {
  crypto: cryptoService,
};

function getMarketService(market = "crypto") {
  const key = String(market).toLowerCase();
  const service = marketServices[key];

  if (!service) {
    throw new Error(`Unsupported market: ${market}`);
  }

  return service;
}

module.exports = {
  getMarketService,
};

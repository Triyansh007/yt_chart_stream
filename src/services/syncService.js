//src/services/syncService.js

const { getMarketService } = require("./marketRouter");

async function bootstrapMarket(market = "crypto", options = {}) {
  const service = getMarketService(market);
  return service.bootstrapHistory(options);
}

async function startMarket(market = "crypto", options = {}) {
  const service = getMarketService(market);
  return service.startCryptoModule(options);
}

async function stopMarket(market = "crypto") {
  const service = getMarketService(market);
  return service.stopCryptoModule();
}

module.exports = {
  bootstrapMarket,
  startMarket,
  stopMarket,
};

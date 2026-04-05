//src/services/symbolManager.js

const cryptoService = require("../markets/crypto/crypto.service");

async function getActiveSymbols(market = "crypto") {
  if (market !== "crypto") {
    throw new Error(`Unsupported market: ${market}`);
  }
  return cryptoService.getActiveSymbols();
}

async function getAllSymbols(market = "crypto") {
  if (market !== "crypto") {
    throw new Error(`Unsupported market: ${market}`);
  }
  return cryptoService.getAllSymbols();
}

async function enableSymbol(market = "crypto", symbol) {
  if (market !== "crypto") {
    throw new Error(`Unsupported market: ${market}`);
  }
  return cryptoService.enableSymbol(symbol);
}

async function disableSymbol(market = "crypto", symbol) {
  if (market !== "crypto") {
    throw new Error(`Unsupported market: ${market}`);
  }
  return cryptoService.disableSymbol(symbol);
}

module.exports = {
  getActiveSymbols,
  getAllSymbols,
  enableSymbol,
  disableSymbol,
};

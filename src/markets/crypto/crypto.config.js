//src/markets/crypto/crypto.config.js
module.exports = {
  restBaseUrl: process.env.BINANCE_BASE_URL || "https://api.binance.com",
  wsBaseUrl:
    process.env.BINANCE_WS_URL || "wss://stream.binance.com:9443/stream",
  defaultInterval: process.env.CRYPTO_INTERVAL || "5m",
  bootstrapLimit: Number(process.env.CRYPTO_BOOTSTRAP_LIMIT || 500),
  healLimit: Number(process.env.CRYPTO_HEAL_LIMIT || 100),
  reconnectMaxDelayMs: Number(
    process.env.CRYPTO_RECONNECT_MAX_DELAY_MS || 30000,
  ),
  reconnectBaseDelayMs: Number(
    process.env.CRYPTO_RECONNECT_BASE_DELAY_MS || 1000,
  ),
  defaultSymbols: [
    "BTCUSDT",
    "ETHUSDT",
    "BNBUSDT",
    "SOLUSDT",
    "XRPUSDT",
    "ADAUSDT",
    "DOGEUSDT",
    "AVAXUSDT",
    "LINKUSDT",
    "TRXUSDT",
  ],
};

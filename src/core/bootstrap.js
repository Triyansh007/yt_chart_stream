//src/core/bootstrap.js
const logger = require("../utils/logger");
const { initDb } = require("../data/storage/db");
const cryptoService = require("../markets/crypto/crypto.service");
const { startAutoRecovery } = require("../stream/health/autoRecovery");

async function bootstrap() {
  initDb();

  await cryptoService.startCryptoModule({
    interval: process.env.CRYPTO_INTERVAL || "5m",
  });

  startAutoRecovery(Number(process.env.AUTO_RECOVERY_MS || 15000));

  logger.info("bootstrap completed");
}

module.exports = {
  bootstrap,
};

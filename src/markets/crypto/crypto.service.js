//src/markets/crypto/crypto.service.js
const cron = require("node-cron");
const logger = require("../../utils/logger");
const config = require("./crypto.config");
const defaultSymbols = require("./crypto.symbols");
const { fetchUiKlines } = require("./crypto.fetcher");
const { mapRestKlines } = require("./crypto.mapper");
const {
  seedSymbols,
  getSymbols,
  setSymbolEnabled,
  getCandles,
  getState,
} = require("./crypto.repository");
const { ingestCandles } = require("../../data/ingestion/candleIngestor");
const {
  startCryptoStream,
  stopCryptoStream,
  getActiveStatus,
} = require("./crypto.stream");

let initialized = false;
let healJob = null;

function ensureSeeded() {
  seedSymbols(defaultSymbols);
}

async function bootstrapHistory({
  symbols = [],
  interval = config.defaultInterval,
  limit = config.bootstrapLimit,
} = {}) {
  ensureSeeded();

  const targets = symbols.length
    ? symbols.map((s) => String(s).toUpperCase())
    : getSymbols({ enabledOnly: true }).map((row) => row.symbol);

  const results = [];

  for (const symbol of targets) {
    const rows = await fetchUiKlines({ symbol, interval, limit });
    const mapped = mapRestKlines(symbol, interval, rows);
    await ingestCandles(mapped, "rest");
    results.push({ symbol, count: mapped.length });
  }

  return results;
}

async function refreshBootstrap({ interval = config.defaultInterval } = {}) {
  return bootstrapHistory({ interval, limit: config.healLimit });
}

function startHealJob() {
  if (healJob) return healJob;

  healJob = cron.schedule("*/30 * * * *", async () => {
    try {
      await refreshBootstrap();
      logger.info("crypto heal sync completed");
    } catch (err) {
      logger.error({ err }, "crypto heal sync failed");
    }
  });

  return healJob;
}

async function startCryptoModule({
  symbols = [],
  interval = config.defaultInterval,
} = {}) {
  if (initialized) {
    return getStatus();
  }

  ensureSeeded();
  await bootstrapHistory({ symbols, interval });
  startCryptoStream({ symbols, interval });
  startHealJob();

  initialized = true;
  logger.info({ interval }, "crypto module started");

  return getStatus();
}

function stopCryptoModule() {
  initialized = false;

  if (healJob) {
    healJob.stop();
    healJob = null;
  }

  stopCryptoStream();
  return getStatus();
}

function getStatus() {
  return {
    initialized,
    stream: getActiveStatus(),
    dbState: getState("cryptoStream"),
  };
}

function getAllSymbols() {
  ensureSeeded();
  return getSymbols({ enabledOnly: false });
}

function getActiveSymbols() {
  ensureSeeded();
  return getSymbols({ enabledOnly: true });
}

function enableSymbol(symbol) {
  setSymbolEnabled(symbol, 1);
  return getAllSymbols();
}

function disableSymbol(symbol) {
  setSymbolEnabled(symbol, 0);
  return getAllSymbols();
}

function getStoredCandles(symbol, interval, limit = 200) {
  return getCandles({ symbol, interval, limit });
}

module.exports = {
  startCryptoModule,
  stopCryptoModule,
  bootstrapHistory,
  refreshBootstrap,
  getStatus,
  getAllSymbols,
  getActiveSymbols,
  enableSymbol,
  disableSymbol,
  getStoredCandles,
};

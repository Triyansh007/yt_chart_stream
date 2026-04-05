//src/markets/crypto/crypto.stream.js
const WebSocket = require("ws");
const logger = require("../../utils/logger");
const config = require("./crypto.config");
const { getSymbols, setState } = require("./crypto.repository");
const { ingestTick } = require("../../data/ingestion/tickIngestor");
const { mapWsKlineEvent } = require("./crypto.mapper");

let ws = null;
let running = false;
let reconnectAttempt = 0;
let activeInterval = config.defaultInterval;
let activeSymbols = [];

function buildStreamUrl(symbols, interval) {
  const streams = symbols
    .map((symbol) => `${String(symbol).toLowerCase()}@kline_${interval}`)
    .join("/");

  return `${config.wsBaseUrl}?streams=${streams}`;
}

function getActiveStatus() {
  return {
    running,
    interval: activeInterval,
    symbols: activeSymbols,
    connected: Boolean(ws && ws.readyState === WebSocket.OPEN),
    reconnectAttempt,
  };
}

function persistStatus() {
  setState("cryptoStream", {
    ...getActiveStatus(),
    updatedAt: new Date().toISOString(),
  });
}

function scheduleReconnect() {
  if (!running) return;

  const delay = Math.min(
    config.reconnectMaxDelayMs,
    config.reconnectBaseDelayMs * 2 ** reconnectAttempt,
  );

  reconnectAttempt += 1;

  logger.warn({ delay, reconnectAttempt }, "crypto stream reconnect scheduled");

  setTimeout(() => {
    if (running) {
      connect();
    }
  }, delay);
}

function connect() {
  const symbols = activeSymbols.length
    ? activeSymbols
    : getSymbols({ enabledOnly: true }).map((s) => s.symbol);

  if (!symbols.length) {
    logger.warn("No enabled crypto symbols found for websocket stream");
    persistStatus();
    return;
  }

  const url = buildStreamUrl(symbols, activeInterval);

  try {
    ws = new WebSocket(url);

    ws.on("open", () => {
      reconnectAttempt = 0;
      logger.info(
        { url, symbols, interval: activeInterval },
        "crypto websocket connected",
      );
      persistStatus();
    });

    ws.on("message", (raw) => {
      try {
        const text = raw.toString();
        const payload = JSON.parse(text);
        const data = payload.data || payload;

        if (!data || data.e !== "kline") return;

        const candle = mapWsKlineEvent(data);
        if (!candle) return;

        ingestTick(candle);
      } catch (err) {
        logger.error({ err }, "crypto websocket message parse failed");
      }
    });

    ws.on("error", (err) => {
      logger.error({ err }, "crypto websocket error");
    });

    ws.on("close", (code, reason) => {
      logger.warn(
        { code, reason: reason?.toString?.() },
        "crypto websocket closed",
      );
      ws = null;
      persistStatus();
      scheduleReconnect();
    });
  } catch (err) {
    logger.error({ err }, "crypto websocket connection failed");
    ws = null;
    persistStatus();
    scheduleReconnect();
  }
}

function startCryptoStream({ symbols, interval } = {}) {
  activeInterval = interval || config.defaultInterval;
  activeSymbols =
    Array.isArray(symbols) && symbols.length
      ? symbols.map((s) => String(s).toUpperCase())
      : [];
  running = true;

  persistStatus();
  connect();

  return getActiveStatus();
}

function stopCryptoStream() {
  running = false;

  if (ws) {
    try {
      ws.close();
    } catch {}
    ws = null;
  }

  reconnectAttempt = 0;
  persistStatus();

  return getActiveStatus();
}

module.exports = {
  startCryptoStream,
  stopCryptoStream,
  getActiveStatus,
};

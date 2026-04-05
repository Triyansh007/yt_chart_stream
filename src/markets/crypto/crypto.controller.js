//src/markets/crypto/crypto.controller.js
const service = require("./crypto.service");

async function status(req, res, next) {
  try {
    res.json({ ok: true, data: service.getStatus() });
  } catch (err) {
    next(err);
  }
}

async function symbols(req, res, next) {
  try {
    const activeOnly = String(req.query.activeOnly || "false") === "true";
    const data = activeOnly
      ? service.getActiveSymbols()
      : service.getAllSymbols();
    res.json({ ok: true, data });
  } catch (err) {
    next(err);
  }
}

async function enableSymbol(req, res, next) {
  try {
    const { symbol } = req.params;
    const data = service.enableSymbol(symbol);
    res.json({ ok: true, data });
  } catch (err) {
    next(err);
  }
}

async function disableSymbol(req, res, next) {
  try {
    const { symbol } = req.params;
    const data = service.disableSymbol(symbol);
    res.json({ ok: true, data });
  } catch (err) {
    next(err);
  }
}

async function candles(req, res, next) {
  try {
    const symbol = String(req.query.symbol || "BTCUSDT").toUpperCase();
    const interval = String(req.query.interval || "5m");
    const limit = Number(req.query.limit || 200);

    const data = service.getStoredCandles(symbol, interval, limit);
    res.json({ ok: true, data });
  } catch (err) {
    next(err);
  }
}

async function bootstrap(req, res, next) {
  try {
    const interval = String(req.body.interval || req.query.interval || "5m");
    const limit = Number(req.body.limit || req.query.limit || 500);
    const symbols = Array.isArray(req.body.symbols) ? req.body.symbols : [];

    const data = await service.bootstrapHistory({ symbols, interval, limit });
    res.json({ ok: true, data });
  } catch (err) {
    next(err);
  }
}

async function startStream(req, res, next) {
  try {
    const interval = String(req.body.interval || req.query.interval || "5m");
    const symbols = Array.isArray(req.body.symbols) ? req.body.symbols : [];
    const data = await service.startCryptoModule({ symbols, interval });
    res.json({ ok: true, data });
  } catch (err) {
    next(err);
  }
}

async function stopStream(req, res, next) {
  try {
    const data = service.stopCryptoModule();
    res.json({ ok: true, data });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  status,
  symbols,
  enableSymbol,
  disableSymbol,
  candles,
  bootstrap,
  startStream,
  stopStream,
};

//src/api/controllers/stream.controller.js
const streamService = require("../../services/streamControlService");

async function start(req, res, next) {
  try {
    const {
      scene = "single",
      symbol = "BTCUSDT",
      symbols = [],
      interval = "5m",
      limit = 120,
      fps = 1,
      width = 1920,
      height = 1080,
      theme = "dark",
      dryRun = true,
      streamKey,
      rtmpUrl,
      gridCols = 2,
      gridRows = 2,
      rotation = null,
    } = { ...req.body, ...req.query };

    const data = streamService.start({
      scene,
      symbol,
      symbols,
      interval,
      limit: Number(limit),
      fps: Number(fps),
      width: Number(width),
      height: Number(height),
      theme,
      dryRun: String(dryRun) === "true" || dryRun === true,
      streamKey,
      rtmpUrl,
      gridCols: Number(gridCols),
      gridRows: Number(gridRows),
      rotation,
    });

    res.json({ ok: true, data });
  } catch (err) {
    next(err);
  }
}

async function stop(req, res, next) {
  try {
    const data = streamService.stop();
    res.json({ ok: true, data });
  } catch (err) {
    next(err);
  }
}

async function status(req, res, next) {
  try {
    const data = streamService.status();
    res.json({ ok: true, data });
  } catch (err) {
    next(err);
  }
}

async function update(req, res, next) {
  try {
    const data = streamService.update(req.body || {});
    res.json({ ok: true, data });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  start,
  stop,
  status,
  update,
};

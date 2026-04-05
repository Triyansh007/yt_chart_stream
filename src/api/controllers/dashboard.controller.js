//src/api/controllers/dashboard.controller.js
const streamOrchestrator = require("../../stream/pipeline/streamOrchestrator");
const {
  getSettings,
  setSetting,
  getSetting,
} = require("../../data/storage/settingsRepository");
const {
  getActiveSymbols,
  getAllSymbols,
} = require("../../services/symbolManager");
const { mergeLayout } = require("../../services/layoutService");
const { listPresets } = require("../../data/storage/presetRepository");

async function state(req, res, next) {
  try {
    const scene = getSetting("ui.scene", "single");
    const market = getSetting("ui.market", "crypto");
    const symbols = getSetting("ui.symbols", ["BTCUSDT"]);
    const rotation = getSetting("ui.rotation", {
      enabled: false,
      items: [],
      intervalMs: 15000,
    });
    const layout = getSetting("ui.layout", mergeLayout(scene));

    res.json({
      ok: true,
      data: {
        stream: streamOrchestrator.status(),
        scene,
        market,
        symbols,
        rotation,
        layout,
        presets: listPresets(),
        settings: getSettings("ui."),
        activeSymbols: await getActiveSymbols("crypto"),
        allSymbols: await getAllSymbols("crypto"),
      },
    });
  } catch (err) {
    next(err);
  }
}

async function setScene(req, res, next) {
  try {
    const {
      market = "crypto",
      scene = "single",
      symbols = [],
      symbol = "BTCUSDT",
      interval = "5m",
      limit = 120,
      fps = 1,
      theme = "dark",
      width = 1920,
      height = 1080,
      dryRun = true,
      gridCols = 2,
      gridRows = 2,
      rotation = { enabled: false, items: [], intervalMs: 15000 },
    } = req.body;

    setSetting("ui.market", market);
    setSetting("ui.scene", scene);
    setSetting("ui.symbols", Array.isArray(symbols) ? symbols : [symbol]);
    setSetting("ui.rotation", rotation);
    setSetting(
      "ui.layout",
      mergeLayout(scene, { width, height, fps, theme, gridCols, gridRows }),
    );

    const data = streamOrchestrator.updateStreamConfig({
      scene,
      symbols: Array.isArray(symbols) ? symbols : [symbol],
      symbol,
      interval,
      limit,
      fps,
      theme,
      width,
      height,
      dryRun,
      gridCols,
      gridRows,
      rotation,
    });

    res.json({ ok: true, data });
  } catch (err) {
    next(err);
  }
}

async function stopStream(req, res, next) {
  try {
    const data = streamOrchestrator.stopStream();
    res.json({ ok: true, data });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  state,
  setScene,
  stopStream,
};

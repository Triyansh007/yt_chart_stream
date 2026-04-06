//src/stream/pipeline/streamOrchestrator.js
const FpsController = require("./fpsController");
const FrameQueue = require("./frameQueue");
const youtubePublisher = require("../publishers/youtubePublisher");
const metrics = require("../health/streamMetrics");
const { getStreamHealth } = require("../health/streamMonitor");

const singleScene = require("../scenes/singleChartScene");
const multiScene = require("../scenes/multiChartScene");
const watchlistScene = require("../scenes/watchlistScene");
const overviewScene = require("../scenes/marketOverviewScene");
const sessionManager = require("./sessionManager");

const sceneMap = {
  single: singleScene,
  multi: multiScene,
  watchlist: watchlistScene,
  overview: overviewScene,
};

let state = {
  running: false,
  intervalId: null,
  rotationId: null,
  config: null,
  fpsController: null,
  queue: new FrameQueue(2),
  rotationIndex: 0,
};

function resolveScene(scene = "single") {
  return sceneMap[String(scene).toLowerCase()] || singleScene;
}
async function buildFrame() {
  const session = sessionManager.getActive();
  const { pngBuffer } = await session.renderFrame();
  return pngBuffer;
}

function normalizeRotation(rotation = {}) {
  const enabled = Boolean(rotation.enabled);
  const items = Array.isArray(rotation.items)
    ? rotation.items
        .map((item) => {
          if (!item) return null;
          if (typeof item === "string") {
            return { scene: item };
          }
          return {
            ...item,
            scene: String(item.scene || "single").toLowerCase(),
          };
        })
        .filter(Boolean)
    : [];

  const intervalMs = Math.max(1000, Number(rotation.intervalMs || 15000));

  return {
    enabled: enabled && items.length > 1,
    intervalMs,
    items,
  };
}

function getActiveSceneConfig() {
  const base = state.config || {};
  const rotation = base.rotation;

  if (!rotation || !rotation.enabled || !rotation.items.length) {
    return {
      ...base,
      scene: base.scene || "single",
    };
  }

  const current =
    rotation.items[state.rotationIndex % rotation.items.length] || {};
  return {
    ...base,
    ...current,
    scene: current.scene || base.scene || "single",
  };
}

function startRotationTimer() {
  if (state.rotationId) {
    clearInterval(state.rotationId);
    state.rotationId = null;
  }

  const rotation = state.config?.rotation;
  if (!rotation || !rotation.enabled || rotation.items.length < 2) return;

  state.rotationId = setInterval(() => {
    state.rotationIndex = (state.rotationIndex + 1) % rotation.items.length;
    const active = getActiveSceneConfig();

    metrics.update({
      scene: active.scene,
      symbol: active.symbol || null,
      symbols: active.symbols || [],
    });
  }, rotation.intervalMs);
}

async function tick() {
  if (!state.running || !state.config) return null;

  try {
    await state.fpsController.waitTurn();

    const activeConfig = getActiveSceneConfig();
    const scene = resolveScene(activeConfig.scene);
    const frame = await scene.render(activeConfig);

    metrics.incProduced();
    state.queue.push(frame);

    if (!state.config.dryRun) {
      youtubePublisher.pushFrame(frame.pngBuffer);
      metrics.incPublished();
    }

    metrics.update({
      running: true,
      mode: state.config.dryRun ? "dryRun" : "live",
      scene: activeConfig.scene,
      symbol: activeConfig.symbol || null,
      symbols: activeConfig.symbols || [],
      rotationEnabled: Boolean(activeConfig.rotation?.enabled),
    });

    return frame;
  } catch (err) {
    metrics.error(err.message || String(err));
    throw err;
  }
}

function startStream({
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
} = {}) {
  if (state.running) {
    return getStreamHealth();
  }

  const normalizedRotation = normalizeRotation(rotation);

  state.running = true;
  state.rotationIndex = 0;
  state.config = {
    scene:
      normalizedRotation.enabled && normalizedRotation.items[0]?.scene
        ? normalizedRotation.items[0].scene
        : scene,
    symbol,
    symbols,
    interval,
    limit,
    fps,
    width,
    height,
    theme,
    dryRun,
    gridCols,
    gridRows,
    rotation: normalizedRotation,
  };

  state.fpsController = new FpsController(fps);

  metrics.update({
    running: true,
    mode: dryRun ? "dryRun" : "live",
    startedAt: new Date().toISOString(),
    scene: state.config.scene,
    symbol,
    symbols,
    interval,
    rotationEnabled: normalizedRotation.enabled,
    lastError: null,
    framesProduced: 0,
    framesPublished: 0,
  });

  if (!dryRun) {
    youtubePublisher.startYouTubeStream({
      streamKey,
      rtmpUrl,
      width,
      height,
      fps,
    });
  }

  startRotationTimer();

  state.intervalId = setInterval(
    () => {
      tick().catch(() => {});
    },
    Math.max(200, Math.round(1000 / Math.max(0.2, fps))),
  );

  return getStreamHealth();
}

function updateStreamConfig(partial = {}) {
  if (!state.config) return getStreamHealth();

  const nextRotation =
    partial.rotation !== undefined
      ? normalizeRotation(partial.rotation)
      : state.config.rotation;

  state.config = {
    ...state.config,
    ...partial,
    rotation: nextRotation,
  };

  if (partial.scene) {
    state.rotationIndex = 0;
  }

  if (partial.fps) {
    state.fpsController.setFps(partial.fps);
    clearInterval(state.intervalId);
    state.intervalId = setInterval(
      () => {
        tick().catch(() => {});
      },
      Math.max(200, Math.round(1000 / Math.max(0.2, state.config.fps))),
    );
  }

  startRotationTimer();

  metrics.update({
    scene: state.config.scene,
    symbol: state.config.symbol,
    symbols: state.config.symbols,
    rotationEnabled: state.config.rotation?.enabled || false,
    mode: state.config.dryRun ? "dryRun" : "live",
  });

  return getStreamHealth();
}

function stopStream() {
  state.running = false;

  if (state.intervalId) {
    clearInterval(state.intervalId);
    state.intervalId = null;
  }

  if (state.rotationId) {
    clearInterval(state.rotationId);
    state.rotationId = null;
  }

  youtubePublisher.stopYouTubeStream();
  state.config = null;
  state.queue.clear();
  state.rotationIndex = 0;

  metrics.update({
    running: false,
    mode: "idle",
    rotationEnabled: false,
  });

  return getStreamHealth();
}

function status() {
  return getStreamHealth();
}

function getRuntimeConfig() {
  return state.config ? JSON.parse(JSON.stringify(state.config)) : null;
}

function restartStream() {
  const config = getRuntimeConfig();
  if (!config) return getStreamHealth();

  stopStream();
  return startStream(config);
}
module.exports = {
  startStream,
  stopStream,
  status,
  updateStreamConfig,
  restartStream,
  getRuntimeConfig,
};

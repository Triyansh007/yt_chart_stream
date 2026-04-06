//src/stream/pipeline/streamSession.js

const chartFactory = require("../../chart/engine/chartFactory");
const { createScene } = require("../scenes/sceneFactory");
const { composeFrame } = require("../scenes/tileComposer");

class StreamSession {
  constructor() {
    this.active = false;
    this.mode = "dry-run";
    this.layout = null;
    this.startedAt = null;
    this.lastFrameAt = null;
    this.framesProduced = 0;
    this.lastError = null;
    this.scene = "singleChart";
  }

  start(config = {}) {
    this.mode = config.mode || (config.dryRun ? "dry-run" : "live");
    this.scene = config.scene || "singleChart";
    this.layout = createScene(this.scene, config);
    this.startedAt = new Date().toISOString();
    this.lastFrameAt = null;
    this.framesProduced = 0;
    this.lastError = null;
    this.active = true;
    return this.status();
  }

  stop() {
    this.active = false;
    this.layout = null;
    this.startedAt = null;
    this.lastFrameAt = null;
    this.framesProduced = 0;
    this.lastError = null;
    this.scene = "singleChart";
  }

  setLayout(config = {}) {
    this.layout = createScene(
      config.scene || this.scene || "singleChart",
      config,
    );
    return this.layout;
  }

  async renderFrame() {
    if (!this.active || !this.layout) {
      throw new Error("StreamSession is not active");
    }

    try {
      const renderedTiles = [];
      for (const tile of this.layout.tiles) {
        const chart = chartFactory.getOrCreate({
          market: tile.market,
          symbol: tile.symbol,
          interval: tile.interval,
          theme: tile.theme,
          width:
            Math.floor(this.layout.width / this.layout.cols) -
            this.layout.gap * 2,
          height:
            Math.floor(this.layout.height / this.layout.rows) -
            this.layout.gap * 2,
          limit: 120,
          title: tile.title,
        });

        const frame = await chart.render();
        renderedTiles.push({
          ...tile,
          pngBuffer: frame.pngBuffer,
        });
      }

      const pngBuffer = await composeFrame({
        layout: this.layout,
        tiles: renderedTiles,
      });

      this.framesProduced += 1;
      this.lastFrameAt = new Date().toISOString();

      return {
        pngBuffer,
        layout: this.layout,
        framesProduced: this.framesProduced,
        lastFrameAt: this.lastFrameAt,
      };
    } catch (err) {
      this.lastError = err?.message || String(err);
      throw err;
    }
  }

  status() {
    return {
      ok: true,
      running: this.active,
      mode: this.mode,
      framesProduced: this.framesProduced,
      lastFrameAt: this.lastFrameAt,
      lastError: this.lastError,
      startedAt: this.startedAt,
      scene: this.scene,
      layout: this.layout,
    };
  }
}

module.exports = new StreamSession();

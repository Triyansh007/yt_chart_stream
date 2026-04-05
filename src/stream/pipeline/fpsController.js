//src/stream/pipeline/fpsController.js

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

class FpsController {
  constructor(fps = 1) {
    this.setFps(fps);
    this.lastTick = 0;
  }

  setFps(fps) {
    this.fps = Math.max(0.2, Number(fps) || 1);
    this.intervalMs = Math.round(1000 / this.fps);
  }

  async waitTurn() {
    const now = Date.now();
    const elapsed = now - this.lastTick;
    const wait = Math.max(0, this.intervalMs - elapsed);
    if (wait > 0) await sleep(wait);
    this.lastTick = Date.now();
  }
}

module.exports = FpsController;

// src/runtime/chartRenderer.js
// ESM skeleton: ChartRenderer

/**
 * ChartRenderer
 * - Responsible for starting/stopping the chart rendering engine for a given symbol
 * - Exposes methods to get the video/source that FFmpeg can consume
 * - In the full implementation, it will integrate with existing chart engine module
 */

export default class ChartRenderer {
  constructor({ nodeId, logger = console, config = {} } = {}) {
    this.nodeId = nodeId;
    this.logger = logger;
    this.config = config;
    this._running = false;
    this._currentSymbol = null;
  }

  /**
   * Start rendering chart for symbol
   */
  async start(symbol) {
    this._currentSymbol = symbol;
    this._running = true;
    this.logger.info({ nodeId: this.nodeId, symbol }, 'ChartRenderer start (stub)');
    // TODO: spawn chart engine process or start internal renderer
  }

  /**
   * Stop rendering
   */
  async stop() {
    this.logger.info({ nodeId: this.nodeId }, 'ChartRenderer stop (stub)');
    this._running = false;
    this._currentSymbol = null;
  }

  /**
   * Return source reference for ffmpeg (e.g., pipe path or local socket)
   */
  getVideoSource() {
    // Stub: return a path or pipe name that FFmpeg will use as input
    return this.config.videoSource || null;
  }
}

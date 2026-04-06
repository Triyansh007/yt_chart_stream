// src/runtime/nodeRuntime.js
// ESM: NodeRuntime orchestrates ChartRenderer, OverlayEngine, CommentaryPlayer, FFmpegStreamer and CommandListener

import EventEmitter from 'events';
import ChartRenderer from './chartRenderer.js';
import OverlayEngine from './overlayEngine.js';
import CommentaryPlayer from './commentaryPlayer.js';
import FFmpegStreamer from './ffmpegStreamer.js';
import CommandListener from './commandListener.js';

/**
 * NodeRuntime
 * - Compose all runtime components
 * - Subscribe to Redis command channel and handle commands
 * - Manage lifecycle (start/stop stream, apply overlays, play commentary)
 */
export default class NodeRuntime extends EventEmitter {
  constructor({ nodeId, rtmpUrl, streamKey, deps = {}, logger = console, config = {} } = {}) {
    super();
    if (!nodeId) throw new Error('nodeId required');
    this.nodeId = nodeId;
    this.rtmpUrl = rtmpUrl;
    this.streamKey = streamKey;
    this.logger = logger;
    this.config = config;

    // dependencies (injected)
    this.redisClient = deps.redisClient;
    this.assetStore = deps.assetStore;

    // components
    this.chart = new ChartRenderer({ nodeId, logger, config: config.chart || {} });
    this.overlay = new OverlayEngine({ nodeId, assetStore: this.assetStore, storagePath: config.overlayStorage || '/tmp/overlays', logger });
    this.commentary = new CommentaryPlayer({ nodeId, assetStore: this.assetStore, storagePath: config.commentaryStorage || '/tmp/commentary', logger });
    this.ffmpeg = new FFmpegStreamer({ nodeId, rtmpUrl: this.rtmpUrl, streamKey: this.streamKey, logger, config: config.ffmpeg || {} });
    this.cmdListener = new CommandListener({ nodeId, redisClient: this.redisClient, logger });

    this._streaming = false;
  }

  async init() {
    await this.overlay.init();
    await this.commentary.init();
    // subscribe commands
    this.cmdListener.on('command', (cmd) => this._handleCommand(cmd).catch((e) => this.logger.error({ e, cmd }, 'command handler error')));
    await this.cmdListener.start();
    this.logger.info({ nodeId: this.nodeId }, 'NodeRuntime initialized');
  }

  async shutdown() {
    try {
      await this.cmdListener.stop();
      await this.shutdownStream();
      await this.chart.stop();
      await this.overlay.removeAll && this.overlay.removeAll();
      await this.commentary.stop();
    } catch (e) {
      this.logger.warn({ e }, 'shutdown error');
    }
  }

  async _handleCommand(cmd) {
    if (!cmd || !cmd.type) return;
    this.logger.info({ cmd }, 'received command');
    const t = (cmd.type || '').toUpperCase();
    switch (t) {
      case 'START_STREAM':
        return this.startStream(cmd.symbol);
      case 'STOP_STREAM':
        return this.shutdownStream();
      case 'SHOW_OVERLAY':
        return this._onShowOverlay(cmd);
      case 'REMOVE_OVERLAY':
        return this._onRemoveOverlay(cmd);
      case 'PLAY_COMMENTARY':
        return this._onPlayCommentary(cmd);
      case 'STOP_COMMENTARY':
        return this._onStopCommentary(cmd);
      default:
        this.logger.warn({ cmd }, 'unknown command');
    }
  }

  async startStream(symbol) {
    if (this._streaming) {
      this.logger.info({ nodeId: this.nodeId }, 'stream already running, restarting with new symbol');
      await this.shutdownStream();
    }

    // 1) start chart renderer
    await this.chart.start(symbol);

    // 2) prepare ffmpeg input sources
    const videoSource = this.chart.getVideoSource();
    const overlays = this.overlay.getActiveOverlays();
    const audioSource = this.commentary.getCurrent() ? this.commentary.getCurrent().localPath : null;

    // 3) start ffmpeg streamer
    try {
      this.ffmpeg.start({ videoSource, overlays, audioSource });
      this._streaming = true;
      this.logger.info({ nodeId: this.nodeId, symbol }, 'stream started (stub)');
    } catch (e) {
      this.logger.error({ e }, 'ffmpeg start failed');
      throw e;
    }

    this.emit('stream:started', { nodeId: this.nodeId, symbol });
    return true;
  }

  async shutdownStream() {
    if (!this._streaming) return false;
    try {
      await this.ffmpeg.stop();
    } catch (e) {
      this.logger.warn({ e }, 'ffmpeg stop error');
    }
    this._streaming = false;
    this.emit('stream:stopped', { nodeId: this.nodeId });
    return true;
  }

  async _onShowOverlay(cmd) {
    // cmd: { type: 'SHOW_OVERLAY', overlayId, assetUrl, params, ttlSec }
    const overlayId = cmd.overlayId || `overlay:${Date.now()}:${Math.random().toString(36).slice(2,8)}`;
    const entry = await this.overlay.applyOverlay({ overlayId, assetUrl: cmd.assetUrl, params: cmd.params || {}, ttlSec: cmd.ttlSec || 30 });
    // If ffmpeg running, we may need to restart or send update (not implemented): stub
    this.logger.info({ entry }, 'overlay applied');
    return entry;
  }

  async _onRemoveOverlay(cmd) {
    // cmd: { type: 'REMOVE_OVERLAY', overlayId }
    const removed = await this.overlay.removeOverlay(cmd.overlayId);
    this.logger.info({ overlayId: cmd.overlayId, removed }, 'overlay removed');
    return removed;
  }

  async _onPlayCommentary(cmd) {
    // cmd: { type: 'PLAY_COMMENTARY', audioUrl, playId }
    const playId = cmd.playId || `play:${Date.now()}:${Math.random().toString(36).slice(2,8)}`;
    const playMeta = await this.commentary.playAudio({ playId, audioUrl: cmd.audioUrl });
    // In production, instruct ffmpeg to add/mix this audio source into the pipeline. Here it's a stub.
    this.logger.info({ playMeta }, 'commentary staged');
    return playMeta;
  }

  async _onStopCommentary(cmd) {
    const stopped = await this.commentary.stop();
    this.logger.info({ stopped }, 'commentary stopped');
    return stopped;
  }
}

// src/runtime/ffmpegStreamer.js
// ESM skeleton: FFmpegStreamer

/**
 * FFmpegStreamer
 * - Manages FFmpeg process that ingests chart renderer video + overlay + commentary audio
 * - Supports start/stop stream commands
 * - Exposes status and process events
 *
 * This is a skeleton. Full ffmpeg filter_complex and argument construction must be implemented
 */

import { spawn } from 'child_process';

export default class FFmpegStreamer {
  constructor({ nodeId, rtmpUrl, streamKey, logger = console, config = {} } = {}) {
    this.nodeId = nodeId;
    this.rtmpUrl = rtmpUrl;
    this.streamKey = streamKey;
    this.logger = logger;
    this.config = config;
    this._proc = null;
    this._running = false;
  }

  buildArgs({ videoSource, overlays = [], audioSource = null } = {}) {
    // Construct ffmpeg args based on inputs. This is highly application-specific.
    // Example stub: take videoSource as input 0, overlay images as input 1..N, audio as input N+1
    // and build filter_complex accordingly.
    const args = [];
    // TODO: implement argument builder
    return args;
  }

  start({ videoSource, overlays = [], audioSource = null } = {}) {
    if (this._running) throw new Error('ffmpeg already running');
    const args = this.buildArgs({ videoSource, overlays, audioSource });
    // append RTMP URL as output
    args.push('-f', 'flv', this.rtmpUrl);
    this.logger.info({ args }, 'spawning ffmpeg (stub)');
    // spawn process
    this._proc = spawn('ffmpeg', args, { stdio: ['ignore', 'pipe', 'pipe'] });

    this._proc.stdout.on('data', (d) => this.logger.debug && this.logger.debug({ d: d.toString() }, 'ffmpeg stdout'));
    this._proc.stderr.on('data', (d) => this.logger.info && this.logger.info({ d: d.toString() }, 'ffmpeg stderr'));

    this._proc.on('exit', (code, sig) => {
      this.logger.warn({ code, sig }, 'ffmpeg exited');
      this._running = false;
      this._proc = null;
    });

    this._running = true;
    return true;
  }

  stop() {
    if (!this._proc) return false;
    try {
      this._proc.kill('SIGTERM');
    } catch (e) {
      this.logger.warn({ e }, 'failed to kill ffmpeg process');
    }
    this._proc = null;
    this._running = false;
    return true;
  }

  isRunning() {
    return this._running;
  }
}

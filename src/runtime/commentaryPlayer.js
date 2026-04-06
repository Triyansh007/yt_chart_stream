// src/runtime/commentaryPlayer.js
// ESM skeleton: CommentaryPlayer

/**
 * CommentaryPlayer
 * - Receives a PLAY_COMMENTARY command with audioUrl
 * - Downloads the audio asset and plays it (or instructs ffmpeg to mix audio)
 * - Exposes current playback state
 *
 * In this skeleton we only provide download/stage functions and metadata; the FFmpegStreamer is responsible for mixing
 */

import fs from 'fs/promises';
import path from 'path';

export default class CommentaryPlayer {
  constructor({ nodeId, assetStore = null, storagePath = '/tmp/commentary', logger = console } = {}) {
    this.nodeId = nodeId;
    this.assetStore = assetStore;
    this.logger = logger;
    this.storagePath = storagePath;
    this.current = null; // { playId, localPath, startedAt }
  }

  async init() {
    try {
      await fs.mkdir(this.storagePath, { recursive: true });
    } catch (e) {
      this.logger.warn({ e }, 'failed to create commentary storage path');
    }
  }

  async playAudio({ playId, audioUrl }) {
    // Download audio to local file (stub)
    const localPath = path.join(this.storagePath, `${playId}.mp3`);
    this.logger.info({ playId, audioUrl, localPath }, 'playAudio (stub)');
    // TODO: implement download from audioUrl to localPath
    this.current = { playId, localPath, startedAt: Date.now() };
    return this.current;
  }

  async stop() {
    if (!this.current) return false;
    // stop playback logic handled by FFmpegStreamer mixing; here we can cleanup
    try {
      await fs.unlink(this.current.localPath).catch(() => {});
    } catch (e) {
      this.logger.debug({ e }, 'failed to unlink commentary file');
    }
    this.current = null;
    return true;
  }

  getCurrent() {
    return this.current;
  }
}


// src/runtime/overlayEngine.js
// ESM skeleton: OverlayEngine

/**
 * OverlayEngine
 * - Receives overlay commands (assetUrl, params)
 * - Downloads/stages overlay assets locally for FFmpeg
 * - Manages overlay lifecycle (apply, remove after TTL)
 * - Exposes current overlay filter params for FFmpeg composition
 */

import { spawn } from 'child_process';
import fs from 'fs/promises';
import path from 'path';

export default class OverlayEngine {
  constructor({ nodeId, assetStore = null, storagePath = '/tmp/overlays', logger = console } = {}) {
    this.nodeId = nodeId;
    this.assetStore = assetStore;
    this.logger = logger;
    this.storagePath = storagePath;
    this.activeOverlays = new Map(); // overlayId -> { path, expiresAt }
  }

  async init() {
    // ensure storage path exists
    try {
      await fs.mkdir(this.storagePath, { recursive: true });
    } catch (e) {
      this.logger.warn({ e }, 'failed to create overlay storage path');
    }
  }

  async applyOverlay({ overlayId, assetUrl, params = {}, ttlSec = 30 }) {
    // Download asset to local storage (stub)
    // For production, implement streaming download and validation
    const localPath = path.join(this.storagePath, `${overlayId}.png`);
    this.logger.info({ overlayId, assetUrl, localPath }, 'applyOverlay (stub)');
    // TODO: download assetUrl to localPath
    const expiresAt = Date.now() + (ttlSec * 1000);
    this.activeOverlays.set(overlayId, { path: localPath, params, expiresAt });
    return { overlayId, localPath, params, expiresAt };
  }

  async removeOverlay(overlayId) {
    const entry = this.activeOverlays.get(overlayId);
    if (!entry) return false;
    try {
      await fs.unlink(entry.path).catch(() => {});
    } catch (e) {
      this.logger.debug({ e }, 'failed to unlink overlay asset');
    }
    this.activeOverlays.delete(overlayId);
    return true;
  }

  getActiveOverlays() {
    return Array.from(this.activeOverlays.entries()).map(([id, v]) => ({ id, ...v }));
  }
}

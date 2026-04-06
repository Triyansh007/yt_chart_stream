// src/stream/scenes/overlay/overlayController.js
// ESM skeleton for OverlayController

/**
 * OverlayController
 * - Validates overlay payloads
 * - Enqueues overlay jobs into overlay:jobs queue (Redis stream or BullMQ)
 * - Can be used by ContentEngine to produce overlay jobs
 * - Also exposes helper to process job results (called by worker processes)
 *
 * Design notes:
 * - Prefer using BullMQ for advanced job management (retries/backoff). This skeleton uses Redis Streams XADD for portability.
 * - Overlay jobs should be idempotent and reference assets via AssetStore after rendering.
 */

export default class OverlayController {
  /**
   * @param {Object} deps
   * @param {import('redis').RedisClientType} deps.redis
   * @param {object} deps.assetStore - abstraction for storing overlay assets (S3)
   * @param {object} deps.logger
   * @param {object} deps.config - {queueKey}
   */
  constructor({ redis, assetStore = null, logger = console, config = {} } = {}) {
    if (!redis) throw new Error('redis client required');
    this.redis = redis;
    this.assetStore = assetStore;
    this.logger = logger;
    this.config = Object.assign({ queueKey: 'overlay:jobs' }, config);
  }

  /**
   * Validate overlay payload
   * - perform schema validation, ensure TTL and required fields present
   * - do not perform heavy logic here
   */
  validatePayload(payload) {
    // Skeleton: implement JSON schema validation (ajv) in production
    if (!payload || !payload.overlayType) throw new Error('invalid payload: overlayType required');
    return true;
  }

  /**
   * Enqueue overlay job into queueKey
   * Payload is stored as JSON stringified map fields for Redis XADD
   */
  async enqueueJob(payload) {
    this.validatePayload(payload);
    const jobId = `overlay:${Date.now()}:${Math.random().toString(36).slice(2,8)}`;
    const job = Object.assign({ jobId, createdAt: new Date().toISOString() }, payload);

    // Flatten fields for XADD
    const flattened = [];
    for (const [k, v] of Object.entries(job)) {
      flattened.push(k, typeof v === 'string' ? v : JSON.stringify(v));
    }

    try {
      await this.redis.xAdd(this.config.queueKey, '*', flattened);
      this.logger.info({ jobId, overlayType: payload.overlayType }, 'overlay job enqueued');
      return jobId;
    } catch (e) {
      this.logger.error({ e, job }, 'failed to enqueue overlay job');
      throw e;
    }
  }

  /**
   * processJob
   * - Consumer-side helper used by overlayWorker to process job payload
   * - This method is a stub: worker should call renderer, store asset in assetStore, and update registry
   */
  async processJob(job) {
    // job fields: jobId, overlayType, payload, priority, expiresAt
    // Steps (worker):
    // 1. validate job
    // 2. call renderer (svgRenderer or puppeteer)
    // 3. store asset via assetStore (s3)
    // 4. push result to content events and/or node command queue
    // 5. ack job in stream or mark completed in BullMQ

    this.logger.info({ job }, 'processJob called - implement rendering and storage in worker');
    return { ok: true };
  }
}

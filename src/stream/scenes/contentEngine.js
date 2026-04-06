// src/stream/scenes/contentEngine.js
// ESM-style skeleton for ContentEngine

/**
 * ContentEngine
 * Main orchestrator for the Content Automation Layer.
 * Responsibilities (high-level):
 * - Subscribe to alerts stream (Redis Streams)
 * - Apply automation policies and cooldowns
 * - Enqueue overlay jobs via overlayController
 * - Enqueue commentary jobs via aiClient
 * - Send scene/layout commands via BroadcastManager/ClusterManager
 * - Respect operator overrides stored in Redis
 *
 * This is a skeleton: concrete business logic (policies, templates) must be implemented
 * and injected via constructor dependencies.
 */

export default class ContentEngine {
  /**
   * @param {Object} deps
   * @param {import('redis').RedisClientType} deps.redis - node-redis client (injected)
   * @param {object} deps.broadcastManager - existing BroadcastManager instance
   * @param {object} deps.clusterManager - existing ClusterManager instance
   * @param {import('./overlay/overlayController').default} deps.overlayController
   * @param {import('./commentary/aiClient').default} deps.aiClient
   * @param {object} deps.logger - logger supporting .info/.warn/.error
   * @param {object} deps.config - config for policies, stream keys etc.
   */
  constructor({ redis, broadcastManager, clusterManager, overlayController, aiClient, logger = console, config = {} } = {}) {
    if (!redis) throw new Error('redis client is required');
    this.redis = redis;
    this.broadcastManager = broadcastManager;
    this.clusterManager = clusterManager;
    this.overlayController = overlayController;
    this.aiClient = aiClient;
    this.logger = logger;
    this.config = Object.assign({ alertsStream: 'alerts', consumerGroup: 'content-engine-cg', consumerName: process.env.INSTANCE_ID || 'content-engine' }, config);

    this._running = false;
    this._processing = false;
  }

  /**
   * Start the ContentEngine event loop and subscriptions
   */
  async start() {
    this.logger.info('ContentEngine starting');
    this._running = true;
    // Ensure consumer group exists (idempotent)
    try {
      await this.redis.xGroupCreate(this.config.alertsStream, this.config.consumerGroup, '$', { MKSTREAM: true });
    } catch (e) {
      // group may already exist; log and continue
      this.logger.debug && this.logger.debug({ e }, 'xGroupCreate');
    }

    // Begin read loop (non-blocking pattern using XREADGROUP with BLOCK)
    this._readLoop();
  }

  /**
   * Stop processing
   */
  async stop() {
    this._running = false;
  }

  /**
   * Internal: read messages from alerts stream and dispatch
   */
  async _readLoop() {
    while (this._running) {
      try {
        // XREADGROUP BLOCK 5000 COUNT 10 STREAMS alerts >
        const resp = await this.redis.xReadGroup(this.config.consumerGroup, this.config.consumerName, { key: this.config.alertsStream, id: '>' }, { COUNT: 10, BLOCK: 5000 });
        if (!resp) continue; // timeout
        for (const streamResp of resp) {
          const messages = streamResp.messages || [];
          for (const message of messages) {
            try {
              await this._handleStreamMessage(message);
              // Acknowledge
              await this.redis.xAck(this.config.alertsStream, this.config.consumerGroup, message.id);
            } catch (err) {
              this.logger.error({ err, messageId: message.id }, 'failed to handle alert message');
              // Optionally add to dead-letter queue or leave in pending for retry
            }
          }
        }
      } catch (err) {
        this.logger.error({ err }, 'ContentEngine read loop error');
        // Backoff on error
        await new Promise((res) => setTimeout(res, 1000));
      }
    }
  }

  /**
   * Handle one alert stream message
   * Message format assumption: { id, message: { field1: value1, ... } }
   */
  async _handleStreamMessage(message) {
    if (!message || !message.message) return;
    // message.message is object of fields
    const alert = message.message;
    // Apply operator overrides and automation policy
    const allowed = await this._applyPolicies(alert);
    if (!allowed) {
      this.logger.info({ alert }, 'alert suppressed by policy or override');
      return;
    }

    // Enqueue overlay job
    try {
      await this.overlayController.enqueueJob({
        jobType: 'overlay',
        overlayType: 'alert_banner',
        payload: { alert },
        priority: this._priorityForAlert(alert),
      });
    } catch (e) {
      this.logger.error({ e, alert }, 'failed to enqueue overlay job');
    }

    // Enqueue commentary job (subject to policy)
    try {
      const wantCommentary = await this._shouldGenerateCommentary(alert);
      if (wantCommentary) {
        await this.aiClient.enqueueCommentaryJob({ symbol: alert.symbol, market: alert.market, alert });
      }
    } catch (e) {
      this.logger.error({ e, alert }, 'failed to enqueue commentary job');
    }

    // Optionally instruct scene change via BroadcastManager (leader via ClusterManager)
    try {
      await this._maybeTriggerSceneCommand(alert);
    } catch (e) {
      this.logger.error({ e, alert }, 'failed to trigger scene command');
    }

    // Emit event for telemetry/operator UI
    try {
      await this._publishContentEvent({ type: 'automation:handled', alert, ts: new Date().toISOString() });
    } catch (e) {
      this.logger.debug({ e }, 'failed to publish content event');
    }
  }

  /**
   * Policy decision point: check operator overrides + cooldowns
   * @returns {Promise<boolean>} whether to proceed with automation
   */
  async _applyPolicies(alert) {
    // Placeholder: consult Redis overrides hashes, contentConfig cooldowns etc.
    // Example: check redis key overrides: overrides:markets -> if market muted, return false
    // Implement operator override checks and global rate limits
    return true;
  }

  async _shouldGenerateCommentary(alert) {
    // Placeholder: check severity, cooldowns, and LLM budget
    return false;
  }

  _priorityForAlert(alert) {
    // map severity to priority
    if (!alert) return 50;
    const sev = (alert.severity || '').toLowerCase();
    if (sev === 'critical') return 10;
    if (sev === 'warning') return 30;
    return 50;
  }

  async _maybeTriggerSceneCommand(alert) {
    // Decide whether to ask BroadcastManager/ClusterManager to change layout/preset
    // For safety, only leader should perform cluster orchestration: check clusterManager.isLeader or leaderElector
    if (!this.clusterManager) return;
    // For example: on critical alerts, schedule a watchlist rotation or highlight
    // Defer to sceneScheduler or call clusterManager to enqueue scene command
  }

  async _publishContentEvent(evt) {
    // Publish to Redis pub/sub channel content:events for operator UI
    try {
      await this.redis.publish('content:events', JSON.stringify(evt));
    } catch (e) {
      this.logger.debug({ e }, 'publish content event failed');
    }
  }
}

// src/broadcast/broadcastScheduler.js
'use strict';

/**
 * BroadcastScheduler
 * Responsible for creating and destroying stream nodes in response to symbol enable/disable events.
 *
 * Key responsibilities:
 *  - createNode(market, symbol)
 *  - destroyNode(market, symbol)
 *  - ensureNodesForMarket(market, symbols[])
 *  - destroyNodesForMarket(market)
 *  - destroyAllNodes()
 *
 * Uses:
 *  - streamClusterManager.createNode({ market, symbol, rtmp, options })
 *  - streamClusterManager.destroyNode(nodeId)
 *
 * Features:
 *  - concurrency limiting (p-limit)
 *  - retries with exponential backoff
 *  - emits 'nodeStarted' and 'nodeStopped' events
 *
 */

const EventEmitter = require('events');
const pLimit = require('p-limit');

const DEFAULT_OPTIONS = {
  maxNodes: 200,
  concurrency: 6,
  createRetries: 3,
  createRetryInitialDelayMs: 300,
};

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

class BroadcastScheduler extends EventEmitter {
  /**
   * streamClusterManager must expose:
   *  - async createNode({ market, symbol, meta }): returns { nodeId, rtmpUrl, meta }
   *  - async destroyNode(nodeId)
   *  - optional: async getNodeCount() -> current active node count
   */
  constructor({ streamClusterManager, logger = console, maxNodes, concurrency, createRetries, createRetryInitialDelayMs } = {}) {
    super();
    this.logger = logger || console;
    this.streamClusterManager = streamClusterManager;
    this.options = Object.assign({}, DEFAULT_OPTIONS, {
      maxNodes,
      concurrency,
      createRetries,
      createRetryInitialDelayMs,
    });
    this.activeNodes = new Map(); // key: `${market}:${symbol}` -> { nodeId, market, symbol, rtmp, createdAt, meta }
    this.limit = pLimit(this.options.concurrency);
    this.creating = new Set(); // keys currently being created to avoid duplicates
  }

  _key(market, symbol) {
    return `${market.toString().toLowerCase()}:${symbol.toString().toUpperCase()}`;
  }

  activeNodeCount() {
    return this.activeNodes.size;
  }

  async _canCreateMore() {
    // Check both configured max and remote cluster capacity if available
    const localCount = this.activeNodeCount();
    if (localCount >= (this.options.maxNodes || DEFAULT_OPTIONS.maxNodes)) {
      return false;
    }
    if (this.streamClusterManager && typeof this.streamClusterManager.getNodeCount === 'function') {
      try {
        const remoteCount = await this.streamClusterManager.getNodeCount();
        if (remoteCount >= (this.options.maxNodes || DEFAULT_OPTIONS.maxNodes)) {
          return false;
        }
      } catch (err) {
        // If remote check fails, allow creation (optimistic), but log
        this.logger.warn({ err }, 'Failed to query streamClusterManager.getNodeCount, proceeding optimistically');
      }
    }
    return true;
  }

  async createNode(market, symbol, meta = {}) {
    const key = this._key(market, symbol);
    if (this.activeNodes.has(key)) {
      this.logger.debug({ key }, 'Node already exists — skipping create');
      return this.activeNodes.get(key);
    }
    if (this.creating.has(key)) {
      this.logger.debug({ key }, 'Creation already queued/in-progress — skipping duplicate create');
      return null;
    }

    // Ensure we don't exceed global limits
    const ok = await this._canCreateMore();
    if (!ok) {
      const msg = `Max nodes limit reached (${this.options.maxNodes}), cannot create node for ${key}`;
      this.logger.error(msg);
      throw new Error(msg);
    }

    // Enqueue creation with concurrency limit
    this.creating.add(key);
    const promise = this.limit(async () => {
      try {
        const created = await this._createNodeWithRetries({ market, symbol, meta });
        if (created) {
          this.activeNodes.set(key, created);
          this.emit('nodeStarted', created);
          this.logger.info({ created }, 'Node created and started');
        }
        return created;
      } finally {
        this.creating.delete(key);
      }
    });

    return promise;
  }

  async _createNodeWithRetries({ market, symbol, meta }) {
    // Retry create with exponential backoff
    const maxAttempts = this.options.createRetries || DEFAULT_OPTIONS.createRetries;
    let attempt = 0;
    let delay = this.options.createRetryInitialDelayMs || DEFAULT_OPTIONS.createRetryInitialDelayMs;

    while (++attempt <= maxAttempts) {
      try {
        this.logger.debug({ market, symbol, attempt }, 'Attempting to create stream node');
        const result = await this.streamClusterManager.createNode({ market, symbol, meta });
        // Expect result to include nodeId and rtmpUrl
        if (!result || !result.nodeId) {
          throw new Error('Invalid response from streamClusterManager.createNode');
        }
        return {
          nodeId: result.nodeId,
          market,
          symbol,
          rtmp: result.rtmpUrl || result.rtmp || null,
          createdAt: new Date(),
          meta: result.meta || {},
        };
      } catch (err) {
        this.logger.warn({ err, attempt, market, symbol }, 'createNode attempt failed');
        if (attempt >= maxAttempts) {
          this.logger.error({ err, market, symbol }, 'createNode exhausted retries');
          throw err;
        }
        // jittered exponential backoff
        const jitter = Math.floor(Math.random() * 100);
        await sleep(delay + jitter);
        delay *= 2;
      }
    }
    return null;
  }

  async destroyNode(market, symbol) {
    const key = this._key(market, symbol);
    const node = this.activeNodes.get(key);
    if (!node) {
      this.logger.debug({ key }, 'No active node to destroy');
      return null;
    }
    try {
      await this.streamClusterManager.destroyNode(node.nodeId);
      this.activeNodes.delete(key);
      this.emit('nodeStopped', node);
      this.logger.info({ node }, 'Node destroyed');
      return node;
    } catch (err) {
      this.logger.error({ err, node }, 'Failed to destroy node');
      throw err;
    }
  }

  async ensureNodesForMarket(market, symbols = []) {
    const promises = [];
    for (const s of symbols) {
      const key = this._key(market, s);
      if (!this.activeNodes.has(key)) {
        promises.push(this.createNode(market, s));
      }
    }
    return Promise.all(promises);
  }

  async destroyNodesForMarket(market) {
    // find keys for this market
    const keys = Array.from(this.activeNodes.keys()).filter((k) => k.startsWith(`${market}:`));
    const promises = keys.map((k) => {
      const [m, symbol] = k.split(':');
      return this.destroyNode(m, symbol);
    });
    return Promise.all(promises);
  }

  async destroyAllNodes() {
    const keys = Array.from(this.activeNodes.keys());
    const promises = keys.map((k) => {
      const [m, symbol] = k.split(':');
      return this.destroyNode(m, symbol);
    });
    return Promise.all(promises);
  }

  // Helper: get minimal view of active nodes
  getActiveNodes() {
    return Array.from(this.activeNodes.values()).map((n) => ({
      nodeId: n.nodeId,
      market: n.market,
      symbol: n.symbol,
      rtmp: n.rtmp,
      createdAt: n.createdAt,
    }));
  }
}

module.exports = BroadcastScheduler;

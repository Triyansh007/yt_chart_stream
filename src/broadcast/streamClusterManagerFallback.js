// src/broadcast/streamClusterManagerFallback.js
'use strict';

/**
 * A fallback StreamClusterManager used when the real manager is not wired.
 * This is a toy/mock implementation but uses async patterns and simulates delays.
 *
 * Replace in production by wiring the real StreamClusterManager with:
 *  - async createNode({market, symbol, meta}) => { nodeId, rtmpUrl, meta }
 *  - async destroyNode(nodeId)
 *  - async getNodeCount() => number
 */

const { randomUUID } = require('crypto');

class StreamClusterManagerFallback {
  constructor({ logger } = {}) {
    this.logger = logger || console;
    this.nodes = new Map();
  }

  async createNode({ market, symbol, meta = {} } = {}) {
    // Simulate variable creation time
    await new Promise((res) => setTimeout(res, 300 + Math.floor(Math.random() * 400)));
    const nodeId = randomUUID();
    const rtmpUrl = `rtmp://example.com/live/${nodeId}`;
    const node = { nodeId, market, symbol, rtmpUrl, meta, createdAt: new Date().toISOString() };
    this.nodes.set(nodeId, node);
    this.logger.info({ node }, 'Fallback created node');
    return node;
  }

  async destroyNode(nodeId) {
    await new Promise((res) => setTimeout(res, 100 + Math.floor(Math.random() * 200)));
    const node = this.nodes.get(nodeId);
    if (!node) {
      const err = new Error('node not found');
      this.logger.warn({ nodeId }, 'Fallback destroyNode: node not found');
      throw err;
    }
    this.nodes.delete(nodeId);
    this.logger.info({ nodeId }, 'Fallback destroyed node');
    return true;
  }

  async getNodeCount() {
    return this.nodes.size;
  }
}

module.exports = StreamClusterManagerFallback;

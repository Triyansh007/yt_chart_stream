// src/storage/RedisStore.js
'use strict';

const { createClient } = require('redis');

class RedisStore {
  constructor(options = {}) {
    const url = options.url || process.env.REDIS_URL || 'redis://127.0.0.1:6379';
    this.client = createClient({ url });
    this.client.on('error', (err) => console.error('RedisClient Error', err));
    this.client.connect().then(() => {
      console.info('Connected to Redis', url);
    }).catch((err) => {
      console.error('Redis connection error', err);
    });

    // Set keys
    this.keys = {
      marketsHash: 'broadcast:markets', // hash market -> 1/0
      marketSymbolsPrefix: (m) => `broadcast:market:${m}:symbols`, // set
      nodesSet: 'broadcast:active_nodes', // set of nodeIds
      nodeKeyPrefix: (id) => `broadcast:node:${id}`,
    };
  }

  // Market state (hash)
  async saveMarketState(market, enabled) {
    if (!market) throw new Error('market required');
    return this.client.hSet(this.keys.marketsHash, market, enabled ? '1' : '0');
  }

  async getMarketState(market) {
    if (!market) throw new Error('market required');
    const v = await this.client.hGet(this.keys.marketsHash, market);
    return v === '1';
  }

  // Symbols (sets)
  async saveSymbol(market, symbol) {
    if (!market || !symbol) throw new Error('market and symbol required');
    const key = this.keys.marketSymbolsPrefix(market);
    return this.client.sAdd(key, symbol);
  }

  async removeSymbol(market, symbol) {
    if (!market || !symbol) throw new Error('market and symbol required');
    const key = this.keys.marketSymbolsPrefix(market);
    return this.client.sRem(key, symbol);
  }

  async getSymbols(market) {
    if (!market) throw new Error('market required');
    const key = this.keys.marketSymbolsPrefix(market);
    const members = await this.client.sMembers(key);
    return members || [];
  }

  // Nodes: store node details in hash + set of ids
  async saveNode(nodeId, market, symbol, meta = {}) {
    if (!nodeId || !market || !symbol) throw new Error('nodeId, market, symbol required');
    const key = this.keys.nodeKeyPrefix(nodeId);
    const payload = Object.assign({ nodeId, market, symbol, savedAt: new Date().toISOString() }, meta);
    // HSET accepts object in node-redis v4 via hSet(key, obj)
    await this.client.hSet(key, payload);
    await this.client.sAdd(this.keys.nodesSet, nodeId);
    return true;
  }

  async removeNode(nodeId) {
    if (!nodeId) throw new Error('nodeId required');
    const key = this.keys.nodeKeyPrefix(nodeId);
    await this.client.del(key);
    await this.client.sRem(this.keys.nodesSet, nodeId);
    return true;
  }

  async getAllNodes() {
    const ids = await this.client.sMembers(this.keys.nodesSet) || [];
    const out = [];
    for (const id of ids) {
      const key = this.keys.nodeKeyPrefix(id);
      const map = await this.client.hGetAll(key);
      if (map && Object.keys(map).length > 0) {
        out.push(map);
      } else {
        // Stale entry: remove from set
        await this.client.sRem(this.keys.nodesSet, id);
      }
    }
    return out;
  }

  // Utility: clear all node entries (useful on restart to avoid stale nodes)
  async clearAllNodes() {
    const ids = await this.client.sMembers(this.keys.nodesSet) || [];
    const pipeline = this.client.multi();
    for (const id of ids) {
      pipeline.del(this.keys.nodeKeyPrefix(id));
      pipeline.sRem(this.keys.nodesSet, id);
    }
    await pipeline.exec();
    return true;
  }
}

module.exports = new RedisStore();

// src/cluster/nodeRegistry.js
'use strict';

const RedisStore = require('../storage/RedisStore');

/**
 * NodeRegistry
 * Stores node metadata and instance info in Redis
 */
class NodeRegistry {
  constructor({ redis = RedisStore, logger = console } = {}) {
    this.redis = redis.client;
    this.keys = {
      nodesSet: 'cluster:nodes', // set of nodeIds
      nodeKey: (id) => `cluster:node:${id}`,
      instancesSet: 'cluster:instances',
      instanceKey: (id) => `cluster:instance:${id}`,
    };
    this.logger = logger;
  }

  // node: { nodeId, market, symbol, instanceId, host, pid, rtmpUrl, status, createdAt, lastSeenAt }
  async saveNode(node) {
    if (!node || !node.nodeId) throw new Error('node.nodeId required');
    const key = this.keys.nodeKey(node.nodeId);
    // store flat JSON as hash
    const payload = {};
    Object.keys(node).forEach((k) => (payload[k] = node[k] == null ? '' : String(node[k])));
    await this.redis.hSet(key, payload);
    await this.redis.sAdd(this.keys.nodesSet, node.nodeId);
    return true;
  }

  async removeNode(nodeId) {
    const key = this.keys.nodeKey(nodeId);
    await this.redis.del(key);
    await this.redis.sRem(this.keys.nodesSet, nodeId);
    return true;
  }

  async getNode(nodeId) {
    const key = this.keys.nodeKey(nodeId);
    const map = await this.redis.hGetAll(key);
    if (!map || Object.keys(map).length === 0) return null;
    return map;
  }

  async getAllNodes() {
    const ids = await this.redis.sMembers(this.keys.nodesSet) || [];
    const out = [];
    for (const id of ids) {
      const map = await this.getNode(id);
      if (map) out.push(map);
      else await this.redis.sRem(this.keys.nodesSet, id);
    }
    return out;
  }

  // Instance registration
  async saveInstance({ instanceId, host, pid, capacity = 100, nodeCount = 0, lastSeenAt = new Date().toISOString() }) {
    if (!instanceId) throw new Error('instanceId required');
    const key = this.keys.instanceKey(instanceId);
    const payload = { instanceId, host: host || '', pid: pid ? String(pid) : '', capacity: String(capacity), nodeCount: String(nodeCount), lastSeenAt };
    await this.redis.hSet(key, payload);
    await this.redis.sAdd(this.keys.instancesSet, instanceId);
    return true;
  }

  async removeInstance(instanceId) {
    const key = this.keys.instanceKey(instanceId);
    await this.redis.del(key);
    await this.redis.sRem(this.keys.instancesSet, instanceId);
    return true;
  }

  async getInstances() {
    const ids = await this.redis.sMembers(this.keys.instancesSet) || [];
    const out = [];
    for (const id of ids) {
      const key = this.keys.instanceKey(id);
      const map = await this.redis.hGetAll(key);
      if (map && Object.keys(map).length) out.push(map);
      else await this.redis.sRem(this.keys.instancesSet, id);
    }
    return out;
  }

  async getNodeCountForInstance(instanceId) {
    const key = this.keys.instanceKey(instanceId);
    const map = await this.redis.hGetAll(key);
    if (!map || !map.nodeCount) return 0;
    return Number(map.nodeCount || 0);
  }

  async incrementNodeCount(instanceId, delta = 1) {
    const key = this.keys.instanceKey(instanceId);
    await this.redis.hIncrBy(key, 'nodeCount', delta);
  }

  async setLastSeen(instanceId) {
    const key = this.keys.instanceKey(instanceId);
    await this.redis.hSet(key, { lastSeenAt: new Date().toISOString() });
  }
}

module.exports = NodeRegistry;

// src/cluster/clusterMetrics.js
'use strict';

const NodeRegistry = require('./nodeRegistry');

class ClusterMetrics {
  constructor({ nodeRegistry = null, logger = console } = {}) {
    this.registry = nodeRegistry || new NodeRegistry();
    this.logger = logger;
  }

  async compute() {
    const nodes = await this.registry.getAllNodes();
    const instances = await this.registry.getInstances();

    const total = nodes.length;
    const perInstance = {};
    const perMarket = {};
    let failed = 0;

    for (const n of nodes) {
      const inst = n.instanceId || 'unknown';
      perInstance[inst] = (perInstance[inst] || 0) + 1;
      const market = (n.market || 'unknown').toString();
      perMarket[market] = (perMarket[market] || 0) + 1;
      if ((n.status || '').toLowerCase() === 'failed') failed++;
    }

    const instanceLoad = instances.map((i) => ({ instanceId: i.instanceId, capacity: Number(i.capacity || 0), nodeCount: Number(i.nodeCount || 0) }));

    return {
      totalNodes: total,
      activeNodes: total - failed,
      failedNodes: failed,
      perInstance,
      perMarket,
      instanceLoad,
    };
  }
}

module.exports = ClusterMetrics;

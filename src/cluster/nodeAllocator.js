// src/cluster/nodeAllocator.js
'use strict';

/**
 * nodeAllocator: chooses an instance to run a new node
 * Strategy: pick instance with available capacity and lowest utilization (nodeCount/capacity)
 */

const NodeRegistry = require('./nodeRegistry');

class NodeAllocator {
  constructor({ nodeRegistry = new NodeRegistry(), logger = console } = {}) {
    this.registry = nodeRegistry;
    this.logger = logger;
  }

  // instances: array of instance maps with capacity and nodeCount
  chooseInstanceForNode(instances, preferLocalInstanceId = null) {
    if (!instances || instances.length === 0) return null;

    // Map to normalized objects
    const parsed = instances.map((ins) => ({
      instanceId: ins.instanceId,
      capacity: Number(ins.capacity) || 100,
      nodeCount: Number(ins.nodeCount) || 0,
      lastSeenAt: ins.lastSeenAt,
    }));

    // Filter by available capacity
    const available = parsed.filter((p) => p.nodeCount < p.capacity);
    if (available.length === 0) return null;

    // If preferLocalInstanceId is provided and available, choose it
    if (preferLocalInstanceId) {
      const local = available.find((a) => a.instanceId === preferLocalInstanceId);
      if (local) return local.instanceId;
    }

    // Choose smallest utilization ratio
    available.sort((a, b) => (a.nodeCount / a.capacity) - (b.nodeCount / b.capacity));
    return available[0].instanceId;
  }
}

module.exports = NodeAllocator;

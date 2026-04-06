// src/cluster/nodeSharder.js
'use strict';

/**
 * nodeSharder
 * Simple sharder that provides a hint of distribution per market
 * It calculates target counts per market based on weights and total capacity
 */

class NodeSharder {
  constructor({ weights = null, logger = console } = {}) {
    // default equal weights
    this.weights = weights || { crypto: 1, forex: 1, mcx: 1, nse: 1 };
    this.logger = logger;
  }

  // compute target per-market counts given total capacity
  computeTargets(totalCapacity) {
    const totalWeight = Object.values(this.weights).reduce((a, b) => a + b, 0);
    const targets = {};
    for (const [m, w] of Object.entries(this.weights)) {
      targets[m] = Math.max(0, Math.floor((w / totalWeight) * totalCapacity));
    }
    return targets;
  }

  // simple function to decide if market's current count exceeds its target
  needsRebalance(currentPerMarket, totalCapacity) {
    const targets = this.computeTargets(totalCapacity);
    const deltas = {};
    for (const m of Object.keys(targets)) {
      deltas[m] = (targets[m] || 0) - (currentPerMarket[m] || 0);
    }
    return deltas; // positive means needs more nodes, negative means reduce
  }
}

module.exports = NodeSharder;

// src/cluster/index.js
'use strict';

const LeaderElector = require('./leaderElection');
const ClusterManager = require('./clusterManager');
const NodeRegistry = require('./nodeRegistry');
const RedisStore = require('../storage/RedisStore');
const { v4: uuidv4 } = require('uuid');

const logger = require('../utils/logger');

// Singleton holders
let leaderElector = null;
let clusterManager = null;
let nodeRegistry = null;
const instanceId = process.env.INSTANCE_ID || uuidv4();

async function startCluster(broadcastManager, scheduler) {
  nodeRegistry = new NodeRegistry({ logger });

  // Register instance metadata and heartbeat
  const host = process.env.HOSTNAME || process.env.HOST || 'localhost';
  const pid = process.pid;
  const capacity = Number(process.env.NODE_LIMIT || process.env.NODE_LIMIT_PER_INSTANCE || 100);
  await nodeRegistry.saveInstance({ instanceId, host, pid, capacity, nodeCount: 0 }).catch((e) => logger.warn({ e }, 'saveInstance failed'));

  // Leader election
  leaderElector = new LeaderElector({ instanceId, ttlMs: Number(process.env.LEADER_TTL_MS || 15000), renewIntervalMs: Number(process.env.LEADER_RENEW_MS || 5000), logger });
  await leaderElector.start();

  // Create clusterManager
  clusterManager = new ClusterManager({ instanceId, broadcastManager, scheduler, logger, nodeRegistry });

  leaderElector.on('acquired', async () => {
    logger.info({ instanceId }, 'this instance became leader');
    // leader should start cluster manager
    clusterManager.start();
    // Ensure broadcast desired state reconciled
    try {
      await broadcastManager.reconcile();
    } catch (e) {
      logger.warn({ e }, 'broadcastManager.reconcile failed on leadership acquisition');
    }
    // leader reconcile cluster as well
    try {
      await clusterManager.reconcile();
    } catch (e) {
      logger.warn({ e }, 'clusterManager.reconcile failed on leadership acquisition');
    }
  });

  leaderElector.on('lost', () => {
    logger.info({ instanceId }, 'leadership lost');
    try {
      clusterManager.stop();
    } catch (e) {
      logger.warn({ e }, 'clusterManager stop error');
    }
  });

  // Periodic instance heartbeat
  setInterval(() => nodeRegistry.setLastSeen(instanceId).catch((e) => logger.warn({ e }, 'setLastSeen failed')), Number(process.env.INSTANCE_HEARTBEAT_MS || 5000));

  return { leaderElector, clusterManager, nodeRegistry, instanceId };
}

module.exports = { startCluster, get leaderElector() { return leaderElector; }, get clusterManager() { return clusterManager; }, get nodeRegistry() { return nodeRegistry; }, get instanceId() { return instanceId; } };

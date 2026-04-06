// src/cluster/clusterManager.js
'use strict';

const EventEmitter = require('events');
const NodeRegistry = require('./nodeRegistry');
const NodeAllocator = require('./nodeAllocator');
const NodeSharder = require('./nodeSharder');
const ClusterMetrics = require('./clusterMetrics');
const RedisStore = require('../storage/RedisStore');
const { v4: uuidv4 } = require('uuid');

/**
 * ClusterManager
 * Leader-only orchestrator that converts desired state (from BroadcastManager) to actual distributed nodes
 */
class ClusterManager extends EventEmitter {
  constructor({ instanceId, broadcastManager, scheduler, logger = console, nodeRegistry = null } = {}) {
    super();
    if (!instanceId) throw new Error('instanceId required');
    this.instanceId = instanceId;
    this.broadcastManager = broadcastManager; // desired state source
    this.scheduler = scheduler; // local scheduler for creating/destroying nodes
    this.logger = logger;
    this.nodeRegistry = nodeRegistry || new NodeRegistry({ logger: this.logger });
    this.allocator = new NodeAllocator({ nodeRegistry: this.nodeRegistry, logger: this.logger });
    this.sharder = new NodeSharder({ logger: this.logger });
    this.metrics = new ClusterMetrics({ nodeRegistry: this.nodeRegistry, logger: this.logger });
    this.redis = RedisStore.client;

    this.commandQueuePrefix = 'cluster:commands:'; // per-instance list
    this.reconcileIntervalMs = Number(process.env.CLUSTER_RECONCILE_MS || 10000);
    this.running = false;
    this._reconcileTimer = null;
  }

  start() {
    this.running = true;
    // register this instance
    const host = process.env.HOSTNAME || process.env.HOST || 'localhost';
    const pid = process.pid;
    const capacity = Number(process.env.NODE_LIMIT || process.env.NODE_LIMIT_PER_INSTANCE || 100);
    this.nodeRegistry.saveInstance({ instanceId: this.instanceId, host, pid, capacity, nodeCount: 0 }).catch((e) => this.logger.warn({ e }, 'saveInstance failed'));

    // start polling own command queue
    this._processCommandsLoop();

    // periodic reconcile (leader only should call start())
    this._reconcileTimer = setInterval(() => this.reconcile().catch((e) => this.logger.error({ e }, 'reconcile error')), this.reconcileIntervalMs);
  }

  stop() {
    this.running = false;
    if (this._reconcileTimer) clearInterval(this._reconcileTimer);
  }

  async _pushCommand(instanceId, cmd) {
    const key = this.commandQueuePrefix + instanceId;
    await this.redis.lPush(key, JSON.stringify(cmd));
  }

  async _popCommandBlocking(instanceId, timeoutSec = 5) {
    const key = this.commandQueuePrefix + instanceId;
    try {
      const res = await this.redis.brPop(key, timeoutSec);
      if (!res) return null;
      // res is [key, value]
      const val = res.element || res[1] || null;
      if (!val) return null;
      return JSON.parse(val);
    } catch (e) {
      this.logger.debug({ e }, 'brPop error');
      return null;
    }
  }

  async _processCommandsLoop() {
    const instanceId = this.instanceId;
    (async () => {
      while (this.running) {
        try {
          const cmd = await this._popCommandBlocking(instanceId, 5);
          if (!cmd) continue;
          this.logger.info({ cmd }, 'processing local command');
          await this._executeCommand(cmd).catch((e) => this.logger.error({ e, cmd }, 'failed to execute command'));
        } catch (e) {
          this.logger.error({ e }, 'command loop error');
        }
      }
    })();
  }

  async _executeCommand(cmd) {
    const { type, payload } = cmd;
    if (type === 'create') {
      const { market, symbol, desiredNodeId } = payload;
      // ensure not duplicate
      const existing = await this.nodeRegistry.getNode(desiredNodeId);
      if (existing) {
        this.logger.warn({ desiredNodeId }, 'node already exists, skipping create');
        return existing;
      }
      // create locally via scheduler
      const created = await this.scheduler.createNode(market, symbol);
      if (created && created.nodeId) {
        // persist node metadata with instance assignment
        const nodeMeta = Object.assign({}, created, { instanceId: this.instanceId });
        await this.nodeRegistry.saveNode(nodeMeta);
        await this.nodeRegistry.incrementNodeCount(this.instanceId, 1);
        this.emit('nodeStarted', nodeMeta);
        return nodeMeta;
      }
    } else if (type === 'destroy') {
      const { nodeId } = payload;
      const node = await this.nodeRegistry.getNode(nodeId);
      if (!node) {
        this.logger.warn({ nodeId }, 'destroy requested but node not found');
        return null;
      }
      if (node.instanceId !== this.instanceId) {
        this.logger.warn({ nodeId }, 'destroy requested on wrong instance');
        return null;
      }
      await this.scheduler.destroyNode(node.market, node.symbol).catch((e) => this.logger.warn({ e }, 'scheduler.destroyNode failed'));
      await this.nodeRegistry.removeNode(nodeId);
      await this.nodeRegistry.incrementNodeCount(this.instanceId, -1);
      this.emit('nodeStopped', node);
      return true;
    }
    throw new Error('unknown cmd type');
  }

  async createNodeDistributed(market, symbol) {
    // Decide instance
    const instances = await this.nodeRegistry.getInstances();
    const target = this.allocator.chooseInstanceForNode(instances, process.env.INSTANCE_ID || this.instanceId);
    const desiredNodeId = uuidv4();
    const cmd = { type: 'create', payload: { market, symbol, desiredNodeId } };
    if (target === (process.env.INSTANCE_ID || this.instanceId)) {
      // create locally
      return await this._executeCommand(cmd);
    } else {
      // enqueue for target
      await this._pushCommand(target, cmd);
      this.logger.info({ target, market, symbol }, 'enqueued create command on target');
      return { enqueued: true, target, desiredNodeId };
    }
  }

  async destroyNodeDistributed(nodeId) {
    const node = await this.nodeRegistry.getNode(nodeId);
    if (!node) return false;
    const target = node.instanceId;
    const cmd = { type: 'destroy', payload: { nodeId } };
    if (target === (process.env.INSTANCE_ID || this.instanceId)) {
      return await this._executeCommand(cmd);
    } else {
      await this._pushCommand(target, cmd);
      return { enqueued: true, target };
    }
  }

  // Reconcile desired state (from BroadcastManager) with actual node registry
  async reconcile() {
    if (!this.broadcastManager) {
      this.logger.warn('no broadcastManager attached, skipping reconcile');
      return;
    }

    // Desired state
    const desired = this.broadcastManager.getState();
    // Actual nodes
    const actualNodes = await this.nodeRegistry.getAllNodes();

    // Build map market -> symbols desired
    const desiredMap = {};
    for (const [m, v] of Object.entries(desired)) {
      if (v && v.enabled && Array.isArray(v.symbols)) desiredMap[m] = new Set(v.symbols.map((s) => s.toString().toUpperCase()));
      else desiredMap[m] = new Set();
    }

    // Build actual map market->symbol->nodes
    const actualMap = {};
    for (const n of actualNodes) {
      const market = (n.market || '').toString();
      const symbol = (n.symbol || '').toString().toUpperCase();
      actualMap[market] = actualMap[market] || {};
      actualMap[market][symbol] = actualMap[market][symbol] || [];
      actualMap[market][symbol].push(n);
    }

    // For each desired pair, ensure at least 1 node exists
    for (const [market, symbolsSet] of Object.entries(desiredMap)) {
      for (const symbol of symbolsSet) {
        const existing = (actualMap[market] && actualMap[market][symbol]) || [];
        if (existing.length === 0) {
          // create node
          try {
            await this.createNodeDistributed(market, symbol);
          } catch (e) {
            this.logger.error({ e, market, symbol }, 'failed to create node on reconcile');
          }
        }
      }
      // Also if actual nodes exist but desired does not include symbol, destroy them
      const actualSymbols = actualMap[market] || {};
      for (const [symbol, nodes] of Object.entries(actualSymbols)) {
        if (!desiredMap[market].has(symbol)) {
          for (const node of nodes) {
            try {
              await this.destroyNodeDistributed(node.nodeId);
            } catch (e) {
              this.logger.error({ e, node }, 'failed to destroy undesired node');
            }
          }
        }
      }
    }

    this.logger.info('reconcile completed');
  }

  // Expose metrics
  async metrics() {
    return this.metrics.compute();
  }
}

module.exports = ClusterManager;

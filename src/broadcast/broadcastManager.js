// src/broadcast/broadcastManager.js
'use strict';

const EventEmitter = require('events');
const MarketController = require('./marketController');
const SymbolSelector = require('./symbolSelector');
const BroadcastScheduler = require('./broadcastScheduler');
const RedisStore = require('../storage/RedisStore');

/**
 * BroadcastManager
 * Central orchestrator that wires market controller, symbol selector and scheduler.
 * Emits events:
 *  - 'stateChanged' with current state
 */
class BroadcastManager extends EventEmitter {
  /**
   * options: { streamClusterManager, logger, maxNodes, concurrency }
   */
  constructor(options = {}) {
    super();
    this.logger = options.logger || console;
    this.streamClusterManager = options.streamClusterManager;
    this.maxNodes = options.maxNodes || 200; // safe default, but scheduler enforces practical limits
    this.concurrency = options.concurrency || 8; // concurrent node creation limit
    this.redis = options.redisStore || RedisStore;

    this.marketController = new MarketController({ logger: this.logger });
    this.symbolSelector = new SymbolSelector({ logger: this.logger });
    this.scheduler = new BroadcastScheduler({
      streamClusterManager: this.streamClusterManager,
      logger: this.logger,
      maxNodes: this.maxNodes,
      concurrency: this.concurrency,
    });

    // Wire events
    this.marketController.on('marketEnabled', (market) => {
      this.logger.info({ market }, 'market enabled');
      // Persist market state
      try {
        this.redis.saveMarketState(market, true).catch((e) => this.logger.warn({ e }, 'redis saveMarketState failed'));
      } catch (e) {
        this.logger.warn({ e }, 'redis saveMarketState threw');
      }

      // When market enabled, create nodes for currently selected symbols
      const symbols = this.symbolSelector.listSymbols(market);
      this.scheduler.ensureNodesForMarket(market, symbols).catch((err) => this.logger.error(err));
      this.emitState();
    });

    this.marketController.on('marketDisabled', (market) => {
      this.logger.info({ market }, 'market disabled');
      // Persist market state
      try {
        this.redis.saveMarketState(market, false).catch((e) => this.logger.warn({ e }, 'redis saveMarketState failed'));
      } catch (e) {
        this.logger.warn({ e }, 'redis saveMarketState threw');
      }

      this.scheduler.destroyNodesForMarket(market).catch((err) => this.logger.error(err));
      this.emitState();
    });

    this.symbolSelector.on('symbolAdded', ({ market, symbol }) => {
      this.logger.info({ market, symbol }, 'symbol added');
      // Persist symbol
      try {
        this.redis.saveSymbol(market, symbol).catch((e) => this.logger.warn({ e }, 'redis saveSymbol failed'));
      } catch (e) {
        this.logger.warn({ e }, 'redis saveSymbol threw');
      }

      if (this.marketController.isEnabled(market)) {
        this.scheduler.createNode(market, symbol).catch((err) => this.logger.error(err));
      }
      this.emitState();
    });

    this.symbolSelector.on('symbolRemoved', ({ market, symbol }) => {
      this.logger.info({ market, symbol }, 'symbol removed');
      // Persist removal
      try {
        this.redis.removeSymbol(market, symbol).catch((e) => this.logger.warn({ e }, 'redis removeSymbol failed'));
      } catch (e) {
        this.logger.warn({ e }, 'redis removeSymbol threw');
      }

      this.scheduler.destroyNode(market, symbol).catch((err) => this.logger.error(err));
      this.emitState();
    });

    // Track node lifecycle events from scheduler (optional)
    this.scheduler.on('nodeStarted', (info) => {
      this.logger.info({ info }, 'node started');
      // Persist node
      try {
        this.redis.saveNode(info.nodeId, info.market, info.symbol, { rtmp: info.rtmp }).catch((e) => this.logger.warn({ e }, 'redis saveNode failed'));
      } catch (e) {
        this.logger.warn({ e }, 'redis saveNode threw');
      }
      this.emitState();
    });
    this.scheduler.on('nodeStopped', (info) => {
      this.logger.info({ info }, 'node stopped');
      // Remove node from redis
      try {
        if (info && info.nodeId) this.redis.removeNode(info.nodeId).catch((e) => this.logger.warn({ e }, 'redis removeNode failed'));
      } catch (e) {
        this.logger.warn({ e }, 'redis removeNode threw');
      }
      this.emitState();
    });
  }

  // Market control methods
  async enableMarket(market) {
    return this.marketController.enableMarket(market);
  }
  async disableMarket(market) {
    return this.marketController.disableMarket(market);
  }
  isMarketEnabled(market) {
    return this.marketController.isEnabled(market);
  }

  // Symbol control methods
  async addSymbol(market, symbol) {
    return this.symbolSelector.addSymbol(market, symbol);
  }
  async removeSymbol(market, symbol) {
    return this.symbolSelector.removeSymbol(market, symbol);
  }
  listSymbols(market) {
    return this.symbolSelector.listSymbols(market);
  }

  // State exposure
  getState() {
    const markets = this.marketController.getAll();
    const symbols = this.symbolSelector.getAll();
    // Compose state object
    const state = {};
    for (const m of Object.keys(markets)) {
      state[m] = {
        enabled: markets[m],
        symbols: Array.from(symbols[m] || []),
      };
    }
    return state;
  }

  // Force start all nodes for enabled markets and their selected symbols
  async reconcile() {
    const state = this.getState();
    for (const [market, info] of Object.entries(state)) {
      if (info.enabled && info.symbols.length > 0) {
        await this.scheduler.ensureNodesForMarket(market, info.symbols);
      } else if (!info.enabled) {
        await this.scheduler.destroyNodesForMarket(market);
      }
    }
    this.emitState();
  }

  async stopAll() {
    await this.scheduler.destroyAllNodes();
    this.emitState();
  }

  // Load persisted market/symbol state from Redis and reconcile nodes
  async loadStateFromStore() {
    try {
      // Load market states
      const knownMarkets = Object.keys(this.marketController.getAll());
      for (const m of knownMarkets) {
        try {
          const enabled = await this.redis.getMarketState(m).catch(() => false);
          // Set internal state without emitting events
          this.marketController._markets[m] = !!enabled;
        } catch (e) {
          this.logger.warn({ e }, 'Failed to load market state from redis for ' + m);
        }
        // Load symbols for market
        try {
          const symbols = await this.redis.getSymbols(m).catch(() => []);
          this.symbolSelector._symbols[m] = new Set(symbols || []);
        } catch (e) {
          this.logger.warn({ e }, 'Failed to load symbols from redis for ' + m);
        }
      }

      // Clear persisted node entries to avoid stale node references and allow scheduler to recreate
      try {
        await this.redis.clearAllNodes();
      } catch (e) {
        this.logger.warn({ e }, 'Failed to clear persisted nodes from redis');
      }

      // Reconcile: create nodes for enabled markets & symbols
      await this.reconcile();

      this.logger.info('Broadcast state loaded from redis and reconciled');
      this.emitState();
    } catch (e) {
      this.logger.error({ e }, 'Failed to load state from store');
      throw e;
    }
  }

  emitState() {
    // Emit changed state for listeners and for HTTP GET
    const state = this.getState();
    this.emit('stateChanged', state);
  }
}

module.exports = BroadcastManager;

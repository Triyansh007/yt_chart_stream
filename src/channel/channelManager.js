// src/channel/channelManager.js
// ESM skeleton for ChannelManager

import EventEmitter from 'events';

/**
 * ChannelManager
 * Responsibilities:
 * - register channels
 * - assign symbols to channels
 * - enable / disable channels
 * - update channel configuration
 * - store configuration via ChannelStore
 * - integrate with ClusterManager, BroadcastManager, ContentEngine
 *
 * This module uses dependency injection for Redis and other services.
 */

export default class ChannelManager extends EventEmitter {
  /**
   * @param {Object} deps
   * @param {import('../channel/channelStore').default} deps.channelStore
   * @param {object} deps.clusterManager
   * @param {object} deps.broadcastManager
   * @param {object} deps.contentEngine
   * @param {object} deps.nodeRegistry
   * @param {object} deps.logger
   */
  constructor({ channelStore, clusterManager, broadcastManager, contentEngine, nodeRegistry, logger = console } = {}) {
    super();
    if (!channelStore) throw new Error('channelStore required');
    this.store = channelStore;
    this.clusterManager = clusterManager;
    this.broadcastManager = broadcastManager;
    this.contentEngine = contentEngine;
    this.nodeRegistry = nodeRegistry;
    this.logger = logger;
  }

  /**
   * Register a new channel and persist config
   * channel: { channelId, market, symbols, overlays, commentary, streamNode, youtubeStreamKey }
   */
  async registerChannel(channel) {
    if (!channel || !channel.channelId) throw new Error('channel.channelId required');
    await this.store.saveChannelConfig(channel);
    this.emit('channel:registered', channel);
    return channel;
  }

  async updateChannel(channelId, patch) {
    const existing = await this.store.getChannelConfig(channelId);
    if (!existing) throw new Error('channel not found');
    const updated = Object.assign({}, existing, patch);
    await this.store.saveChannelConfig(updated);
    this.emit('channel:updated', updated);
    return updated;
  }

  async deleteChannel(channelId) {
    const existing = await this.store.getChannelConfig(channelId);
    if (!existing) throw new Error('channel not found');
    // if active, stop first
    const active = await this.store.isActive(channelId);
    if (active) await this.stopChannel(channelId);
    await this.store.deleteChannelConfig(channelId);
    this.emit('channel:deleted', channelId);
    return true;
  }

  async listChannels() {
    return await this.store.listChannels();
  }

  async getChannel(channelId) {
    return await this.store.getChannelConfig(channelId);
  }

  /**
   * Start a channel: assign stream node, start chart engine, enable overlays/commentary
   */
  async startChannel(channelId) {
    const channel = await this.getChannel(channelId);
    if (!channel) throw new Error('channel not found');
    // 1. assign stream node if not present
    if (!channel.streamNode) {
      const assigned = await this._assignStreamNode(channel);
      if (assigned && assigned.nodeId) {
        channel.streamNode = assigned.nodeId;
      }
    }

    // 2. start chart engine / ensure broadcast node running
    try {
      // Ask BroadcastManager/ClusterManager to ensure node running
      if (this.clusterManager && typeof this.clusterManager.ensureNodeForChannel === 'function') {
        await this.clusterManager.ensureNodeForChannel(channel);
      } else if (this.broadcastManager && typeof this.broadcastManager.reconcile === 'function') {
        // fallback: trigger reconcile
        await this.broadcastManager.reconcile();
      }
    } catch (e) {
      this.logger.error({ err: e, channelId }, 'failed to start chart engine on node');
      throw e;
    }

    // 3. enable overlays/commentary via ContentEngine policies
    try {
      if (this.contentEngine && typeof this.contentEngine.enableForChannel === 'function') {
        await this.contentEngine.enableForChannel(channel.channelId, { overlays: channel.overlays, commentary: channel.commentary });
      }
    } catch (e) {
      this.logger.warn({ err: e, channelId }, 'failed to enable content features');
    }

    // 4. mark active
    await this.store.setActive(channelId, true);
    this.emit('channel:started', channelId);
    // persist any changed streamNode
    await this.store.saveChannelConfig(channel);
    return channel;
  }

  async stopChannel(channelId) {
    const channel = await this.getChannel(channelId);
    if (!channel) throw new Error('channel not found');

    // 1. disable overlays/commentary
    try {
      if (this.contentEngine && typeof this.contentEngine.disableForChannel === 'function') {
        await this.contentEngine.disableForChannel(channel.channelId);
      }
    } catch (e) {
      this.logger.warn({ err: e, channelId }, 'failed to disable content features');
    }

    // 2. instruct cluster/broadcast manager to stop node if appropriate
    try {
      if (this.clusterManager && typeof this.clusterManager.stopNodeForChannel === 'function') {
        await this.clusterManager.stopNodeForChannel(channel);
      }
    } catch (e) {
      this.logger.warn({ err: e, channelId }, 'failed to stop stream node for channel');
    }

    // 3. mark inactive
    await this.store.setActive(channelId, false);
    this.emit('channel:stopped', channelId);
    return true;
  }

  // Assign a stream node for the channel using ClusterManager allocation
  async _assignStreamNode(channel) {
    if (!this.clusterManager) throw new Error('clusterManager required for node assignment');
    // Strategy: ask clusterManager to allocate a node for market/symbols
    // clusterManager.createNodeDistributed(market, symbol) returns created or enqueued info
    const symbol = Array.isArray(channel.symbols) && channel.symbols.length ? channel.symbols[0] : null;
    if (!symbol) throw new Error('channel has no symbols to stream');

    try {
      const result = await this.clusterManager.createNodeDistributed(channel.market, symbol);
      // result may be created node meta or enqueued info. Normalize:
      if (result && result.nodeId) return result;
      // if enqueued, return placeholder
      return { nodeId: result && result.desiredNodeId ? result.desiredNodeId : null, enqueued: true, target: result && result.target };
    } catch (e) {
      this.logger.error({ err: e, channel }, 'node assignment failed');
      throw e;
    }
  }
}

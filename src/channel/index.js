// src/channel/index.js
// Channel subsystem bootstrap and singleton export

import ChannelStore from './channelStore.js';
import ChannelManager from './channelManager.js';
import createChannelRouter from './channelRoutes.js';

let _channelManager = null;

export async function startChannelSubsystem({ clusterManager, broadcastManager, contentEngine, nodeRegistry, logger = console, redisClient } = {}) {
  // Initialize channel store with redis client if provided
  const store = new ChannelStore({ redis: redisClient, logger });
  _channelManager = new ChannelManager({ channelStore: store, clusterManager, broadcastManager, contentEngine, nodeRegistry, logger });
  logger.info('Channel subsystem initialized');
  return { channelManager: _channelManager };
}

export function getChannelManager() {
  return _channelManager;
}

export function createRoutes(opts = {}) {
  if (!_channelManager) throw new Error('Channel subsystem not started');
  return createChannelRouter(Object.assign({ channelManager: _channelManager }, opts));
}

export default {
  startChannelSubsystem,
  getChannelManager,
  createRoutes,
};

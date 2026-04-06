// src/broadcast/index.js
'use strict';

const pino = require('pino');
const logger = pino({ level: process.env.LOG_LEVEL || 'info' });

const BroadcastManager = require('./broadcastManager');
const StreamClusterManagerFallback = require('./streamClusterManagerFallback');

let streamClusterManager = null;
try {
  // Try to use the real StreamClusterManager from the app
  // Adjust path if your real manager is located elsewhere
  const candidate = require('../stream/streamClusterManager');
  if (!candidate) throw new Error('no export');
  // If exported as a constructor/class
  if (typeof candidate === 'function') {
    streamClusterManager = new candidate({ logger });
  } else {
    streamClusterManager = candidate;
  }
  logger.info('Using real StreamClusterManager from ../stream/streamClusterManager');
} catch (err) {
  logger.warn('StreamClusterManager not found — using fallback. Ensure to wire the real manager for production.');
  streamClusterManager = new StreamClusterManagerFallback({ logger });
}

const broadcastManager = new BroadcastManager({ streamClusterManager, logger });

module.exports = { broadcastManager, logger };

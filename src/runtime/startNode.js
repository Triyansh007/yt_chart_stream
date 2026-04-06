#!/usr/bin/env node
// src/runtime/startNode.js
// Bootstrap script to start a NodeRuntime instance

import yargs from 'yargs';
import { hideBin } from 'yargs/helpers';
import NodeRuntime from './nodeRuntime.js';
import RedisStore from '../storage/RedisStore.js';

// Simple assetStore stub
const assetStore = {
  async storeBuffer(buf, opts = {}) {
    // In production, upload to S3 or move to persistent path and return URL
    return { url: `file:///tmp/${Date.now()}.png`, key: `tmp/${Date.now()}` };
  },
};

(async () => {
  const argv = yargs(hideBin(process.argv))
    .option('nodeId', { type: 'string', demandOption: true })
    .option('streamKey', { type: 'string', demandOption: false })
    .option('rtmpUrl', { type: 'string', demandOption: false, default: process.env.RTMP_URL || 'rtmp://example/live' })
    .help()
    .argv;

  const nodeId = argv.nodeId;
  const streamKey = argv.streamKey || process.env.STREAM_KEY || '';
  const rtmpUrl = argv.rtmpUrl;

  const runtime = new NodeRuntime({ nodeId, rtmpUrl, streamKey, deps: { redisClient: RedisStore.client, assetStore }, logger: console, config: {} });

  try {
    await runtime.init();
    console.log(`NodeRuntime for ${nodeId} started. Listening to commands on stream:commands:${nodeId}`);
  } catch (e) {
    console.error('Failed to start NodeRuntime', e);
    process.exit(1);
  }

  // Keep process alive
  process.stdin.resume();

  const shutdown = async () => {
    console.log('Shutting down node runtime...');
    try {
      await runtime.shutdown();
    } catch (e) {
      console.error('Error during shutdown', e);
    }
    process.exit(0);
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
})();

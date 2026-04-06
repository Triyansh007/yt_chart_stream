// src/workers/workerBootstrap.js
// ESM bootstrapper to start worker processes for content automation

/**
 * Responsibilities:
 * - Initialize Redis connection (via queueFactory)
 * - Create queues and schedulers
 * - Start overlay and commentary workers with configured concurrency
 * - Wire graceful shutdown and metrics hooks
 */

import queueFactory from '../queue/queueFactory.js';
import { startOverlayWorker } from './overlayWorkerProcess.js';
import { startCommentaryWorker } from './commentaryWorkerProcess.js';

export async function startWorkers({ config = {}, deps = {} } = {}) {
  const redisConnection = queueFactory.getConnection(config.redisUrl || process.env.REDIS_URL);

  // create queues
  const { overlayQueue, commentaryQueue } = queueFactory.createContentQueues(redisConnection);

  // instantiate workers with injected dependencies
  const overlayWorker = startOverlayWorker({
    connection: redisConnection,
    svgRenderer: deps.svgRenderer,
    assetStore: deps.assetStore,
    clusterManager: deps.clusterManager,
    nodeRegistry: deps.nodeRegistry,
    logger: deps.logger || console,
    concurrency: config.overlayConcurrency || Number(process.env.OVERLAY_WORKER_CONCURRENCY || 2),
    lockDuration: config.overlayLockMs || 60000,
  });

  const commentaryWorker = startCommentaryWorker({
    connection: redisConnection,
    aiClient: deps.aiClient,
    assetStore: deps.assetStore,
    contentAuditStore: deps.contentAuditStore,
    logger: deps.logger || console,
    concurrency: config.commentaryConcurrency || Number(process.env.COMMENTARY_WORKER_CONCURRENCY || 1),
    lockDuration: config.commentaryLockMs || 120000,
  });

  // Attach global shutdown
  const shutdown = async () => {
    try {
      console.info('Shutting down workers...');
      await overlayWorker.close();
      await commentaryWorker.close();
      // optional: close queue connections
      const conn = queueFactory.getConnection();
      await conn.quit();
      console.info('Workers shutdown complete');
      process.exit(0);
    } catch (e) {
      console.error('Error during shutdown', e);
      process.exit(1);
    }
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);

  return { overlayWorker, commentaryWorker };
}

export default { startWorkers };

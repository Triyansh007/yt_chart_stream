// src/workers/overlayWorkerProcess.js
// ESM worker process for overlay rendering jobs using BullMQ

/**
 * Responsibilities:
 * - Consume jobs from overlay:jobs queue
 * - Use SvgRenderer (or Puppeteer renderer) to render overlay assets
 * - Store resulting asset via AssetStore (S3/MinIO or local)
 * - Notify cluster nodes (via ClusterManager) to apply overlay
 * - Handle retries, backoff, timeouts, structured logging, metrics hooks
 */

import { createWorker, getOrCreateQueue } from '../queue/queueFactory.js';

export function startOverlayWorker({
  connection,
  svgRenderer,
  assetStore,
  clusterManager,
  nodeRegistry,
  logger = console,
  concurrency = 2,
  lockDuration = 60000,
} = {}) {
  const queueName = 'overlay:jobs';

  const processFn = async (job) => {
    const { id, name, data } = job;
    logger.info({ jobId: id, name }, 'overlay job started');

    // 1. Validate payload
    // Job payload expected to contain overlayType, payload, target (nodeId or channel)
    const payload = data.payload || {};
    const overlayType = data.overlayType || payload.overlayType;

    // 2. Choose renderer (svgRenderer for simple templates)
    let buffer = null;
    try {
      if (overlayType === 'alert_banner') {
        buffer = await svgRenderer.renderAlertBanner(payload);
      } else if (overlayType === 'ticker') {
        buffer = await svgRenderer.renderTickerMessage(payload);
      } else if (overlayType === 'watchlist_tile') {
        buffer = await svgRenderer.renderWatchlistTile(payload);
      } else {
        // unknown type - fallback to a simple banner
        buffer = await svgRenderer.renderAlertBanner(payload);
      }
    } catch (e) {
      logger.error({ err: e, jobId: id }, 'rendering failed');
      throw e; // allow BullMQ to handle retries/backoff
    }

    // 3. Store asset using AssetStore abstraction
    let assetMeta = null;
    try {
      // assetStore must implement storeBuffer(buffer, { contentType, keyPrefix })
      assetMeta = await assetStore.storeBuffer(buffer, { contentType: 'image/png', keyPrefix: 'overlays' });
      logger.info({ assetMeta, jobId: id }, 'overlay asset stored');
    } catch (e) {
      logger.error({ err: e, jobId: id }, 'asset storage failed');
      throw e;
    }

    // 4. Notify cluster/node to apply overlay
    try {
      // If job targets a specific nodeId, use clusterManager to enqueue apply command
      const targetNodeId = data.nodeId || payload.nodeId || null;
      const applyCmd = {
        cmd: 'apply_overlay',
        assetUrl: assetMeta.url,
        params: payload.params || {},
        ttlSec: payload.ttlSec || 30,
      };

      if (targetNodeId) {
        // If we have NodeRegistry, use it to find instance and enqueue a command
        const node = targetNodeId && nodeRegistry ? await nodeRegistry.getNode(targetNodeId) : null;
        if (node && node.instanceId) {
          // Enqueue command via ClusterManager (distribute correctly)
          await clusterManager.enqueueNodeCommand(node.instanceId, Object.assign({ nodeId: targetNodeId }, applyCmd));
          logger.info({ targetNodeId, jobId: id }, 'enqueued overlay apply command to cluster manager');
        } else {
          // no node registry or not found, attempt local apply via clusterManager
          await clusterManager.enqueueLocalApply(targetNodeId, applyCmd);
        }
      } else if (data.channelId) {
        // broadcast to channel (multiple nodes) - delegate to clusterManager to decide
        await clusterManager.applyOverlayToChannel(data.channelId, applyCmd);
      } else {
        // generic: publish content event so leader can decide
        await clusterManager.publishContentEvent({ type: 'overlay_ready', asset: assetMeta, jobId: id });
      }
    } catch (e) {
      logger.error({ err: e, jobId: id }, 'failed to notify cluster about overlay');
      throw e;
    }

    // 5. Return success payload
    return { ok: true, assetMeta };
  };

  // Create worker using queueFactory
  const worker = createWorker(queueName, processFn, { connection, concurrency, lockDuration });

  // Attach observability handlers
  worker.on('completed', (job) => {
    logger.info({ jobId: job.id }, 'overlay job completed');
  });
  worker.on('failed', (job, err) => {
    logger.error({ jobId: job.id, err }, 'overlay job failed');
  });

  return worker;
}

export default { startOverlayWorker };

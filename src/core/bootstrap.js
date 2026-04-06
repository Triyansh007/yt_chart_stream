//src/core/bootstrap.js
const logger = require("../utils/logger");
const { initDb } = require("../data/storage/db");
const cryptoService = require("../markets/crypto/crypto.service");
const { startAutoRecovery } = require("../stream/health/autoRecovery");

async function bootstrap() {
  initDb();

  await cryptoService.startCryptoModule({
    interval: process.env.CRYPTO_INTERVAL || "5m",
  });

  startAutoRecovery(Number(process.env.AUTO_RECOVERY_MS || 15000));

  // Start cluster control plane (leader election + cluster manager)
  let clusterState = null;
  try {
    const cluster = require("../cluster/index");
    const broadcastIndex = require("../broadcast/index");
    if (
      cluster &&
      typeof cluster.startCluster === "function" &&
      broadcastIndex &&
      broadcastIndex.broadcastManager
    ) {
      clusterState = await cluster.startCluster(
        broadcastIndex.broadcastManager,
        broadcastIndex.broadcastManager.scheduler,
      );
      logger.info("Cluster control plane started");

      // Start channel subsystem if available (dynamic import for ESM module)
      try {
        const channelModule = await import("../channel/index.js");
        if (
          channelModule &&
          typeof channelModule.startChannelSubsystem === "function"
        ) {
          await channelModule.startChannelSubsystem({
            clusterManager: clusterState.clusterManager,
            broadcastManager: broadcastIndex.broadcastManager,
            contentEngine: undefined, // TODO: inject contentEngine instance when available
            nodeRegistry: clusterState.nodeRegistry,
            logger,
            redisClient: require("../storage/RedisStore").client,
          });
          logger.info("Channel subsystem started");
        }
      } catch (e) {
        logger.warn({ e }, "Failed to start channel subsystem");
      }
    } else {
      logger.warn("Cluster start skipped, missing modules");
    }
  } catch (e) {
    logger.warn({ e }, "Failed to start cluster control plane");
  }

  logger.info("bootstrap completed");
}

module.exports = {
  bootstrap,
};

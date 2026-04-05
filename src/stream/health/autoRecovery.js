//src/stream/health/autoRecovery.js

const logger = require("../../utils/logger");
const streamService = require("../../services/streamControlService");
const youtubePublisher = require("../publishers/youtubePublisher");

let timer = null;

function inspectAndRecover() {
  const streamStatus = streamService.status();
  const encoderStatus = youtubePublisher.getYouTubeStreamStatus();

  if (!streamStatus.running) return;
  if (streamStatus.mode !== "live") return;

  if (!encoderStatus.running) {
    logger.warn(
      { streamStatus, encoderStatus },
      "Live stream encoder is down, restarting stream",
    );

    try {
      streamService.restart();
    } catch (err) {
      logger.error({ err }, "Auto recovery restart failed");
    }
  }
}

function startAutoRecovery(intervalMs = 15000) {
  if (timer) return { running: true, intervalMs };

  timer = setInterval(inspectAndRecover, intervalMs);

  return {
    running: true,
    intervalMs,
  };
}

function stopAutoRecovery() {
  if (timer) {
    clearInterval(timer);
    timer = null;
  }

  return { running: false };
}

module.exports = {
  startAutoRecovery,
  stopAutoRecovery,
  inspectAndRecover,
};

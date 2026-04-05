//src/stream/health/reconnectManager.js

function getBackoffDelay(attempt, baseDelayMs = 1000, maxDelayMs = 30000) {
  const delay = baseDelayMs * 2 ** Math.max(0, attempt);
  return Math.min(delay, maxDelayMs);
}

module.exports = {
  getBackoffDelay,
};

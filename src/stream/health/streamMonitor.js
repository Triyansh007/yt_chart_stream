//src/stream/health/streamMonitor.js

const metrics = require("./streamMetrics");

function getStreamHealth() {
  const s = metrics.snapshot();

  return {
    ok: s.running,
    ...s,
  };
}

module.exports = {
  getStreamHealth,
};

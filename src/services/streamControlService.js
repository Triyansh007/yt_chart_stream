//src/services/streamControlService.js

const orchestrator = require("../stream/pipeline/streamOrchestrator");

function start(payload) {
  return orchestrator.startStream(payload);
}

function stop() {
  return orchestrator.stopStream();
}

function status() {
  return orchestrator.status();
}

function update(payload) {
  return orchestrator.updateStreamConfig(payload);
}

function restart() {
  return orchestrator.restartStream();
}

function runtime() {
  return orchestrator.getRuntimeConfig();
}

module.exports = {
  start,
  stop,
  status,
  update,
  restart,
  runtime,
};

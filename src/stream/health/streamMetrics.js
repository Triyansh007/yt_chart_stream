//src/stream/health/streamMetrics.js

const state = {
  running: false,
  mode: "idle",
  framesProduced: 0,
  framesPublished: 0,
  lastFrameAt: null,
  lastError: null,
  startedAt: null,
  symbol: null,
  interval: null,
};

function update(partial) {
  Object.assign(state, partial);
}

function incProduced() {
  state.framesProduced += 1;
  state.lastFrameAt = new Date().toISOString();
}

function incPublished() {
  state.framesPublished += 1;
}

function error(message) {
  state.lastError = message;
}

function snapshot() {
  return { ...state };
}

module.exports = {
  update,
  incProduced,
  incPublished,
  error,
  snapshot,
};

//src/api/controllers/streamSession.controller.js

const sessionManager = require("../../stream/pipeline/sessionManager");

async function startSession(req, res, next) {
  try {
    const status = sessionManager.start(req.body || {});
    res.json({ ok: true, status });
  } catch (err) {
    next(err);
  }
}

async function stopSession(req, res, next) {
  try {
    sessionManager.stop();
    res.json({ ok: true, status: sessionManager.status() });
  } catch (err) {
    next(err);
  }
}

async function getSessionStatus(req, res, next) {
  try {
    res.json({ ok: true, status: sessionManager.status() });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  startSession,
  stopSession,
  getSessionStatus,
};

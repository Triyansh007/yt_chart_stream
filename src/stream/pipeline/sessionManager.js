//src/stream/pipeline/sessionManager.js

const session = require("./streamSession");

class SessionManager {
  getActive() {
    return session;
  }

  start(config) {
    return session.start(config);
  }

  stop() {
    session.stop();
  }

  status() {
    return session.status();
  }
}

module.exports = new SessionManager();

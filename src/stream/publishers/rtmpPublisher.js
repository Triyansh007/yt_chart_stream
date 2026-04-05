//src/stream/publishers/rtmpPublisher.js

const encoder = require("../encoder/ffmpegEncoder");

class RTMPPublisher {
  start(config = {}) {
    return encoder.start(config);
  }

  pushFrame(buffer) {
    return encoder.writeFrame(buffer);
  }

  stop() {
    encoder.stop();
  }

  status() {
    return encoder.status();
  }
}

module.exports = new RTMPPublisher();

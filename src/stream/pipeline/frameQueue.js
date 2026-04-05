//src/stream/pipeline/frameQueue.js

class FrameQueue {
  constructor(maxSize = 2) {
    this.maxSize = maxSize;
    this.queue = [];
  }

  push(item) {
    if (this.queue.length >= this.maxSize) {
      this.queue.shift();
    }
    this.queue.push(item);
  }

  shift() {
    return this.queue.shift();
  }

  size() {
    return this.queue.length;
  }

  clear() {
    this.queue = [];
  }
}

module.exports = FrameQueue;

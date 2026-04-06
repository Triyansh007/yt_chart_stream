//src/chart/engine/chartFactory.js

const ChartInstance = require("./chartInstance");

class ChartFactory {
  constructor() {
    this.instances = new Map();
  }

  getKey(def = {}) {
    const market = String(def.market || "crypto").toLowerCase();
    const symbol = String(def.symbol || "BTCUSDT").toUpperCase();
    const interval = String(def.interval || "5m");
    const width = Number(def.width || 960);
    const height = Number(def.height || 540);
    const theme = String(def.theme || "dark");
    return `${market}:${symbol}:${interval}:${width}x${height}:${theme}`;
  }

  getOrCreate(def = {}) {
    const key = this.getKey(def);
    if (!this.instances.has(key)) {
      this.instances.set(key, new ChartInstance(def));
    } else {
      this.instances.get(key).updateConfig(def);
    }
    return this.instances.get(key);
  }

  remove(key) {
    this.instances.delete(key);
  }

  clear() {
    this.instances.clear();
  }
}

module.exports = new ChartFactory();

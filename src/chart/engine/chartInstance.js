//src/chart/engine/chartInstance.js

const sharp = require("sharp");
const chartManager = require("./chartManager");

class ChartInstance {
  constructor({
    market = "crypto",
    symbol = "BTCUSDT",
    interval = "5m",
    theme = "dark",
    width = 960,
    height = 540,
    limit = 120,
    title = null,
  } = {}) {
    this.market = market;
    this.symbol = symbol;
    this.interval = interval;
    this.theme = theme;
    this.width = width;
    this.height = height;
    this.limit = limit;
    this.title = title || `${market.toUpperCase()} · ${symbol} · ${interval}`;
    this.lastRender = null;
    this.lastMeta = null;
  }

  get key() {
    return `${this.market}:${this.symbol}:${this.interval}:${this.width}x${this.height}:${this.theme}`;
  }

  updateConfig(next = {}) {
    Object.assign(this, next);
    if (next.title) this.title = next.title;
    return this;
  }

  async render() {
    const payload = {
      market: this.market,
      symbol: this.symbol,
      interval: this.interval,
      theme: this.theme,
      width: this.width,
      height: this.height,
      limit: this.limit,
      title: this.title,
    };

    let result;
    if (typeof chartManager.renderSvg === "function") {
      result = await chartManager.renderSvg(payload);
    } else if (typeof chartManager.render === "function") {
      result = await chartManager.render(payload);
    } else {
      throw new Error(
        "chartManager.renderSvg() or render() is not implemented",
      );
    }

    const svg = typeof result === "string" ? result : result?.svg;
    const meta = result?.meta || null;
    if (!svg) throw new Error("Chart renderer returned empty SVG");

    const pngBuffer = await sharp(Buffer.from(svg)).png().toBuffer();

    this.lastRender = { svg, pngBuffer };
    this.lastMeta = meta;

    return {
      key: this.key,
      market: this.market,
      symbol: this.symbol,
      interval: this.interval,
      theme: this.theme,
      width: this.width,
      height: this.height,
      title: this.title,
      svg,
      pngBuffer,
      meta,
    };
  }
}

module.exports = ChartInstance;

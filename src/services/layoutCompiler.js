//src/services/layoutCompiler.js

function assertPositiveInt(value, fallback) {
  const n = Number(value);
  return Number.isInteger(n) && n > 0 ? n : fallback;
}

function normalizeTile(tile = {}, index = 0) {
  return {
    id: tile.id || `tile-${index + 1}`,
    market: String(tile.market || "crypto").toLowerCase(),
    symbol: String(tile.symbol || "BTCUSDT").toUpperCase(),
    interval: String(tile.interval || "5m"),
    theme: String(tile.theme || "dark").toLowerCase(),
    title:
      tile.title ||
      `${String(tile.market || "crypto").toUpperCase()} · ${String(tile.symbol || "BTCUSDT").toUpperCase()}`,
    weight: Number(tile.weight || 1),
  };
}

function compileLayout(input = {}) {
  const width = assertPositiveInt(input.width, 1920);
  const height = assertPositiveInt(input.height, 1080);
  const cols = assertPositiveInt(input.cols, 2);
  const rows = assertPositiveInt(input.rows, 2);
  const gap = Number.isFinite(Number(input.gap)) ? Number(input.gap) : 16;

  const rawTiles =
    Array.isArray(input.tiles) && input.tiles.length
      ? input.tiles
      : [
          {
            market: input.market || "crypto",
            symbol: input.symbol || "BTCUSDT",
            interval: input.interval || "5m",
            theme: input.theme || "dark",
          },
        ];

  const maxTiles = cols * rows;
  const tiles = rawTiles.slice(0, maxTiles).map(normalizeTile);

  const keys = new Set();
  for (const tile of tiles) {
    const key = `${tile.market}:${tile.symbol}:${tile.interval}`;
    if (keys.has(key)) {
      throw new Error(`Duplicate tile definition detected: ${key}`);
    }
    keys.add(key);
  }

  return {
    id: input.id || `layout-${cols}x${rows}-${Date.now()}`,
    name: input.name || "untitled",
    width,
    height,
    cols,
    rows,
    gap,
    rotationEnabled: Boolean(input.rotationEnabled),
    rotationIntervalMs: assertPositiveInt(input.rotationIntervalMs, 15000),
    tiles,
  };
}

function getTileBounds(layout, index) {
  const { width, height, cols, rows, gap } = layout;
  const tileW = Math.floor((width - gap * (cols + 1)) / cols);
  const tileH = Math.floor((height - gap * (rows + 1)) / rows);

  const col = index % cols;
  const row = Math.floor(index / cols);

  return {
    x: gap + col * (tileW + gap),
    y: gap + row * (tileH + gap),
    width: tileW,
    height: tileH,
  };
}

module.exports = {
  compileLayout,
  getTileBounds,
};

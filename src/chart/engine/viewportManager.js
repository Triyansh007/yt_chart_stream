//src/chart/engine/viewportManager.js

function createViewport(candles) {
  if (!Array.isArray(candles) || candles.length === 0) {
    return {
      minPrice: 0,
      maxPrice: 1,
      minVolume: 0,
      maxVolume: 1,
      candleCount: 0,
    };
  }

  let minPrice = Number.POSITIVE_INFINITY;
  let maxPrice = Number.NEGATIVE_INFINITY;
  let minVolume = Number.POSITIVE_INFINITY;
  let maxVolume = Number.NEGATIVE_INFINITY;

  for (const c of candles) {
    minPrice = Math.min(minPrice, Number(c.low));
    maxPrice = Math.max(maxPrice, Number(c.high));
    minVolume = Math.min(minVolume, Number(c.volume || 0));
    maxVolume = Math.max(maxVolume, Number(c.volume || 0));
  }

  const pricePad = (maxPrice - minPrice) * 0.12 || 1;
  const volumePad = (maxVolume - minVolume) * 0.1 || 1;

  return {
    minPrice: minPrice - pricePad,
    maxPrice: maxPrice + pricePad,
    minVolume: Math.max(0, minVolume - volumePad),
    maxVolume: maxVolume + volumePad,
    candleCount: candles.length,
  };
}

function priceToY(price, viewport, area) {
  const range = viewport.maxPrice - viewport.minPrice || 1;
  const ratio = (price - viewport.minPrice) / range;
  return area.y + area.height - ratio * area.height;
}

function volumeToY(volume, viewport, area) {
  const range = viewport.maxVolume - viewport.minVolume || 1;
  const ratio = (volume - viewport.minVolume) / range;
  return area.y + area.height - ratio * area.height;
}

function indexToX(index, total, area) {
  if (total <= 1) return area.x + area.width / 2;
  return area.x + (index / (total - 1)) * area.width;
}

module.exports = {
  createViewport,
  priceToY,
  volumeToY,
  indexToX,
};

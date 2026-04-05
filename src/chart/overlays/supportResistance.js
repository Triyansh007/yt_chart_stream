//src/chart/overlays/supportResistance.js

function supportResistance(candles) {
  if (!Array.isArray(candles) || candles.length === 0) {
    return { support: null, resistance: null };
  }

  let support = Number.POSITIVE_INFINITY;
  let resistance = Number.NEGATIVE_INFINITY;

  for (const c of candles) {
    support = Math.min(support, Number(c.low));
    resistance = Math.max(resistance, Number(c.high));
  }

  return {
    support,
    resistance,
  };
}

module.exports = { supportResistance };

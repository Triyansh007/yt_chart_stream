//src/stream/scenes/tileComposer.js

const sharp = require("sharp");
const { getTileBounds } = require("../../services/layoutCompiler");

function escapeXml(text = "") {
  return String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function labelSvg({ width, title, subtitle, bg = "rgba(10,15,25,0.76)" } = {}) {
  return Buffer.from(`
    <svg width="${width}" height="44" viewBox="0 0 ${width} 44" xmlns="http://www.w3.org/2000/svg">
      <rect x="0" y="0" width="${width}" height="44" rx="10" fill="${bg}" />
      <text x="14" y="18" font-family="Inter, Arial, sans-serif" font-size="14" fill="#ffffff" font-weight="700">${escapeXml(title)}</text>
      ${subtitle ? `<text x="14" y="34" font-family="Inter, Arial, sans-serif" font-size="11" fill="#9fb0c8">${escapeXml(subtitle)}</text>` : ""}
    </svg>
  `);
}

async function composeFrame({ layout, tiles = [], bg = "#0b1020" } = {}) {
  const canvas = sharp({
    create: {
      width: layout.width,
      height: layout.height,
      channels: 4,
      background: bg,
    },
  });

  const composites = [];

  for (let i = 0; i < tiles.length; i += 1) {
    const tile = tiles[i];
    const bounds = getTileBounds(layout, i);

    composites.push({
      input: tile.pngBuffer,
      left: bounds.x,
      top: bounds.y,
    });

    composites.push({
      input: labelSvg({
        width: Math.min(bounds.width, 360),
        title: tile.title || `${tile.market.toUpperCase()} · ${tile.symbol}`,
        subtitle: `${tile.interval} · ${tile.market}`,
      }),
      left: bounds.x + 12,
      top: bounds.y + 12,
    });
  }

  return canvas.composite(composites).png().toBuffer();
}

module.exports = {
  composeFrame,
};

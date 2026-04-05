//src/chart/themes/darkTheme.js

const styles = require("./chartStyles");

module.exports = {
  name: "dark",
  ...styles,
  background: "#0b1220",
  panel: "#111827",
  panelAlt: "#0f172a",
  grid: "rgba(255,255,255,0.10)",
  text: "#e5e7eb",
  mutedText: "#9ca3af",
  bullish: "#22c55e",
  bearish: "#ef4444",
  accent: "#60a5fa",
  sma: "#f59e0b",
  ema: "#a78bfa",
  volumeBull: "rgba(34,197,94,0.55)",
  volumeBear: "rgba(239,68,68,0.55)",
  support: "#22c55e",
  resistance: "#ef4444",
  zoneFill: "rgba(96,165,250,0.08)",
};

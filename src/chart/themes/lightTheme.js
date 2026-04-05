//src/chart/themes/lightTheme.js

const styles = require("./chartStyles");

module.exports = {
  name: "light",
  ...styles,
  background: "#ffffff",
  panel: "#f8fafc",
  panelAlt: "#eef2f7",
  grid: "rgba(15,23,42,0.12)",
  text: "#0f172a",
  mutedText: "#475569",
  bullish: "#16a34a",
  bearish: "#dc2626",
  accent: "#2563eb",
  sma: "#d97706",
  ema: "#7c3aed",
  volumeBull: "rgba(22,163,74,0.50)",
  volumeBear: "rgba(220,38,38,0.50)",
  support: "#16a34a",
  resistance: "#dc2626",
  zoneFill: "rgba(37,99,235,0.07)",
};

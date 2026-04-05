//src/chart/renderers/annotationRenderer.js

function renderAnnotations({ symbol, interval, lastCandle, layout, theme }) {
  if (!lastCandle) return "";

  const lastClose = Number(lastCandle.close).toFixed(2);
  const lastOpen = Number(lastCandle.open);
  const lastCloseNum = Number(lastCandle.close);
  const change =
    lastOpen === 0 ? 0 : ((lastCloseNum - lastOpen) / lastOpen) * 100;
  const changeText = `${change >= 0 ? "+" : ""}${change.toFixed(2)}%`;

  return `
    <text x="${layout.padding}" y="28" fill="${theme.text}" font-size="20" font-weight="700" font-family="${theme.fontFamily}">
      ${symbol} • ${interval}
    </text>
    <text x="${layout.padding}" y="50" fill="${theme.mutedText}" font-size="12" font-family="${theme.fontFamily}">
      Last: ${lastClose} • ${changeText}
    </text>
  `;
}

module.exports = { renderAnnotations };

//src/chart/engine/layoutManager.js

function createLayout(width, height, theme) {
  const padding = theme.padding;
  const headerHeight = theme.headerHeight;
  const footerHeight = theme.footerHeight;
  const volumeHeight = Math.max(110, Math.round(height * 0.22));

  const plot = {
    x: padding,
    y: headerHeight,
    width: width - padding * 2,
    height: height - headerHeight - footerHeight - volumeHeight - padding
  };

  const volume = {
    x: padding,
    y: plot.y + plot.height + Math.round(padding / 2),
    width: plot.width,
    height: volumeHeight
  };

  return {
    width,
    height,
    padding,
    headerHeight,
    footerHeight,
    plot,
    volume
  };
}

module.exports = { createLayout };
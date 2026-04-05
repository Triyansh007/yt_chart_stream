//src/services/layoutService.js

const DEFAULT_LAYOUTS = {
  single: {
    scene: "single",
    symbolCount: 1,
    width: 1920,
    height: 1080,
    fps: 1,
    theme: "dark",
    chartWidth: 1920,
    chartHeight: 1080,
  },
  multi: {
    scene: "multi",
    symbolCount: 4,
    width: 1920,
    height: 1080,
    fps: 1,
    theme: "dark",
    gridCols: 2,
    gridRows: 2,
  },
  watchlist: {
    scene: "watchlist",
    symbolCount: 10,
    width: 1920,
    height: 1080,
    fps: 1,
    theme: "dark",
  },
  overview: {
    scene: "overview",
    symbolCount: 10,
    width: 1920,
    height: 1080,
    fps: 1,
    theme: "dark",
  },
};

function getLayoutPreset(scene = "single") {
  return DEFAULT_LAYOUTS[String(scene).toLowerCase()] || DEFAULT_LAYOUTS.single;
}

function mergeLayout(scene, overrides = {}) {
  return {
    ...getLayoutPreset(scene),
    ...overrides,
    scene: String(scene).toLowerCase(),
  };
}

module.exports = {
  getLayoutPreset,
  mergeLayout,
};

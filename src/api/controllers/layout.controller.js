//src/api/controllers/layout.controller.js

const layoutRepo = require("../../data/storage/layoutPresetRepository");
const sessionManager = require("../../stream/pipeline/sessionManager");
const { compileLayout } = require("../../services/layoutCompiler");

async function listLayouts(req, res, next) {
  try {
    const presets = await layoutRepo.list();
    res.json({ ok: true, presets });
  } catch (err) {
    next(err);
  }
}

async function saveLayout(req, res, next) {
  try {
    const layout = compileLayout(req.body?.layout || req.body || {});
    const saved = await layoutRepo.upsert({
      name: req.body?.name || layout.name || "default",
      layout,
    });
    res.json({ ok: true, preset: saved });
  } catch (err) {
    next(err);
  }
}

async function loadLayout(req, res, next) {
  try {
    const { name } = req.params;
    const preset = await layoutRepo.findByName(name);
    if (!preset) {
      return res
        .status(404)
        .json({ ok: false, error: "Layout preset not found" });
    }
    sessionManager.getActive().setLayout(preset.layout);
    res.json({ ok: true, preset });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  listLayouts,
  saveLayout,
  loadLayout,
};

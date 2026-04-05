//src/api/controllers/presets.controller.js

const presets = require("../../data/storage/presetRepository");

async function list(req, res, next) {
  try {
    res.json({ ok: true, data: presets.listPresets() });
  } catch (err) {
    next(err);
  }
}

async function getOne(req, res, next) {
  try {
    const { name } = req.params;
    const data = presets.getPreset(name);

    if (!data) {
      return res.status(404).json({ ok: false, message: "Preset not found" });
    }

    res.json({ ok: true, data });
  } catch (err) {
    next(err);
  }
}

async function save(req, res, next) {
  try {
    const { name, payload } = req.body;

    if (!name) {
      return res.status(400).json({ ok: false, message: "name is required" });
    }

    const data = presets.savePreset(name, payload || {});
    res.json({ ok: true, data });
  } catch (err) {
    next(err);
  }
}

async function remove(req, res, next) {
  try {
    const { name } = req.params;
    const deleted = presets.deletePreset(name);

    res.json({
      ok: true,
      deleted,
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  list,
  getOne,
  save,
  remove,
};

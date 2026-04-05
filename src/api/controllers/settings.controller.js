//src/api/controllers/settings.controller.js

const {
  setSetting,
  getSetting,
  getSettings,
} = require("../../data/storage/settingsRepository");

async function list(req, res, next) {
  try {
    res.json({
      ok: true,
      data: getSettings(),
    });
  } catch (err) {
    next(err);
  }
}

async function getOne(req, res, next) {
  try {
    const { key } = req.params;
    const value = getSetting(key, null);

    res.json({
      ok: true,
      data: { key, value },
    });
  } catch (err) {
    next(err);
  }
}

async function setOne(req, res, next) {
  try {
    const { key } = req.params;
    const { value } = req.body;

    setSetting(key, value);

    res.json({
      ok: true,
      data: { key, value },
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  list,
  getOne,
  setOne,
};

//src/data/storage/streamStateRepository.js

const { setSetting, getSetting, getSettings } = require("./settingsRepository");

const PREFIX = "stream.";

function setStreamState(key, value) {
  return setSetting(`${PREFIX}${key}`, value);
}

function getStreamState(key, fallback = null) {
  return getSetting(`${PREFIX}${key}`, fallback);
}

function getAllStreamState() {
  return getSettings(PREFIX);
}

module.exports = {
  setStreamState,
  getStreamState,
  getAllStreamState,
};

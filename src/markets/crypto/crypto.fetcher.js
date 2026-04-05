//src/markets/crypto/crypto.fetcher.js
const axios = require("axios");
const config = require("./crypto.config");

async function fetchUiKlines({
  symbol,
  interval = config.defaultInterval,
  limit = config.bootstrapLimit,
  startTime,
  endTime,
}) {
  const { data } = await axios.get(`${config.restBaseUrl}/api/v3/uiKlines`, {
    params: {
      symbol,
      interval,
      limit,
      ...(startTime ? { startTime } : {}),
      ...(endTime ? { endTime } : {}),
    },
    timeout: 15000,
  });

  return data;
}

module.exports = {
  fetchUiKlines,
};

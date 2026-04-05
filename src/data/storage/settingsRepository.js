//src/data/storage/settingsRepository.js

const { getDb } = require("./db");

function setSetting(key, value) {
  const db = getDb();
  db.prepare(
    `
    INSERT INTO system_state (key, value, updatedAt)
    VALUES (?, ?, CURRENT_TIMESTAMP)
    ON CONFLICT(key) DO UPDATE SET
      value = excluded.value,
      updatedAt = CURRENT_TIMESTAMP
  `,
  ).run(String(key), JSON.stringify(value));
}

function getSetting(key, fallback = null) {
  const db = getDb();
  const row = db
    .prepare(
      `
    SELECT value
    FROM system_state
    WHERE key = ?
  `,
    )
    .get(String(key));

  if (!row) return fallback;

  try {
    return JSON.parse(row.value);
  } catch {
    return row.value;
  }
}

function getSettings(prefix = "") {
  const db = getDb();
  const rows = prefix
    ? db
        .prepare(
          `
        SELECT key, value, updatedAt
        FROM system_state
        WHERE key LIKE ?
        ORDER BY key ASC
      `,
        )
        .all(`${prefix}%`)
    : db
        .prepare(
          `
        SELECT key, value, updatedAt
        FROM system_state
        ORDER BY key ASC
      `,
        )
        .all();

  return rows.map((row) => {
    let parsed = row.value;
    try {
      parsed = JSON.parse(row.value);
    } catch {}
    return {
      key: row.key,
      value: parsed,
      updatedAt: row.updatedAt,
    };
  });
}

module.exports = {
  setSetting,
  getSetting,
  getSettings,
};

//src/data/storage/presetRepository.js

const { getDb } = require("./db");

function savePreset(name, payload) {
  const db = getDb();
  const normalizedName = String(name).trim().toLowerCase();

  db.prepare(
    `
    INSERT INTO stream_presets (name, payload, updatedAt)
    VALUES (?, ?, CURRENT_TIMESTAMP)
    ON CONFLICT(name) DO UPDATE SET
      payload = excluded.payload,
      updatedAt = CURRENT_TIMESTAMP
  `,
  ).run(normalizedName, JSON.stringify(payload));

  return getPreset(normalizedName);
}

function getPreset(name) {
  const db = getDb();
  const normalizedName = String(name).trim().toLowerCase();

  const row = db
    .prepare(
      `
    SELECT name, payload, createdAt, updatedAt
    FROM stream_presets
    WHERE name = ?
  `,
    )
    .get(normalizedName);

  if (!row) return null;

  return {
    name: row.name,
    payload: JSON.parse(row.payload),
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

function listPresets() {
  const db = getDb();
  const rows = db
    .prepare(
      `
    SELECT name, payload, createdAt, updatedAt
    FROM stream_presets
    ORDER BY updatedAt DESC
  `,
    )
    .all();

  return rows.map((row) => ({
    name: row.name,
    payload: JSON.parse(row.payload),
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  }));
}

function deletePreset(name) {
  const db = getDb();
  const normalizedName = String(name).trim().toLowerCase();
  const result = db
    .prepare(
      `
    DELETE FROM stream_presets
    WHERE name = ?
  `,
    )
    .run(normalizedName);

  return result.changes > 0;
}

module.exports = {
  savePreset,
  getPreset,
  listPresets,
  deletePreset,
};

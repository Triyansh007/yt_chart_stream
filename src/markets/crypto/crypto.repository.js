//src/markets/crypto/crypto.repository.js
const { getDb } = require("../../data/storage/db");
const {
  upsertCandles,
  getCandles,
  getLatestCandle,
} = require("../../data/storage/candleRepository");

function seedSymbols(symbols) {
  const db = getDb();
  const stmt = db.prepare(`
    INSERT OR IGNORE INTO crypto_symbols (symbol, enabled)
    VALUES (?, 1)
  `);

  const tx = db.transaction((items) => {
    for (const symbol of items) {
      stmt.run(String(symbol).toUpperCase());
    }
  });

  tx(symbols);
}

function getSymbols({ enabledOnly = false } = {}) {
  const db = getDb();

  const sql = enabledOnly
    ? `SELECT symbol, enabled, createdAt, updatedAt FROM crypto_symbols WHERE enabled = 1 ORDER BY symbol ASC`
    : `SELECT symbol, enabled, createdAt, updatedAt FROM crypto_symbols ORDER BY symbol ASC`;

  return db.prepare(sql).all();
}

function setSymbolEnabled(symbol, enabled) {
  const db = getDb();
  db.prepare(
    `
    INSERT INTO crypto_symbols (symbol, enabled, updatedAt)
    VALUES (?, ?, CURRENT_TIMESTAMP)
    ON CONFLICT(symbol) DO UPDATE SET
      enabled = excluded.enabled,
      updatedAt = CURRENT_TIMESTAMP
  `,
  ).run(String(symbol).toUpperCase(), enabled ? 1 : 0);
}

function setState(key, value) {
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

function getState(key) {
  const db = getDb();
  const row = db
    .prepare(
      `
    SELECT key, value, updatedAt
    FROM system_state
    WHERE key = ?
  `,
    )
    .get(String(key));

  if (!row) return null;

  try {
    return JSON.parse(row.value);
  } catch {
    return row.value;
  }
}

module.exports = {
  seedSymbols,
  getSymbols,
  setSymbolEnabled,
  upsertCandles,
  getCandles,
  getLatestCandle,
  setState,
  getState,
};

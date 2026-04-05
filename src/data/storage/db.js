//src/data/storage/db.js
const Database = require("better-sqlite3");
const fs = require("node:fs");
const path = require("node:path");
const logger = require("../../utils/logger");

let dbInstance = null;

function initDb() {
  const dbPath = process.env.DB_PATH || "./storage/postgres/yt_chart_system.db";
  const dir = path.dirname(dbPath);

  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  dbInstance = new Database(dbPath);
  dbInstance.pragma("journal_mode = WAL");
  dbInstance.pragma("synchronous = NORMAL");

  dbInstance.exec(`
    CREATE TABLE IF NOT EXISTS crypto_symbols (
      symbol TEXT PRIMARY KEY,
      enabled INTEGER NOT NULL DEFAULT 1,
      createdAt TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updatedAt TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS crypto_candles (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      symbol TEXT NOT NULL,
      interval TEXT NOT NULL,
      openTime INTEGER NOT NULL,
      closeTime INTEGER NOT NULL,
      open REAL NOT NULL,
      high REAL NOT NULL,
      low REAL NOT NULL,
      close REAL NOT NULL,
      volume REAL NOT NULL,
      quoteVolume REAL DEFAULT 0,
      trades INTEGER DEFAULT 0,
      takerBuyBaseVolume REAL DEFAULT 0,
      takerBuyQuoteVolume REAL DEFAULT 0,
      isFinal INTEGER NOT NULL DEFAULT 1,
      eventTime INTEGER DEFAULT 0,
      source TEXT DEFAULT 'rest',
      createdAt TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updatedAt TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(symbol, interval, openTime)
    );

    CREATE TABLE IF NOT EXISTS stream_presets (
  name TEXT PRIMARY KEY,
  payload TEXT NOT NULL,
  createdAt TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updatedAt TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
  `);

  logger.info({ dbPath }, "Database initialized");
  return dbInstance;
}

function getDb() {
  if (!dbInstance) {
    throw new Error("Database is not initialized");
  }
  return dbInstance;
}

function closeDb() {
  if (dbInstance) {
    dbInstance.close();
    dbInstance = null;
  }
}

module.exports = {
  initDb,
  getDb,
  closeDb,
};

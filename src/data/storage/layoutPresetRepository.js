//src/data/storage/layoutPresetRepository.js

const fs = require("fs/promises");
const path = require("path");

const FILE_PATH = path.join(
  process.cwd(),
  "sec",
  "storage",
  "layout-presets.json",
);

async function ensureFile() {
  try {
    await fs.access(FILE_PATH);
  } catch {
    await fs.mkdir(path.dirname(FILE_PATH), { recursive: true });
    await fs.writeFile(
      FILE_PATH,
      JSON.stringify({ presets: [] }, null, 2),
      "utf8",
    );
  }
}

async function readDb() {
  await ensureFile();
  const raw = await fs.readFile(FILE_PATH, "utf8");
  return JSON.parse(raw || '{"presets":[]}');
}

async function writeDb(db) {
  await ensureFile();
  await fs.writeFile(FILE_PATH, JSON.stringify(db, null, 2), "utf8");
}

async function list() {
  const db = await readDb();
  return db.presets || [];
}

async function findByName(name) {
  const presets = await list();
  return presets.find((p) => p.name === name) || null;
}

async function upsert(preset) {
  if (!preset || !preset.name) throw new Error("Preset name is required");

  const db = await readDb();
  db.presets = db.presets || [];

  const next = {
    id: preset.id || `preset-${Date.now()}`,
    name: preset.name,
    layout: preset.layout,
    createdAt: preset.createdAt || new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  const idx = db.presets.findIndex((p) => p.name === next.name);
  if (idx >= 0) db.presets[idx] = { ...db.presets[idx], ...next };
  else db.presets.push(next);

  await writeDb(db);
  return next;
}

async function remove(name) {
  const db = await readDb();
  db.presets = (db.presets || []).filter((p) => p.name !== name);
  await writeDb(db);
  return true;
}

module.exports = {
  list,
  findByName,
  upsert,
  remove,
};

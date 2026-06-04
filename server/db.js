// Uses Node's built-in SQLite (node:sqlite) — no native compilation needed.
// Requires Node >= 22.5 run with the --experimental-sqlite flag (see package.json).
import { DatabaseSync } from "node:sqlite";
import { fileURLToPath } from "url";
import path from "path";
import fs from "fs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
// DATA_DIR lets you store the DB outside the app folder (e.g. /var/lib/gym).
const dataDir = process.env.DATA_DIR || path.join(__dirname, "data");
if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });

const db = new DatabaseSync(path.join(dataDir, "gym.db"));
// WAL improves concurrency but isn't supported on some network/FUSE mounts;
// fall back silently to the default journal mode if it's rejected.
try {
  db.exec("PRAGMA journal_mode = WAL");
} catch {
  /* keep default rollback journal */
}
db.exec("PRAGMA foreign_keys = ON");

db.exec(`
  CREATE TABLE IF NOT EXISTS friends (
    id    INTEGER PRIMARY KEY AUTOINCREMENT,
    name  TEXT NOT NULL UNIQUE,
    password TEXT NOT NULL DEFAULT '',  -- hashed; '' means "not set yet" (claim on first login)
    is_admin INTEGER NOT NULL DEFAULT 0,-- exactly one account should have this = 1
    stars INTEGER NOT NULL DEFAULT 5,   -- admin rating, default full stars
    feedback TEXT NOT NULL DEFAULT '',  -- admin feedback text
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS exercises (
    id       INTEGER PRIMARY KEY AUTOINCREMENT,
    name     TEXT NOT NULL,
    category TEXT NOT NULL,            -- Arms, Legs, Back, Chest, Shoulders, Core, Cardio
    type     TEXT NOT NULL DEFAULT 'strength', -- strength | cardio
    custom   INTEGER NOT NULL DEFAULT 0,
    UNIQUE(name, category)
  );

  CREATE TABLE IF NOT EXISTS workouts (
    id        INTEGER PRIMARY KEY AUTOINCREMENT,
    friend_id INTEGER NOT NULL,
    date      TEXT NOT NULL,           -- YYYY-MM-DD
    notes     TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (friend_id) REFERENCES friends(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS entries (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    workout_id  INTEGER NOT NULL,
    exercise    TEXT NOT NULL,
    category    TEXT NOT NULL,
    type        TEXT NOT NULL DEFAULT 'strength',
    sets        INTEGER NOT NULL DEFAULT 0,
    reps        INTEGER NOT NULL DEFAULT 0,
    weight_kg   REAL NOT NULL DEFAULT 0,
    duration_min REAL NOT NULL DEFAULT 0,
    distance_km  REAL NOT NULL DEFAULT 0,
    FOREIGN KEY (workout_id) REFERENCES workouts(id) ON DELETE CASCADE
  );
`);

// --- Lightweight migration for databases created before accounts existed ---
// Adds the password / is_admin columns to an existing friends table if missing.
{
  const cols = db.prepare("PRAGMA table_info(friends)").all().map((c) => c.name);
  if (!cols.includes("password")) {
    db.exec("ALTER TABLE friends ADD COLUMN password TEXT NOT NULL DEFAULT ''");
  }
  if (!cols.includes("is_admin")) {
    db.exec("ALTER TABLE friends ADD COLUMN is_admin INTEGER NOT NULL DEFAULT 0");
  }
}

// node:sqlite has no db.transaction() helper; provide a tiny wrapper.
export function tx(fn) {
  db.exec("BEGIN");
  try {
    const result = fn();
    db.exec("COMMIT");
    return result;
  } catch (e) {
    db.exec("ROLLBACK");
    throw e;
  }
}

export default db;

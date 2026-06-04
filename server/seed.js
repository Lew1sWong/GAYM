// Seeds the default exercise list + a single admin account (idempotent).
// Run automatically on server start.
import db, { tx } from "./db.js";
import { hashPassword } from "./passwords.js";

// The one admin account. Override with env vars before first run if you like.
const ADMIN_NAME = (process.env.ADMIN_NAME || "Coach").trim();
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "gymboss";

// Creates exactly one admin if none exists yet. Never demotes/changes an
// existing admin, so it's safe to run on every startup.
export function seedAdmin() {
  const existing = db.prepare("SELECT id FROM friends WHERE is_admin = 1 LIMIT 1").get();
  if (existing) return null;

  const hashed = hashPassword(ADMIN_PASSWORD);
  // If a friend already exists with the admin name, promote them; otherwise create.
  const byName = db.prepare("SELECT id FROM friends WHERE lower(name) = lower(?)").get(ADMIN_NAME);
  if (byName) {
    db.prepare("UPDATE friends SET is_admin = 1, password = ? WHERE id = ?").run(hashed, byName.id);
    return { name: ADMIN_NAME, created: false };
  }
  db.prepare("INSERT INTO friends (name, password, is_admin) VALUES (?, ?, 1)").run(ADMIN_NAME, hashed);
  return { name: ADMIN_NAME, password: ADMIN_PASSWORD, created: true };
}

const DEFAULTS = {
  Chest: ["Bench Press", "Incline Bench Press", "Dumbbell Press", "Chest Fly", "Push Up"],
  Back: ["Deadlift", "Pull Up", "Lat Pulldown", "Bent Over Row", "Seated Row"],
  Legs: ["Squat", "Leg Press", "Lunge", "Leg Curl", "Leg Extension", "Calf Raise"],
  Arms: ["Bicep Curl", "Hammer Curl", "Tricep Pushdown", "Tricep Dip", "Preacher Curl"],
  Shoulders: ["Overhead Press", "Lateral Raise", "Front Raise", "Face Pull", "Shrug"],
  Core: ["Plank", "Crunch", "Hanging Leg Raise", "Russian Twist", "Cable Crunch"],
  Cardio: ["Running", "Cycling", "Rowing", "Elliptical", "Stair Climber", "Jump Rope", "Swimming"],
};

export function seed() {
  const insert = db.prepare(
    "INSERT OR IGNORE INTO exercises (name, category, type, custom) VALUES (?, ?, ?, 0)"
  );
  tx(() => {
    for (const [category, names] of Object.entries(DEFAULTS)) {
      const type = category === "Cardio" ? "cardio" : "strength";
      for (const name of names) insert.run(name, category, type);
    }
  });
}

// Allow `npm run seed`
if (import.meta.url === `file://${process.argv[1]}`) {
  seed();
  const admin = seedAdmin();
  console.log("Seeded default exercises.");
  if (admin?.created) {
    console.log(`Created admin account "${admin.name}" with password "${admin.password}".`);
  }
}

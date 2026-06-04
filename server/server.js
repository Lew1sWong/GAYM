import express from "express";
import cors from "cors";
import crypto from "crypto";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";
import db, { tx } from "./db.js";
import { seed, seedAdmin } from "./seed.js";
import { hashPassword, verifyPassword, isUnclaimed } from "./passwords.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = process.env.PORT || 3001;

seed();                       // ensure default exercises exist
const newAdmin = seedAdmin(); // ensure exactly one admin account exists

const app = express();
app.use(cors());
app.use(express.json());

const ok = (res, data) => res.json({ ok: true, data });
const fail = (res, code, msg) => res.status(code).json({ ok: false, error: msg });

/* ---------------- Auth (light, server-side) ----------------
 * Accounts ARE the friends rows. One of them has is_admin = 1.
 * Login issues an in-memory token; admin actions require an admin token.
 * Tokens reset when the server restarts — clients just sign in again.            */
const sessions = new Map(); // token -> { id, name, is_admin }

function newToken(friend) {
  const token = crypto.randomBytes(24).toString("hex");
  sessions.set(token, { id: friend.id, name: friend.name, is_admin: !!friend.is_admin });
  return token;
}

function sessionFromReq(req) {
  const token = req.headers["x-token"];
  return token ? sessions.get(token) : null;
}

function requireAdmin(req, res, next) {
  const s = sessionFromReq(req);
  if (!s) return fail(res, 401, "Please sign in again");
  if (!s.is_admin) return fail(res, 403, "Admins only");
  req.session = s;
  next();
}

// Sign in by name + password. If the account has no password yet, the first
// password typed claims the account (handy for friends the admin just added).
app.post("/api/login", (req, res) => {
  const name = (req.body?.name || "").trim();
  const password = String(req.body?.password ?? "");
  if (!name || !password) return fail(res, 400, "Name and password are required");

  const friend = db.prepare("SELECT * FROM friends WHERE lower(name) = lower(?)").get(name);
  if (!friend) return fail(res, 401, "No account with that name");

  if (isUnclaimed(friend.password)) {
    if (password.length < 4) return fail(res, 400, "Password must be at least 4 characters");
    db.prepare("UPDATE friends SET password = ? WHERE id = ?").run(hashPassword(password), friend.id);
    friend.password = "set"; // local marker; value not used again
  } else if (!verifyPassword(password, friend.password)) {
    return fail(res, 401, "Wrong password");
  }

  const token = newToken(friend);
  ok(res, { token, id: friend.id, name: friend.name, is_admin: !!friend.is_admin });
});

app.post("/api/logout", (req, res) => {
  const token = req.headers["x-token"];
  if (token) sessions.delete(token);
  ok(res, { bye: true });
});

/* ---------------- Friends ----------------
 * GET is public (the name list powers the sign-in screen).
 * Creating / renaming / removing friends and resetting passwords is admin-only. */
app.get("/api/friends", (req, res) => {
  const rows = db
    .prepare("SELECT id, name, stars, feedback, is_admin FROM friends ORDER BY name")
    .all();
  ok(res, rows);
});

app.post("/api/friends", requireAdmin, (req, res) => {
  const name = (req.body?.name || "").trim();
  const password = req.body?.password ? String(req.body.password) : "";
  if (!name) return fail(res, 400, "Name is required");
  try {
    const hashed = password ? hashPassword(password) : "";
    const info = db
      .prepare("INSERT INTO friends (name, password) VALUES (?, ?)")
      .run(name, hashed);
    ok(res, { id: Number(info.lastInsertRowid), name, stars: 5, feedback: "", is_admin: 0 });
  } catch (e) {
    if (String(e).includes("UNIQUE")) return fail(res, 409, "That name already exists");
    fail(res, 500, "Could not add friend");
  }
});

app.patch("/api/friends/:id", requireAdmin, (req, res) => {
  const id = Number(req.params.id);
  const name = (req.body?.name || "").trim();
  if (!name) return fail(res, 400, "Name is required");
  try {
    const info = db.prepare("UPDATE friends SET name = ? WHERE id = ?").run(name, id);
    if (info.changes === 0) return fail(res, 404, "Friend not found");
    ok(res, { id, name });
  } catch (e) {
    if (String(e).includes("UNIQUE")) return fail(res, 409, "That name already exists");
    fail(res, 500, "Could not rename friend");
  }
});

app.delete("/api/friends/:id", requireAdmin, (req, res) => {
  const id = Number(req.params.id);
  const friend = db.prepare("SELECT is_admin FROM friends WHERE id = ?").get(id);
  if (!friend) return fail(res, 404, "Friend not found");
  if (friend.is_admin) return fail(res, 400, "Can't delete the admin account");
  db.prepare("DELETE FROM friends WHERE id = ?").run(id); // workouts cascade
  ok(res, { deleted: true });
});

// Admin reset: set a new password, or send an empty one to make the account
// re-claimable (the friend then sets their own on next sign-in).
app.post("/api/friends/:id/password", requireAdmin, (req, res) => {
  const id = Number(req.params.id);
  const password = String(req.body?.password ?? "");
  if (password && password.length < 4)
    return fail(res, 400, "Password must be at least 4 characters");
  const friend = db.prepare("SELECT id FROM friends WHERE id = ?").get(id);
  if (!friend) return fail(res, 404, "Friend not found");
  const stored = password ? hashPassword(password) : "";
  db.prepare("UPDATE friends SET password = ? WHERE id = ?").run(stored, id);
  ok(res, { id, cleared: !password });
});

/* ---------------- Exercises ---------------- */
app.get("/api/exercises", (req, res) => {
  const rows = db
    .prepare("SELECT id, name, category, type, custom FROM exercises ORDER BY category, name")
    .all();
  ok(res, rows);
});

app.post("/api/exercises", (req, res) => {
  const name = (req.body?.name || "").trim();
  const category = (req.body?.category || "").trim();
  const type = category === "Cardio" ? "cardio" : "strength";
  if (!name || !category) return fail(res, 400, "Name and category are required");
  try {
    const info = db
      .prepare("INSERT INTO exercises (name, category, type, custom) VALUES (?, ?, ?, 1)")
      .run(name, category, type);
    ok(res, { id: Number(info.lastInsertRowid), name, category, type, custom: 1 });
  } catch (e) {
    if (String(e).includes("UNIQUE")) return fail(res, 409, "That exercise already exists");
    fail(res, 500, "Could not add exercise");
  }
});

/* ---------------- Workouts ---------------- */
// Create a workout with its entries in one call
app.post("/api/workouts", (req, res) => {
  const { friend_id, date, notes = "", entries = [] } = req.body || {};
  if (!friend_id || !date) return fail(res, 400, "friend_id and date are required");
  if (!Array.isArray(entries) || entries.length === 0)
    return fail(res, 400, "At least one exercise entry is required");

  const insertWorkout = db.prepare(
    "INSERT INTO workouts (friend_id, date, notes) VALUES (?, ?, ?)"
  );
  const insertEntry = db.prepare(`
    INSERT INTO entries (workout_id, exercise, category, type, sets, reps, weight_kg, duration_min, distance_km)
    VALUES (@workout_id, @exercise, @category, @type, @sets, @reps, @weight_kg, @duration_min, @distance_km)
  `);

  const runTx = () => tx(() => {
    const info = insertWorkout.run(friend_id, date, notes);
    const wid = Number(info.lastInsertRowid);
    for (const e of entries) {
      insertEntry.run({
        workout_id: wid,
        exercise: e.exercise || "",
        category: e.category || "",
        type: e.type || "strength",
        sets: Number(e.sets) || 0,
        reps: Number(e.reps) || 0,
        weight_kg: Number(e.weight_kg) || 0,
        duration_min: Number(e.duration_min) || 0,
        distance_km: Number(e.distance_km) || 0,
      });
    }
    return wid;
  });

  try {
    const wid = runTx();
    ok(res, { id: wid });
  } catch (e) {
    fail(res, 500, "Could not save workout");
  }
});

// All workouts for a friend (with entries), newest first
app.get("/api/workouts/:friendId", (req, res) => {
  const friendId = Number(req.params.friendId);
  const workouts = db
    .prepare("SELECT * FROM workouts WHERE friend_id = ? ORDER BY date DESC, id DESC")
    .all(friendId);
  const entriesStmt = db.prepare("SELECT * FROM entries WHERE workout_id = ?");
  for (const w of workouts) w.entries = entriesStmt.all(w.id);
  ok(res, workouts);
});

app.delete("/api/workouts/:id", (req, res) => {
  db.prepare("DELETE FROM workouts WHERE id = ?").run(Number(req.params.id));
  ok(res, { deleted: true });
});

/* ---------------- Progress ---------------- */
// Time-series for one exercise for one friend
app.get("/api/progress/:friendId", (req, res) => {
  const friendId = Number(req.params.friendId);
  const exercise = req.query.exercise;
  if (!exercise) return fail(res, 400, "exercise query param required");
  const rows = db
    .prepare(`
      SELECT w.date AS date,
             MAX(e.weight_kg) AS top_weight,
             MAX(e.distance_km) AS top_distance,
             SUM(e.duration_min) AS total_duration,
             SUM(e.sets * e.reps * e.weight_kg) AS volume,
             e.type AS type
      FROM entries e
      JOIN workouts w ON w.id = e.workout_id
      WHERE w.friend_id = ? AND e.exercise = ?
      GROUP BY w.date
      ORDER BY w.date ASC
    `)
    .all(friendId, exercise);
  ok(res, rows);
});

/* ---------------- Leaderboard ---------------- */
// Current week (Mon-Sun): strength volume + cardio minutes per friend
app.get("/api/leaderboard", (req, res) => {
  // compute Monday of current week
  const now = new Date();
  const day = (now.getDay() + 6) % 7; // 0 = Monday
  const monday = new Date(now);
  monday.setDate(now.getDate() - day);
  const start = monday.toISOString().slice(0, 10);

  const rows = db
    .prepare(`
      SELECT f.id AS friend_id, f.name AS name, f.stars AS stars,
             COALESCE(SUM(CASE WHEN e.type='strength' THEN e.sets*e.reps*e.weight_kg ELSE 0 END), 0) AS volume,
             COALESCE(SUM(CASE WHEN e.type='cardio' THEN e.duration_min ELSE 0 END), 0) AS cardio_minutes,
             COUNT(DISTINCT w.id) AS sessions
      FROM friends f
      LEFT JOIN workouts w ON w.friend_id = f.id AND w.date >= ?
      LEFT JOIN entries e ON e.workout_id = w.id
      GROUP BY f.id
      ORDER BY volume DESC
    `)
    .all(start);
  ok(res, { weekStart: start, rows });
});

/* ---------------- Admin ---------------- */
// Full backend view: every friend, their workouts & entries
app.get("/api/admin/overview", requireAdmin, (req, res) => {
  const friends = db
    .prepare("SELECT id, name, stars, feedback, is_admin, (password != '') AS has_password FROM friends ORDER BY name")
    .all();
  const wStmt = db.prepare("SELECT * FROM workouts WHERE friend_id = ? ORDER BY date DESC, id DESC");
  const eStmt = db.prepare("SELECT * FROM entries WHERE workout_id = ?");
  for (const f of friends) {
    f.workouts = wStmt.all(f.id);
    for (const w of f.workouts) w.entries = eStmt.all(w.id);
  }
  ok(res, friends);
});

// Set stars (1-5) + feedback for a friend
app.post("/api/admin/rate/:friendId", requireAdmin, (req, res) => {
  const friendId = Number(req.params.friendId);
  let stars = Number(req.body?.stars);
  const feedback = (req.body?.feedback ?? "").toString();
  if (!Number.isFinite(stars)) stars = 5;
  stars = Math.max(1, Math.min(5, Math.round(stars)));
  const info = db
    .prepare("UPDATE friends SET stars = ?, feedback = ? WHERE id = ?")
    .run(stars, feedback, friendId);
  if (info.changes === 0) return fail(res, 404, "Friend not found");
  ok(res, { friendId, stars, feedback });
});

/* ---------------- Static frontend ---------------- */
const clientDist = path.join(__dirname, "..", "client", "dist");
if (fs.existsSync(clientDist)) {
  app.use(express.static(clientDist));
  app.get("*", (req, res) => res.sendFile(path.join(clientDist, "index.html")));
}

app.listen(PORT, () => {
  console.log(`GAYM server running on http://localhost:${PORT}`);
  if (newAdmin?.created) {
    console.log(`\n  Admin account created:`);
    console.log(`    name:     ${newAdmin.name}`);
    console.log(`    password: ${newAdmin.password}`);
    console.log(`  Sign in with these, then change the password from the Admin tab.\n`);
  }
});

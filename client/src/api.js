// Thin API client. All calls go to the same origin (Express serves both app + API).
import { auth } from "./auth.js";

// Components can register a callback to run when the server says we're no longer
// signed in (e.g. after a server restart drops the token).
let onUnauthorized = null;
export function setOnUnauthorized(fn) { onUnauthorized = fn; }

async function req(path, options = {}) {
  const res = await fetch(path, {
    headers: {
      "Content-Type": "application/json",
      ...auth.headers(),
      ...(options.headers || {}),
    },
    ...options,
  });
  if (res.status === 401) {
    auth.clear();
    if (onUnauthorized) onUnauthorized();
  }
  const json = await res.json().catch(() => ({ ok: false, error: "Bad response" }));
  if (!json.ok) throw new Error(json.error || "Request failed");
  return json.data;
}

export const api = {
  // --- auth ---
  login: async (name, password) => {
    const data = await req("/api/login", {
      method: "POST",
      body: JSON.stringify({ name, password }),
    });
    auth.setSession({ token: data.token, id: data.id, name: data.name, isAdmin: data.is_admin });
    return data;
  },
  logout: async () => {
    try { await req("/api/logout", { method: "POST" }); } catch {}
    auth.clear();
  },

  // --- friends (read public; writes are admin-only on the server) ---
  getFriends: () => req("/api/friends"),
  addFriend: (name, password = "") =>
    req("/api/friends", { method: "POST", body: JSON.stringify({ name, password }) }),
  renameFriend: (id, name) =>
    req(`/api/friends/${id}`, { method: "PATCH", body: JSON.stringify({ name }) }),
  removeFriend: (id) => req(`/api/friends/${id}`, { method: "DELETE" }),
  resetPassword: (id, password) =>
    req(`/api/friends/${id}/password`, { method: "POST", body: JSON.stringify({ password }) }),

  getExercises: () => req("/api/exercises"),
  addExercise: (name, category) =>
    req("/api/exercises", { method: "POST", body: JSON.stringify({ name, category }) }),

  saveWorkout: (payload) =>
    req("/api/workouts", { method: "POST", body: JSON.stringify(payload) }),
  getWorkouts: (friendId) => req(`/api/workouts/${friendId}`),
  deleteWorkout: (id) => req(`/api/workouts/${id}`, { method: "DELETE" }),

  getProgress: (friendId, exercise) =>
    req(`/api/progress/${friendId}?exercise=${encodeURIComponent(exercise)}`),

  getLeaderboard: () => req("/api/leaderboard"),

  // --- admin (token must belong to the admin account) ---
  adminOverview: () => req("/api/admin/overview"),
  adminRate: (friendId, stars, feedback) =>
    req(`/api/admin/rate/${friendId}`, {
      method: "POST",
      body: JSON.stringify({ stars, feedback }),
    }),
};

export const CATEGORIES = [
  { name: "Arms", emoji: "💪" },
  { name: "Legs", emoji: "🦵" },
  { name: "Back", emoji: "🔙" },
  { name: "Chest", emoji: "🫁" },
  { name: "Shoulders", emoji: "🏋️" },
  { name: "Core", emoji: "🔥" },
  { name: "Cardio", emoji: "🏃" },
];

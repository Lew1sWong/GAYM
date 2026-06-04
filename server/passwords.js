// Server-side password hashing. Light but real: scrypt with a per-password salt.
// Stored format: "salt:hash" (both hex). An empty stored value means the account
// has no password yet and can be claimed on first login.
import crypto from "crypto";

export function hashPassword(plain) {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(String(plain), salt, 32).toString("hex");
  return `${salt}:${hash}`;
}

export function verifyPassword(plain, stored) {
  if (!stored || !stored.includes(":")) return false;
  const [salt, hash] = stored.split(":");
  const test = crypto.scryptSync(String(plain), salt, 32).toString("hex");
  // constant-time compare
  const a = Buffer.from(hash, "hex");
  const b = Buffer.from(test, "hex");
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

// A friend with an empty password string hasn't claimed their account yet.
export const isUnclaimed = (stored) => !stored || stored.length === 0;

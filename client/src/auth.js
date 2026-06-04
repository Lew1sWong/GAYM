// Client-side session store. The real account + password checks happen on the
// server now; this just remembers the token the server handed back so we stay
// signed in across page loads. No passwords are kept in the browser.
const SESSION_KEY = "gym_session_v2";

function read() {
  try {
    return JSON.parse(localStorage.getItem(SESSION_KEY) || "null");
  } catch {
    return null;
  }
}

export const auth = {
  // The signed-in account: { token, id, name, isAdmin } or null.
  current() {
    return read();
  },
  name() {
    return read()?.name || null;
  },
  isAdmin() {
    return !!read()?.isAdmin;
  },
  token() {
    return read()?.token || null;
  },
  // Headers to attach to authenticated requests.
  headers() {
    const t = read()?.token;
    return t ? { "x-token": t } : {};
  },
  setSession(session) {
    try { localStorage.setItem(SESSION_KEY, JSON.stringify(session)); } catch {}
    return session;
  },
  clear() {
    try { localStorage.removeItem(SESSION_KEY); } catch {}
  },
};

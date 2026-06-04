import { useEffect, useState } from "react";
import Stars from "./Stars.jsx";
import { auth } from "../auth.js";
import { useI18n } from "../i18n.jsx";

export default function AdminPanel({ api }) {
  const { t } = useI18n();
  const [friends, setFriends] = useState([]);
  const [err, setErr] = useState("");
  const [toast, setToast] = useState("");
  const [open, setOpen] = useState({}); // friendId -> show logs
  const [newName, setNewName] = useState("");
  const [newPass, setNewPass] = useState("");

  const isAdmin = auth.isAdmin();

  async function reload() {
    try {
      setFriends(await api.adminOverview());
      setErr("");
    } catch (e) {
      setErr(e.message);
    }
  }

  useEffect(() => {
    if (isAdmin) reload();
  }, [isAdmin]); // eslint-disable-line react-hooks/exhaustive-deps

  function flash(msg) {
    setToast(msg);
    setTimeout(() => setToast(""), 1600);
  }

  async function run(fn, okMsg) {
    try {
      await fn();
      if (okMsg) flash(okMsg);
      await reload();
    } catch (e) {
      setErr(e.message);
    }
  }

  function label(e) {
    return e.type === "cardio"
      ? `${e.duration_min ? e.duration_min + " min" : ""}${e.duration_min && e.distance_km ? " · " : ""}${e.distance_km ? e.distance_km + " km" : ""}`
      : `${e.sets}×${e.reps} @ ${e.weight_kg} kg`;
  }

  // Only the admin account can see this area.
  if (!isAdmin) {
    return (
      <div className="app">
        <h2>{t("admin.title")}</h2>
        <div className="card">
          <div className="section-title">{t("admin.notAdmin")}</div>
          <p className="muted small">{t("admin.signInAsAdmin")}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="app">
      <h2>{t("admin.backend")}</h2>
      <div className="muted small" style={{ marginBottom: 12 }}>
        {t("admin.friendCount", { n: friends.length })}
      </div>
      {err && <div className="error">{err}</div>}

      {/* Add a new member */}
      <div className="card">
        <div className="section-title">{t("admin.addMember")}</div>
        <input
          placeholder={t("name.namePlaceholder")}
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
        />
        <label style={{ marginTop: 8 }}>{t("admin.startingPass")}</label>
        <input
          type="text"
          placeholder="••••"
          value={newPass}
          onChange={(e) => setNewPass(e.target.value)}
        />
        <div className="muted small" style={{ marginTop: 4 }}>{t("admin.optionalPassHint")}</div>
        <div className="spacer" />
        <button
          className="btn-primary"
          onClick={() =>
            newName.trim() &&
            run(async () => {
              await api.addFriend(newName.trim(), newPass);
              setNewName("");
              setNewPass("");
            }, t("admin.memberAdded"))
          }
        >
          {t("admin.addMember")}
        </button>
      </div>

      {/* Per-member management */}
      {friends.map((f) => (
        <div className="card" key={f.id}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div style={{ fontWeight: 900, fontSize: 18 }}>
              {f.name}
              {f.is_admin ? <span className="admin-badge"> {t("admin.adminBadge")}</span> : null}
            </div>
            <span className="muted small">{t("admin.workouts", { n: f.workouts.length })}</span>
          </div>

          {!f.has_password && (
            <div className="muted small" style={{ marginTop: 4 }}>⚠ {t("admin.noPassYet")}</div>
          )}

          <ManageBlock friend={f} api={api} run={run} t={t} />
          <RateBlock friend={f} api={api} run={run} t={t} />

          <button
            className="btn-ghost"
            style={{ width: "100%", marginTop: 10 }}
            onClick={() => setOpen({ ...open, [f.id]: !open[f.id] })}
          >
            {open[f.id] ? t("admin.hideLogs") : t("admin.viewLogs")}
          </button>

          {open[f.id] && (
            <div style={{ marginTop: 10 }}>
              {f.workouts.length === 0 && <div className="muted small">{t("admin.noWorkouts")}</div>}
              {f.workouts.map((w) => (
                <div key={w.id} style={{ marginBottom: 12 }}>
                  <div className="date-head" style={{ margin: "6px 0" }}>{w.date}</div>
                  {w.entries.map((e) => (
                    <div className="entry" key={e.id}>
                      <div>
                        <div className="name">{e.exercise}</div>
                        <div className="meta">{t(`cat.${e.category}`)}</div>
                      </div>
                      <div className="meta">{label(e)}</div>
                    </div>
                  ))}
                  {w.notes && <div className="muted small">{t("notes.prefix")}{w.notes}</div>}
                </div>
              ))}
            </div>
          )}
        </div>
      ))}

      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}

// Rename, reset password, remove.
function ManageBlock({ friend, api, run, t }) {
  const [name, setName] = useState(friend.name);
  const [pass, setPass] = useState("");

  return (
    <div style={{ marginTop: 10, borderTop: "1px solid rgba(255,255,255,.08)", paddingTop: 10 }}>
      <label>{t("admin.rename")}</label>
      <div className="row">
        <input value={name} onChange={(e) => setName(e.target.value)} />
        <button
          className="btn-ghost"
          style={{ flex: "0 0 100px" }}
          onClick={() =>
            name.trim() && name.trim() !== friend.name &&
            run(() => api.renameFriend(friend.id, name.trim()), t("admin.renamed"))
          }
        >
          {t("admin.save")}
        </button>
      </div>

      <label style={{ marginTop: 8 }}>{t("admin.resetPass")}</label>
      <div className="row">
        <input
          type="text"
          placeholder={t("admin.newPassPh")}
          value={pass}
          onChange={(e) => setPass(e.target.value)}
        />
        <button
          className="btn-ghost"
          style={{ flex: "0 0 100px" }}
          onClick={() => run(async () => { await api.resetPassword(friend.id, pass); setPass(""); }, t("admin.passReset"))}
        >
          {t("admin.resetPass")}
        </button>
      </div>

      {!friend.is_admin && (
        <button
          className="btn-ghost"
          style={{ width: "100%", marginTop: 10, color: "#ff6b6b" }}
          onClick={() => {
            if (window.confirm(t("admin.confirmRemove", { name: friend.name }))) {
              run(() => api.removeFriend(friend.id), t("admin.removed"));
            }
          }}
        >
          🗑 {t("admin.remove")}
        </button>
      )}
    </div>
  );
}

function RateBlock({ friend, api, run, t }) {
  const [stars, setStars] = useState(friend.stars ?? 5);
  const [feedback, setFeedback] = useState(friend.feedback ?? "");

  return (
    <div style={{ marginTop: 10 }}>
      <label>{t("admin.rating")}</label>
      <Stars value={stars} size={26} onChange={setStars} />
      <label>{t("admin.feedback")}</label>
      <textarea
        value={feedback}
        onChange={(e) => setFeedback(e.target.value)}
        placeholder={t("admin.feedbackPlaceholder")}
      />
      <div className="spacer" />
      <button
        className="btn-primary"
        onClick={() => run(() => api.adminRate(friend.id, stars, feedback), t("admin.ratingSaved"))}
      >
        {t("admin.saveRating")}
      </button>
    </div>
  );
}

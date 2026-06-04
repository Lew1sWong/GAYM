import { useEffect, useState } from "react";
import { useI18n } from "../i18n.jsx";

export default function History({ friend, api }) {
  const { t } = useI18n();
  const [workouts, setWorkouts] = useState([]);
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true);
    setWorkouts(await api.getWorkouts(friend.id));
    setLoading(false);
  }
  useEffect(() => { load(); }, [friend.id]);

  async function remove(id) {
    await api.deleteWorkout(id);
    load();
  }

  function label(e) {
    return e.type === "cardio"
      ? `${e.duration_min ? e.duration_min + " min" : ""}${e.duration_min && e.distance_km ? " · " : ""}${e.distance_km ? e.distance_km + " km" : ""}`
      : `${e.sets}×${e.reps} @ ${e.weight_kg} kg`;
  }

  return (
    <div className="app">
      <h2>{t("hist.title")}</h2>
      <div className="muted small" style={{ marginBottom: 12 }}>{friend.name}</div>
      {loading && <div className="muted">{t("common.loading")}</div>}
      {!loading && workouts.length === 0 && (
        <div className="card center muted">{t("hist.noWorkouts")}</div>
      )}
      {workouts.map((w) => (
        <div className="card" key={w.id}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div className="date-head" style={{ margin: 0 }}>{w.date}</div>
            <button
              className="btn-danger"
              style={{ padding: "5px 10px", fontSize: 13 }}
              onClick={() => remove(w.id)}
            >
              {t("hist.delete")}
            </button>
          </div>
          {w.entries.map((e) => (
            <div className="entry" key={e.id}>
              <div>
                <div className="name">{e.exercise}</div>
                <div className="meta">{t(`cat.${e.category}`)}</div>
              </div>
              <div className="meta">{label(e)}</div>
            </div>
          ))}
          {w.notes && <div className="muted small" style={{ marginTop: 8 }}>{t("notes.prefix")}{w.notes}</div>}
        </div>
      ))}
    </div>
  );
}

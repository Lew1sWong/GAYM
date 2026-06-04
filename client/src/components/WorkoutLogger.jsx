import { useMemo, useState } from "react";
import { CATEGORIES } from "../api.js";
import { useI18n } from "../i18n.jsx";

const today = () => new Date().toISOString().slice(0, 10);

export default function WorkoutLogger({ friend, exercises, onAddExercise, onSave }) {
  const { t } = useI18n();
  const [date, setDate] = useState(today());
  const [category, setCategory] = useState(null);
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState(null); // {name, category, type}
  const [entries, setEntries] = useState([]);
  const [notes, setNotes] = useState("");
  const [err, setErr] = useState("");

  // strength fields
  const [sets, setSets] = useState("");
  const [reps, setReps] = useState("");
  const [weight, setWeight] = useState("");
  // cardio fields
  const [duration, setDuration] = useState("");
  const [distance, setDistance] = useState("");
  // custom add
  const [customName, setCustomName] = useState("");

  const visible = useMemo(() => {
    let list = exercises;
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter((e) => e.name.toLowerCase().includes(q));
    } else if (category) {
      list = list.filter((e) => e.category === category);
    } else {
      return [];
    }
    return list;
  }, [exercises, category, search]);

  function pickExercise(ex) {
    setSelected(ex);
    setSets(""); setReps(""); setWeight(""); setDuration(""); setDistance("");
  }

  function addEntry() {
    if (!selected) return setErr(t("log.errPick"));
    const cardio = selected.type === "cardio";
    const entry = {
      exercise: selected.name,
      category: selected.category,
      type: selected.type,
      sets: cardio ? 0 : Number(sets) || 0,
      reps: cardio ? 0 : Number(reps) || 0,
      weight_kg: cardio ? 0 : Number(weight) || 0,
      duration_min: cardio ? Number(duration) || 0 : 0,
      distance_km: cardio ? Number(distance) || 0 : 0,
    };
    if (!cardio && entry.sets === 0 && entry.reps === 0 && entry.weight_kg === 0)
      return setErr(t("log.errSetsReps"));
    if (cardio && entry.duration_min === 0 && entry.distance_km === 0)
      return setErr(t("log.errDuration"));
    setEntries([...entries, entry]);
    setSelected(null);
    setSearch("");
    setErr("");
  }

  async function addCustom() {
    if (!customName.trim() || !category) return;
    try {
      const ex = await onAddExercise(customName.trim(), category);
      setCustomName("");
      pickExercise(ex);
    } catch (e) {
      setErr(e.message);
    }
  }

  function entryLabel(e) {
    return e.type === "cardio"
      ? `${e.duration_min ? e.duration_min + " min" : ""}${e.duration_min && e.distance_km ? " · " : ""}${e.distance_km ? e.distance_km + " km" : ""}`
      : `${e.sets}×${e.reps} @ ${e.weight_kg} kg`;
  }

  async function save() {
    if (entries.length === 0) return setErr(t("log.errAtLeastOne"));
    try {
      await onSave({ friend_id: friend.id, date, notes, entries });
      setEntries([]); setNotes(""); setCategory(null); setErr("");
    } catch (e) {
      setErr(e.message);
    }
  }

  return (
    <div className="app">
      <h2>{t("log.title")}</h2>
      <div className="muted small" style={{ marginBottom: 12 }}>{friend.name}</div>

      <div className="card">
        <label>{t("log.date")}</label>
        <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
      </div>

      <div className="card">
        <div className="section-title">{t("log.whatTraining")}</div>
        <div className="chip-grid">
          {CATEGORIES.map((c) => (
            <div
              key={c.name}
              className={"chip" + (category === c.name ? " active" : "")}
              onClick={() => { setCategory(c.name); setSearch(""); setSelected(null); }}
            >
              <span className="emoji">{c.emoji}</span>
              {t(`cat.${c.name}`)}
            </div>
          ))}
        </div>

        <label>{t("log.orSearch")}</label>
        <input
          placeholder={t("log.searchPlaceholder")}
          value={search}
          onChange={(e) => { setSearch(e.target.value); setSelected(null); }}
        />

        {(category || search) && (
          <>
            <div className="spacer" />
            <div className="pill-list">
              {visible.map((ex) => (
                <span
                  key={ex.id}
                  className={"pill" + (selected?.name === ex.name ? " active" : "")}
                  onClick={() => pickExercise(ex)}
                >
                  {ex.name}
                </span>
              ))}
              {visible.length === 0 && <span className="muted small">{t("log.noMatches")}</span>}
            </div>
          </>
        )}

        {category && !search && (
          <>
            <label>{t("log.addCustom", { category: t(`cat.${category}`) })}</label>
            <div className="row">
              <input
                placeholder={t("log.newExercise")}
                value={customName}
                onChange={(e) => setCustomName(e.target.value)}
              />
              <button className="btn-ghost" style={{ flex: "0 0 80px" }} onClick={addCustom}>
                {t("log.addShort")}
              </button>
            </div>
          </>
        )}
      </div>

      {selected && (
        <div className="card">
          <div className="section-title">{selected.name}</div>
          {selected.type === "cardio" ? (
            <div className="row">
              <div>
                <label>{t("log.duration")}</label>
                <input type="number" inputMode="decimal" value={duration} onChange={(e) => setDuration(e.target.value)} />
              </div>
              <div>
                <label>{t("log.distance")}</label>
                <input type="number" inputMode="decimal" value={distance} onChange={(e) => setDistance(e.target.value)} />
              </div>
            </div>
          ) : (
            <div className="row">
              <div>
                <label>{t("log.sets")}</label>
                <input type="number" inputMode="numeric" value={sets} onChange={(e) => setSets(e.target.value)} />
              </div>
              <div>
                <label>{t("log.reps")}</label>
                <input type="number" inputMode="numeric" value={reps} onChange={(e) => setReps(e.target.value)} />
              </div>
              <div>
                <label>{t("log.weight")}</label>
                <input type="number" inputMode="decimal" value={weight} onChange={(e) => setWeight(e.target.value)} />
              </div>
            </div>
          )}
          <div className="spacer" />
          <button className="btn-ghost" style={{ width: "100%" }} onClick={addEntry}>
            {t("log.addToWorkout")}
          </button>
        </div>
      )}

      {entries.length > 0 && (
        <div className="card">
          <div className="section-title">{t("log.thisSession", { n: entries.length })}</div>
          {entries.map((e, i) => (
            <div className="entry" key={i}>
              <div>
                <div className="name">{e.exercise}</div>
                <div className="meta">{t(`cat.${e.category}`)} · {entryLabel(e)}</div>
              </div>
              <button
                className="btn-danger"
                style={{ flex: "0 0 auto", padding: "6px 12px" }}
                onClick={() => setEntries(entries.filter((_, j) => j !== i))}
              >
                ✕
              </button>
            </div>
          ))}
          <label>{t("log.notes")}</label>
          <textarea value={notes} onChange={(e) => setNotes(e.target.value)} placeholder={t("log.notesPlaceholder")} />
        </div>
      )}

      {err && <div className="error">{err}</div>}
      <div className="spacer" />
      <button className="btn-primary" onClick={save}>{t("log.save")}</button>
    </div>
  );
}

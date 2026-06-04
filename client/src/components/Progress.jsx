import { useEffect, useMemo, useState } from "react";
import {
  LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid,
} from "recharts";
import { useI18n } from "../i18n.jsx";

export default function Progress({ friend, exercises, api }) {
  const { t } = useI18n();
  const [exercise, setExercise] = useState("Bench Press");
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);

  const names = useMemo(
    () => Array.from(new Set(exercises.map((e) => e.name))).sort(),
    [exercises]
  );

  async function load(name) {
    setLoading(true);
    try {
      const rows = await api.getProgress(friend.id, name);
      setData(rows);
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => { if (exercise) load(exercise); }, [exercise, friend.id]);

  const isCardio = data[0]?.type === "cardio";
  const key = isCardio ? "top_distance" : "top_weight";
  const unit = isCardio ? "km" : "kg";

  return (
    <div className="app">
      <h2>{t("prog.title")}</h2>
      <div className="muted small" style={{ marginBottom: 12 }}>{friend.name}</div>

      <div className="card">
        <label>{t("prog.exercise")}</label>
        <select value={exercise} onChange={(e) => setExercise(e.target.value)}>
          {names.map((n) => <option key={n} value={n}>{n}</option>)}
        </select>
      </div>

      <div className="card">
        {loading && <div className="muted">{t("common.loading")}</div>}
        {!loading && data.length === 0 && (
          <div className="center muted">{t("prog.noData", { exercise })}</div>
        )}
        {!loading && data.length > 0 && (
          <>
            <div className="section-title">
              {isCardio ? t("prog.topDistance", { unit }) : t("prog.topWeight", { unit })}
            </div>
            <ResponsiveContainer width="100%" height={240}>
              <LineChart data={data} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid stroke="#2a2a31" strokeDasharray="3 3" />
                <XAxis dataKey="date" tick={{ fill: "#9a9aa5", fontSize: 11 }} tickFormatter={(d) => d.slice(5)} />
                <YAxis tick={{ fill: "#9a9aa5", fontSize: 11 }} />
                <Tooltip
                  contentStyle={{ background: "#17171b", border: "1px solid #2a2a31", borderRadius: 10, color: "#f5f5f7" }}
                />
                <Line type="monotone" dataKey={key} stroke="#ff4d1c" strokeWidth={3} dot={{ r: 4, fill: "#ff8a00" }} />
              </LineChart>
            </ResponsiveContainer>
          </>
        )}
      </div>
    </div>
  );
}

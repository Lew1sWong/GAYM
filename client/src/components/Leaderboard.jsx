import { useEffect, useState } from "react";
import Stars from "./Stars.jsx";
import { useI18n } from "../i18n.jsx";

export default function Leaderboard({ api }) {
  const { t } = useI18n();
  const [board, setBoard] = useState({ rows: [], weekStart: "" });
  const [mode, setMode] = useState("volume"); // volume | cardio
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      setBoard(await api.getLeaderboard());
      setLoading(false);
    })();
  }, []);

  const rows = [...board.rows].sort((a, b) =>
    mode === "volume" ? b.volume - a.volume : b.cardio_minutes - a.cardio_minutes
  );

  return (
    <div className="app">
      <h2>{t("lb.title")}</h2>
      <div className="muted small" style={{ marginBottom: 12 }}>
        {t("lb.thisWeek", { date: board.weekStart })}
      </div>

      <div className="btn-row" style={{ marginBottom: 14 }}>
        <button
          className={mode === "volume" ? "btn-primary" : "btn-ghost"}
          onClick={() => setMode("volume")}
        >
          {t("lb.volume")}
        </button>
        <button
          className={mode === "cardio" ? "btn-primary" : "btn-ghost"}
          onClick={() => setMode("cardio")}
        >
          {t("lb.cardio")}
        </button>
      </div>

      <div className="card">
        {loading && <div className="muted">{t("common.loading")}</div>}
        {!loading && rows.length === 0 && <div className="center muted">{t("lb.noFriends")}</div>}
        {!loading && rows.map((r, i) => {
          const val = mode === "volume" ? Math.round(r.volume) : Math.round(r.cardio_minutes);
          const unit = mode === "volume" ? t("lb.kgTotal") : t("lb.min");
          return (
            <div className="lb-row" key={r.friend_id}>
              <div className={"rank" + (i === 0 ? " top" : "")}>{i === 0 ? "🏆" : i + 1}</div>
              <div className="lb-name">
                {r.name}
                <div className="lb-sub">{t("lb.sessions", { n: r.sessions })}</div>
              </div>
              <div style={{ textAlign: "right" }}>
                <div className="lb-val">{val.toLocaleString()} <span className="lb-sub">{unit}</span></div>
                <Stars value={r.stars} size={12} />
              </div>
            </div>
          );
        })}
      </div>
      <div className="muted small center">
        {t("lb.formula")}
      </div>
    </div>
  );
}

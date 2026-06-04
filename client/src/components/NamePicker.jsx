import Stars from "./Stars.jsx";
import { useI18n } from "../i18n.jsx";

export default function NamePicker({ friends, onPick }) {
  const { t } = useI18n();

  return (
    <div className="app">
      <div className="brand">
        G<span className="hl">AY</span>M
      </div>
      <div className="tagline">{t("name.tagline")}</div>

      <div className="card">
        <div className="section-title">{t("name.whosLifting")}</div>
        {friends.length === 0 && <div className="muted small">{t("name.noFriends")}</div>}
        <div className="pill-list" style={{ flexDirection: "column", gap: 10 }}>
          {friends.map((f) => (
            <button
              key={f.id}
              className="btn-ghost"
              style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}
              onClick={() => onPick(f)}
            >
              <span style={{ fontWeight: 800 }}>{f.name}</span>
              <Stars value={f.stars} size={14} />
            </button>
          ))}
        </div>
        <div className="muted small" style={{ marginTop: 12 }}>{t("name.askAdmin")}</div>
      </div>
    </div>
  );
}

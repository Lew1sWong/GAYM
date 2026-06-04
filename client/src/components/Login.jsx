import { useState } from "react";
import { api } from "../api.js";
import Logo from "./Logo.jsx";
import { useI18n, LangToggle } from "../i18n.jsx";

export default function Login({ onAuth }) {
  const { t } = useI18n();
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e?.preventDefault();
    setErr("");
    setBusy(true);
    try {
      const data = await api.login(name, password);
      onAuth({ name: data.name, isAdmin: data.is_admin });
    } catch (ex) {
      setErr(ex.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="login-screen">
      {/* layered background: hero gradient + carbon texture + red glow */}
      <div className="login-bg" aria-hidden="true">
        <div className="login-bg-grid" />
        <div className="login-bg-glow" />
        <div className="login-bg-streak" />
      </div>

      <LangToggle style={{ position: "fixed", top: 14, right: 14, zIndex: 60 }} />

      <div className="login-inner">
        <div className="login-hero">
          <Logo size={96} />
          <div className="login-brand">
            G<span className="hl">AY</span>M
          </div>
          <div className="login-motto">{t("login.motto")}</div>
        </div>

        <form className="login-card" onSubmit={submit}>
          <label>{t("login.name")}</label>
          <input
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck="false"
            placeholder={t("login.namePh")}
            value={name}
            onChange={(e) => setName(e.target.value)}
          />

          <label>{t("login.password")}</label>
          <div className="login-passwrap">
            <input
              type={showPass ? "text" : "password"}
              placeholder={t("login.passwordPh")}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            <button
              type="button"
              className="login-eye"
              onClick={() => setShowPass((s) => !s)}
              aria-label={showPass ? "Hide password" : "Show password"}
            >
              {showPass ? "🙈" : "👁"}
            </button>
          </div>

          {err && <div className="error">{err}</div>}

          <button type="submit" className="btn-primary login-go" disabled={busy}>
            {t("login.signInGo")}
          </button>

          <div className="login-foot muted small">{t("login.firstTime")}</div>
        </form>

        <div className="login-stamp">{t("login.stamp")}</div>
      </div>
    </div>
  );
}

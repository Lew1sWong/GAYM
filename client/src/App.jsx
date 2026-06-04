import { useEffect, useState } from "react";
import { api, setOnUnauthorized } from "./api.js";
import { auth } from "./auth.js";
import { useI18n, LangToggle } from "./i18n.jsx";
import Login from "./components/Login.jsx";
import NamePicker from "./components/NamePicker.jsx";
import WorkoutLogger from "./components/WorkoutLogger.jsx";
import History from "./components/History.jsx";
import Progress from "./components/Progress.jsx";
import Leaderboard from "./components/Leaderboard.jsx";
import AdminPanel from "./components/AdminPanel.jsx";

const BASE_TABS = [
  { key: "log", tkey: "tab.log", ico: "➕" },
  { key: "history", tkey: "tab.history", ico: "📅" },
  { key: "progress", tkey: "tab.progress", ico: "📈" },
  { key: "board", tkey: "tab.board", ico: "🏆" },
];
const ADMIN_TAB = { key: "admin", tkey: "tab.admin", ico: "🛡️" };

export default function App() {
  const { t } = useI18n();
  const [friends, setFriends] = useState([]);
  const [friend, setFriend] = useState(null);
  const [exercises, setExercises] = useState([]);
  const [tab, setTab] = useState("log");
  const [toast, setToast] = useState("");
  const [serverError, setServerError] = useState(false);
  const [account, setAccount] = useState(() => auth.current());

  const isAdmin = !!account?.isAdmin;
  const tabs = isAdmin ? [...BASE_TABS, ADMIN_TAB] : BASE_TABS;

  // If the server forgets our token (e.g. after a restart), drop back to login.
  useEffect(() => {
    setOnUnauthorized(() => {
      setAccount(null);
      setFriend(null);
      setTab("log");
    });
  }, []);

  async function logout() {
    await api.logout();
    setAccount(null);
    setFriend(null);
    setTab("log");
  }

  async function loadAll() {
    try {
      const [f, e] = await Promise.all([api.getFriends(), api.getExercises()]);
      setFriends(f);
      setExercises(e);
      setServerError(false);
    } catch (err) {
      console.error("Failed to load data from server:", err);
      setServerError(true);
    }
  }
  useEffect(() => { loadAll(); }, [account]);

  // After signing in, default to your own profile (you can still switch).
  useEffect(() => {
    if (account && !friend && friends.length) {
      const me = friends.find((f) => f.name.toLowerCase() === account.name.toLowerCase());
      if (me) setFriend(me);
    }
  }, [account, friends]); // eslint-disable-line react-hooks/exhaustive-deps

  function flash(msg) {
    setToast(msg);
    setTimeout(() => setToast(""), 1600);
  }

  async function addExercise(name, category) {
    const ex = await api.addExercise(name, category);
    await loadAll();
    return ex;
  }

  async function saveWorkout(payload) {
    await api.saveWorkout(payload);
    flash(t("app.workoutSaved"));
  }

  // Not signed in yet — show the professional login gate first.
  if (!account) {
    return <Login onAuth={setAccount} />;
  }

  // Backend unreachable — show a clear message instead of a blank screen.
  if (serverError) {
    return (
      <>
        <LangToggle style={{ position: "fixed", top: 12, right: 12, zIndex: 60 }} />
        <div className="app">
          <div className="brand">G<span className="hl">AY</span>M</div>
          <div className="card">
            <div className="section-title">{t("app.serverDown.title")}</div>
            <p className="muted small">{t("app.serverDown.body")}</p>
            <div className="spacer" />
            <button className="btn-primary" onClick={loadAll}>{t("app.retry")}</button>
          </div>
        </div>
      </>
    );
  }

  // Admin tab is reachable even without picking a name
  if (!friend && tab !== "admin") {
    return (
      <>
        <LangToggle style={{ position: "fixed", top: 12, right: 12, zIndex: 60 }} />
        <AccountBar account={account} onLogout={logout} />
        <NamePicker friends={friends} onPick={setFriend} />
        <TabBar tab={tab} setTab={setTab} tabs={tabs} />
      </>
    );
  }

  return (
    <>
      <LangToggle style={{ position: "fixed", top: 12, right: 12, zIndex: 60 }} />
      <AccountBar account={account} onLogout={logout} />

      {friend && tab === "log" && (
        <WorkoutLogger
          friend={friend}
          exercises={exercises}
          onAddExercise={addExercise}
          onSave={saveWorkout}
        />
      )}
      {friend && tab === "history" && <History friend={friend} api={api} />}
      {friend && tab === "progress" && <Progress friend={friend} exercises={exercises} api={api} />}
      {tab === "board" && <Leaderboard api={api} />}
      {tab === "admin" && <AdminPanel api={api} />}

      {friend && (
        <div className="app" style={{ paddingTop: 0 }}>
          <button className="btn-ghost" style={{ width: "100%" }} onClick={() => setFriend(null)}>
            {t("app.switchUser", { name: friend.name })}
          </button>
        </div>
      )}

      {toast && <div className="toast">{toast}</div>}
      <TabBar tab={tab} setTab={setTab} tabs={tabs} />
    </>
  );
}

function AccountBar({ account, onLogout }) {
  const { t } = useI18n();
  return (
    <div className="account-bar">
      <span className="account-who">
        <span className="account-dot" /> {account.name}
        {account.isAdmin && <span className="account-admin"> · ADMIN</span>}
      </span>
      <button className="account-out" onClick={onLogout}>
        {t("login.signOut")}
      </button>
    </div>
  );
}

function TabBar({ tab, setTab, tabs }) {
  const { t } = useI18n();
  return (
    <div className="tabbar">
      {tabs.map((tb) => (
        <button
          key={tb.key}
          className={tab === tb.key ? "active" : ""}
          onClick={() => setTab(tb.key)}
        >
          <span className="ico">{tb.ico}</span>
          {t(tb.tkey)}
        </button>
      ))}
    </div>
  );
}

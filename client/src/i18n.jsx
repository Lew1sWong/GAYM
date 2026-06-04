import { createContext, useContext, useState, useCallback } from "react";

// ---- Translation tables ----------------------------------------------------
// Keys are shared between languages. Use {name}, {n}, {category}, {exercise},
// {unit} placeholders; they get filled in by t(key, vars).
const STRINGS = {
  en: {
    // tabs
    "tab.log": "Log",
    "tab.history": "History",
    "tab.progress": "Progress",
    "tab.board": "Board",
    "tab.admin": "Admin",
    // app shell
    "app.switchUser": "↩ Switch user ({name})",
    "app.workoutSaved": "Workout saved 💪",
    "app.serverDown.title": "Can't reach the server",
    "app.serverDown.body": "The app loaded but the backend isn't responding. Make sure the server is running, then retry.",
    "app.retry": "Retry",
    // error boundary
    "err.title": "Something went wrong",
    "err.body": "The app hit an unexpected error. Reloading usually fixes it.",
    "err.reload": "Reload app",
    // login
    "login.motto": "No Excuses · Just Reps",
    "login.signIn": "Sign in",
    "login.createAccount": "Create account",
    "login.username": "Username",
    "login.usernamePh": "e.g. ironmike",
    "login.password": "Password",
    "login.passwordPh": "Your passcode",
    "login.signInGo": "Enter the gym",
    "login.createGo": "Join the crew",
    "login.signOut": "Sign out",
    "login.noAccount": "New here?",
    "login.haveAccount": "Already lifting?",
    "login.stamp": "Built for the strong",
    "login.name": "Name",
    "login.namePh": "Pick your name",
    "login.firstTime": "First time? The password you type becomes your password.",
    // name picker
    "name.tagline": "Pick your name to start logging 💥",
    "name.whosLifting": "Who's lifting?",
    "name.noFriends": "No members yet — ask the admin to add you.",
    "name.askAdmin": "Need a new member? Ask the admin to add them.",
    "name.namePlaceholder": "Name",
    // logger
    "log.title": "Log workout",
    "log.date": "Date",
    "log.whatTraining": "What are you training?",
    "log.orSearch": "Or search all exercises",
    "log.searchPlaceholder": "Search e.g. bench, squat, run…",
    "log.addCustom": "Add a custom {category} exercise",
    "log.newExercise": "New exercise name",
    "log.addShort": "+ Add",
    "log.noMatches": "No matches.",
    "log.duration": "Duration (min)",
    "log.distance": "Distance (km)",
    "log.sets": "Sets",
    "log.reps": "Reps",
    "log.weight": "Weight (kg)",
    "log.addToWorkout": "+ Add to workout",
    "log.thisSession": "This session ({n})",
    "log.notes": "Notes (optional)",
    "log.notesPlaceholder": "Felt strong today…",
    "log.save": "Save workout",
    "log.errPick": "Pick an exercise first",
    "log.errSetsReps": "Add sets/reps/weight",
    "log.errDuration": "Add duration or distance",
    "log.errAtLeastOne": "Add at least one exercise",
    // history
    "hist.title": "History",
    "hist.noWorkouts": "No workouts yet. Go lift! 🏋️",
    "hist.delete": "Delete",
    // progress
    "prog.title": "Progress",
    "prog.exercise": "Exercise",
    "prog.noData": "No data for {exercise} yet.",
    "prog.topDistance": "Top distance over time ({unit})",
    "prog.topWeight": "Top weight over time ({unit})",
    // leaderboard
    "lb.title": "Leaderboard",
    "lb.thisWeek": "This week — since {date}",
    "lb.volume": "💪 Lifting volume",
    "lb.cardio": "🏃 Cardio minutes",
    "lb.noFriends": "No friends yet.",
    "lb.sessions": "{n} session{s}",
    "lb.kgTotal": "kg total",
    "lb.min": "min",
    "lb.formula": "Volume = sets × reps × weight, summed across the week.",
    // admin
    "admin.title": "Admin",
    "admin.coachesOnly": "Admin only. Manage members, reset passwords, and leave star feedback.",
    "admin.notAdmin": "This area is for the admin only.",
    "admin.signInAsAdmin": "Sign in with the admin account to manage the crew.",
    "admin.backend": "Admin · Backend",
    "admin.friendCount": "{n} member{s}. Default rating is full stars.",
    "admin.members": "Members",
    "admin.addMember": "Add member",
    "admin.startingPass": "Starting password (optional)",
    "admin.optionalPassHint": "Leave blank — they'll set it on first sign-in.",
    "admin.adminBadge": "ADMIN",
    "admin.noPassYet": "no password set",
    "admin.rename": "Rename",
    "admin.remove": "Remove",
    "admin.confirmRemove": "Remove {name} and all their workouts? This can't be undone.",
    "admin.resetPass": "Reset password",
    "admin.newPassPh": "New password (blank = let them re-set it)",
    "admin.passReset": "Password updated",
    "admin.memberAdded": "Member added",
    "admin.removed": "Member removed",
    "admin.renamed": "Renamed",
    "admin.save": "Save",
    "admin.workouts": "{n} workouts",
    "admin.hideLogs": "Hide logs ▲",
    "admin.viewLogs": "View logs ▼",
    "admin.noWorkouts": "No workouts.",
    "admin.rating": "Rating",
    "admin.feedback": "Feedback",
    "admin.feedbackPlaceholder": "Nice progress on squats! Keep it up 💪",
    "admin.saveRating": "Save rating",
    "admin.ratingSaved": "Rating saved",
    // shared
    "common.loading": "Loading…",
    "notes.prefix": "📝 ",
    // categories (canonical English key -> label)
    "cat.Arms": "Arms",
    "cat.Legs": "Legs",
    "cat.Back": "Back",
    "cat.Chest": "Chest",
    "cat.Shoulders": "Shoulders",
    "cat.Core": "Core",
    "cat.Cardio": "Cardio",
  },
  zh: {
    "tab.log": "记录",
    "tab.history": "历史",
    "tab.progress": "进步",
    "tab.board": "排行",
    "tab.admin": "管理",
    "app.switchUser": "↩ 切换用户（{name}）",
    "app.workoutSaved": "训练已保存 💪",
    "app.serverDown.title": "无法连接到服务器",
    "app.serverDown.body": "页面已加载，但后端没有响应。请确认服务器正在运行，然后重试。",
    "app.retry": "重试",
    "err.title": "出错了",
    "err.body": "应用遇到意外错误。通常刷新一下就能解决。",
    "err.reload": "重新加载",
    "login.motto": "没有借口 · 只有训练",
    "login.signIn": "登录",
    "login.createAccount": "注册",
    "login.username": "用户名",
    "login.usernamePh": "例如 ironmike",
    "login.password": "密码",
    "login.passwordPh": "你的密码",
    "login.signInGo": "进入健身房",
    "login.createGo": "加入队伍",
    "login.signOut": "退出",
    "login.noAccount": "第一次来？",
    "login.haveAccount": "已经在练了？",
    "login.stamp": "为强者而生",
    "login.name": "名字",
    "login.namePh": "选择你的名字",
    "login.firstTime": "第一次登录？你输入的密码将成为你的密码。",
    "name.tagline": "选择你的名字开始记录 💥",
    "name.whosLifting": "谁在练？",
    "name.noFriends": "还没有成员——请让管理员添加你。",
    "name.askAdmin": "需要新成员？请让管理员添加。",
    "name.namePlaceholder": "名字",
    "log.title": "记录训练",
    "log.date": "日期",
    "log.whatTraining": "今天练什么？",
    "log.orSearch": "或搜索所有动作",
    "log.searchPlaceholder": "搜索，例如 卧推、深蹲、跑步…",
    "log.addCustom": "添加自定义{category}动作",
    "log.newExercise": "新动作名称",
    "log.addShort": "+ 添加",
    "log.noMatches": "没有匹配项。",
    "log.duration": "时长（分钟）",
    "log.distance": "距离（公里）",
    "log.sets": "组数",
    "log.reps": "次数",
    "log.weight": "重量（公斤）",
    "log.addToWorkout": "+ 加入本次训练",
    "log.thisSession": "本次训练（{n}）",
    "log.notes": "备注（可选）",
    "log.notesPlaceholder": "今天状态不错…",
    "log.save": "保存训练",
    "log.errPick": "请先选择一个动作",
    "log.errSetsReps": "请填写组数/次数/重量",
    "log.errDuration": "请填写时长或距离",
    "log.errAtLeastOne": "请至少添加一个动作",
    "hist.title": "历史",
    "hist.noWorkouts": "还没有训练记录。去练吧！🏋️",
    "hist.delete": "删除",
    "prog.title": "进步",
    "prog.exercise": "动作",
    "prog.noData": "{exercise} 还没有数据。",
    "prog.topDistance": "最远距离随时间变化（{unit}）",
    "prog.topWeight": "最大重量随时间变化（{unit}）",
    "lb.title": "排行榜",
    "lb.thisWeek": "本周 — 自 {date} 起",
    "lb.volume": "💪 举重总量",
    "lb.cardio": "🏃 有氧分钟",
    "lb.noFriends": "还没有成员。",
    "lb.sessions": "{n} 次训练",
    "lb.kgTotal": "公斤总量",
    "lb.min": "分钟",
    "lb.formula": "总量 = 组数 × 次数 × 重量，按本周累计。",
    "admin.title": "管理",
    "admin.coachesOnly": "仅限管理员。管理成员、重置密码并给出星级反馈。",
    "admin.notAdmin": "此区域仅限管理员访问。",
    "admin.signInAsAdmin": "请用管理员账号登录以管理成员。",
    "admin.backend": "管理 · 后台",
    "admin.friendCount": "{n} 位成员。默认评分为满星。",
    "admin.members": "成员",
    "admin.addMember": "添加成员",
    "admin.startingPass": "初始密码（可选）",
    "admin.optionalPassHint": "留空——他们将在首次登录时自行设置。",
    "admin.adminBadge": "管理员",
    "admin.noPassYet": "尚未设置密码",
    "admin.rename": "重命名",
    "admin.remove": "删除",
    "admin.confirmRemove": "删除 {name} 及其所有训练记录？此操作无法撤销。",
    "admin.resetPass": "重置密码",
    "admin.newPassPh": "新密码（留空 = 让其重新设置）",
    "admin.passReset": "密码已更新",
    "admin.memberAdded": "成员已添加",
    "admin.removed": "成员已删除",
    "admin.renamed": "已重命名",
    "admin.save": "保存",
    "admin.workouts": "{n} 次训练",
    "admin.hideLogs": "隐藏记录 ▲",
    "admin.viewLogs": "查看记录 ▼",
    "admin.noWorkouts": "暂无训练。",
    "admin.rating": "评分",
    "admin.feedback": "反馈",
    "admin.feedbackPlaceholder": "深蹲进步很大，继续保持 💪",
    "admin.saveRating": "保存评分",
    "admin.ratingSaved": "评分已保存",
    "common.loading": "加载中…",
    "notes.prefix": "📝 ",
    "cat.Arms": "手臂",
    "cat.Legs": "腿部",
    "cat.Back": "背部",
    "cat.Chest": "胸部",
    "cat.Shoulders": "肩部",
    "cat.Core": "核心",
    "cat.Cardio": "有氧",
  },
};

const LANGS = ["en", "zh"];
const STORAGE_KEY = "gym_lang";

function detect() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved && LANGS.includes(saved)) return saved;
  } catch {}
  if (typeof navigator !== "undefined" && /^zh/i.test(navigator.language || "")) return "zh";
  return "en";
}

const I18nContext = createContext(null);

export function I18nProvider({ children }) {
  const [lang, setLangState] = useState(detect);

  const setLang = useCallback((l) => {
    setLangState(l);
    try { localStorage.setItem(STORAGE_KEY, l); } catch {}
  }, []);

  const toggle = useCallback(() => setLang(lang === "en" ? "zh" : "en"), [lang, setLang]);

  // t(key, vars). Falls back to English, then to the key itself.
  // For plural keys, pass { n } and use {s} in the EN string for an "s" suffix.
  const t = useCallback((key, vars = {}) => {
    const table = STRINGS[lang] || STRINGS.en;
    let str = table[key] ?? STRINGS.en[key] ?? key;
    // {s} -> English-only plural "s" based on n (Chinese ignores it)
    const s = lang === "en" && Number(vars.n) !== 1 ? "s" : "";
    str = str.replace(/\{s\}/g, s);
    for (const [k, v] of Object.entries(vars)) {
      str = str.replace(new RegExp(`\\{${k}\\}`, "g"), String(v));
    }
    return str;
  }, [lang]);

  return (
    <I18nContext.Provider value={{ lang, setLang, toggle, t }}>
      {children}
    </I18nContext.Provider>
  );
}

export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error("useI18n must be used inside <I18nProvider>");
  return ctx;
}

// Small button to flip languages; reusable.
export function LangToggle({ style }) {
  const { lang, toggle } = useI18n();
  return (
    <button
      className="btn-ghost"
      onClick={toggle}
      aria-label="Switch language"
      style={{ flex: "0 0 auto", padding: "8px 12px", fontSize: 13, ...style }}
    >
      {lang === "en" ? "中文" : "EN"}
    </button>
  );
}

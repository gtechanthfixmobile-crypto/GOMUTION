// users_page_assets/streams/auth.js
const SESSION_KEY = "gomution_stream_session_v1";

const defaultSession = {
  userKey: "gomution_user_precious_ifeanyichukwu_godfrey",
  handle: "@gomo",
  role: "Student",
  deviceSecretHint: "local-session-vault"
};

function loadSession() {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return { ...defaultSession };
    return { ...defaultSession, ...JSON.parse(raw) };
  } catch (_) {
    return { ...defaultSession };
  }
}

function saveSession(next) {
  try {
    localStorage.setItem(SESSION_KEY, JSON.stringify(next));
  } catch (_) {}
}

export const authState = {
  getSession: loadSession,
  getActiveUserKey() {
    return loadSession().userKey;
  },
  getHandle() {
    return loadSession().handle;
  },
  getActiveRole() {
    return loadSession().role;
  },
  setActiveRole(role) {
    const next = loadSession();
    next.role = role === "Professional" ? "Professional" : "Student";
    saveSession(next);
    return next.role;
  },
  setUserIdentity({ userKey, handle }) {
    const next = loadSession();
    if (userKey) next.userKey = String(userKey).trim();
    if (handle) next.handle = String(handle).trim();
    saveSession(next);
    return next;
  },
  getVaultPassphrase() {
    const s = loadSession();
    return `${s.userKey}:${s.deviceSecretHint}`;
  }
};

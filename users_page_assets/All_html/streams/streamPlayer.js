// users_page_assets/streams/streamState.js
const listeners = new Set();

const state = {
  activeId: null,
  status: "idle", // idle | buffering | playing | paused | error
  reconnectAttempts: 0,
  bitrateKbps: null,
  updatedAt: Date.now()
};

function emit() {
  const snap = { ...state };
  for (const fn of listeners) {
    try { fn(snap); } catch (_) {}
  }
}

export const streamState = {
  getSnapshot() {
    return { ...state };
  },
  subscribe(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  },
  setActive(activeId, status = "playing") {
    state.activeId = activeId;
    state.status = status;
    state.updatedAt = Date.now();
    emit();
  },
  setStatus(status) {
    state.status = status;
    state.updatedAt = Date.now();
    emit();
  },
  recordReconnect(attempt) {
    state.reconnectAttempts = attempt;
    state.updatedAt = Date.now();
    emit();
  },
  resetReconnect() {
    state.reconnectAttempts = 0;
    state.updatedAt = Date.now();
    emit();
  }
};

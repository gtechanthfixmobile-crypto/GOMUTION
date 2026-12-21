/**
 * GOMUTION — manifest.js
 * Cycling User Connection (TDM subscription rotation), offline disconnect guard,
 * per-user namespace isolation (6.6 MB cap), and IndexedDB delta replay.
 */

const DEFAULT_CONFIG = Object.freeze({
  databaseURL: "https://YOUR-PROJECT-ID.firebaseio.com",
  userKey: "gomution_user_precious_ifeanyichukwu_godfrey",
  quotaLimitBytes: Math.floor(6.6 * 1024 * 1024), // 6.6 MB real/local info cap
  maxConcurrentSockets: 80, // Safe headroom under 100 RTDB free-tier cap
  slotDurationMs: 12000, // Time-division slot per active user cohort
  cohortCount: 3, // e.g., 3 cohorts -> ~300 users rotated in windows
  dbName: "gomution_manifest_db",
  queueStore: "delta_queue",
  paths: Object.freeze({
    videos: "gomution/streamVideos",
    repos: "gomution/streamRepos",
    certs: "gomution/projectCertificates",
    history: "gomution/userSearchHistory"
  })
});

export class GomutionManifestController {
  constructor(options = {}) {
    this.cfg = {
      ...DEFAULT_CONFIG,
      ...options,
      paths: { ...DEFAULT_CONFIG.paths, ...(options.paths || {}) }
    };

    this.state = {
      online: typeof navigator !== "undefined" ? navigator.onLine : true,
      activeSocket: false,
      activePath: null,
      cohortIndex: 0,
      socketAbort: null,
      timerId: null,
      listeners: new Set()
    };

    this._bindNetworkEvents();
  }

  subscribe(fn) {
    this.state.listeners.add(fn);
    return () => this.state.listeners.delete(fn);
  }

  _emit(event, payload = {}) {
    for (const fn of this.state.listeners) {
      try {
        fn({ event, payload, state: this.getSnapshot() });
      } catch (_) {}
    }
  }

  getSnapshot() {
    return {
      userKey: this.cfg.userKey,
      online: this.state.online,
      activeSocket: this.state.activeSocket,
      activePath: this.state.activePath,
      cohortIndex: this.state.cohortIndex
    };
  }

  // Deterministic cohort assignment (0 .. cohortCount - 1)
  getUserCohort(userKey = this.cfg.userKey) {
    let hash = 0;
    for (let i = 0; i < userKey.length; i++) {
      hash = (hash * 31 + userKey.charCodeAt(i)) >>> 0;
    }
    return hash % this.cfg.cohortCount;
  }

  // User-space storage quota guard (6.6 MB budget)
  readUserSpace() {
    try {
      const raw = localStorage.getItem(this.cfg.userKey);
      return raw ? JSON.parse(raw) : {};
    } catch (_) {
      return {};
    }
  }

  writeUserSpace(patch) {
    const current = this.readUserSpace();
    const next = { ...current, ...patch, updatedAt: Date.now() };
    const serialized = JSON.stringify(next);
    const bytes = new Blob([serialized]).size;

    if (bytes > this.cfg.quotaLimitBytes) {
      this._emit("quota_exceeded", { bytes, limit: this.cfg.quotaLimitBytes });
      return false;
    }

    try {
      localStorage.setItem(this.cfg.userKey, serialized);
      this._emit("user_space_saved", { bytes, limit: this.cfg.quotaLimitBytes });
      return true;
    } catch (_) {
      this._emit("quota_exceeded", { bytes, limit: this.cfg.quotaLimitBytes });
      return false;
    }
  }

  // IndexedDB offline delta queue
  _openDB() {
    return new Promise((resolve, reject) => {
      const req = indexedDB.open(this.cfg.dbName, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(this.cfg.queueStore)) {
          db.createObjectStore(this.cfg.queueStore, { keyPath: "id" });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  async enqueueDelta(path, action, data) {
    const entry = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      userKey: this.cfg.userKey,
      path,
      action,
      data,
      createdAt: Date.now()
    };
    const db = await this._openDB();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(this.cfg.queueStore, "readwrite");
      tx.objectStore(this.cfg.queueStore).put(entry);
      tx.oncomplete = resolve;
      tx.onerror = () => reject(tx.error);
    });
    this._emit("delta_queued", entry);
    return entry.id;
  }

  // Disconnect live stream immediately on offline / hidden tab
  disconnectStream(reason = "offline") {
    if (this.state.socketAbort) {
      this.state.socketAbort.abort();
      this.state.socketAbort = null;
    }
    this.state.activeSocket = false;
    this.state.activePath = null;
    this._emit("stream_disconnected", { reason });
  }

  // Time-division multiplexed SSE/REST cycle for a single stream path
  async _pullCycle(path) {
    if (!this.state.online || document.hidden) {
      this.disconnectStream(document.hidden ? "hidden" : "offline");
      return null;
    }

    const userCohort = this.getUserCohort();
    const isMySlot = this.state.cohortIndex === userCohort;

    // Non-active cohorts stay off live sockets and use lightweight cached/REST reads
    if (!isMySlot) {
      this.disconnectStream("cohort_idle");
      return this._fetchRestSnapshot(path);
    }

    this.disconnectStream("rotate_refresh");
    const controller = new AbortController();
    this.state.socketAbort = controller;
    this.state.activeSocket = true;
    this.state.activePath = path;
    this._emit("stream_connected", { path, cohortIndex: this.state.cohortIndex });

    try {
      const data = await this._fetchRestSnapshot(path, controller.signal);
      if (data) {
        this.writeUserSpace({ lastStreamCache: { path, data, cachedAt: Date.now() } });
      }
      return data;
    } catch (err) {
      if (err.name !== "AbortError") {
        this._emit("stream_error", { path, error: err.message });
      }
      return null;
    } finally {
      if (this.state.socketAbort === controller) {
        this.state.activeSocket = false;
        this.state.socketAbort = null;
      }
    }
  }

  async _fetchRestSnapshot(path, signal = null) {
    const url = `${this.cfg.databaseURL}/${path}.json`;
    const res = await fetch(url, { signal, cache: "no-store" });
    if (!res.ok) throw new Error(`RTDB HTTP ${res.status}`);
    return res.json();
  }

  // Replay queued deltas when back online
  async replayQueue(pushFn) {
    if (!this.state.online || typeof pushFn !== "function") return 0;
    const db = await this._openDB();
    const entries = await new Promise((resolve, reject) => {
      const tx = db.transaction(this.cfg.queueStore, "readonly");
      const req = tx.objectStore(this.cfg.queueStore).getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => reject(req.error);
    });

    let sent = 0;
    for (const entry of entries) {
      if (!this.state.online) break;
      try {
        await pushFn(entry);
        const tx = db.transaction(this.cfg.queueStore, "readwrite");
        tx.objectStore(this.cfg.queueStore).delete(entry.id);
        sent += 1;
      } catch (_) {
        break;
      }
    }
    this._emit("queue_replayed", { sent, remaining: entries.length - sent });
    return sent;
  }

  startCycling(path = this.cfg.paths.videos, pushFn = null) {
    this.stopCycling();
    const tick = async () => {
      if (this.state.online && pushFn) {
        await this.replayQueue(pushFn);
      }
      await this._pullCycle(path);
      this.state.cohortIndex = (this.state.cohortIndex + 1) % this.cfg.cohortCount;
    };

    tick();
    this.state.timerId = setInterval(tick, this.cfg.slotDurationMs);
  }

  stopCycling() {
    if (this.state.timerId) {
      clearInterval(this.state.timerId);
      this.state.timerId = null;
    }
    this.disconnectStream("stopped");
  }

  _bindNetworkEvents() {
    if (typeof window === "undefined") return;

    window.addEventListener("offline", () => {
      this.state.online = false;
      this.disconnectStream("offline");
    });

    window.addEventListener("online", () => {
      this.state.online = true;
      this._emit("online");
    });

    document.addEventListener("visibilitychange", () => {
      if (document.hidden) {
        this.disconnectStream("tab_hidden");
      }
    });
  }
}

export function createManifest(options = {}) {
  return new GomutionManifestController(options);
}

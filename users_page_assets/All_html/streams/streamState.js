// users_page_assets/streams/streamState.js
const listeners = new Set();
const catalogListeners = new Set();
const subscriptionListeners = new Set();

const state = {
  activeId: null,
  status: "idle", // idle | buffering | playing | paused | error
  reconnectAttempts: 0,
  bitrateKbps: null,
  updatedAt: Date.now()
};

let catalogItems = [];
let followedCreators = new Set();
let seenSubscriptionIds = new Set();

function normalizeCreator(value) {
  return String(value || "").trim().toLowerCase();
}

function normalizeItem(item) {
  if (!item || typeof item !== "object") return null;
  const id = String(item.id ?? "").trim();
  if (!id) return null;
  return {
    ...item,
    id,
    type: item.type || (item.media || item.videoUrl ? "video" : "photo"),
    tab: item.tab || "explore",
    author: item.author || item.creator || "GOMUTION",
    title: item.title || "Untitled Stream",
    body: item.body || item.description || "",
    media: item.media || item.videoUrl || item.url || "",
    poster: item.poster || item.thumbnail || "",
    views: Number(item.views ?? 0),
    likes: Number(item.likes ?? 0),
    comments: Array.isArray(item.comments) ? item.comments : [],
    createdAt: Number(item.createdAt ?? 0),
    isFreePublic: true
  };
}

function mergeCatalog(items = []) {
  const byId = new Map();
  for (const raw of items) {
    const item = normalizeItem(raw);
    if (!item) continue;
    const prev = byId.get(item.id);
    if (!prev) {
      byId.set(item.id, item);
    } else {
      byId.set(item.id, {
        ...prev,
        ...item,
        comments: item.comments.length ? item.comments : prev.comments,
        views: Number.isFinite(item.views) ? item.views : prev.views,
        likes: Number.isFinite(item.likes) ? item.likes : prev.likes
      });
    }
  }
  return Array.from(byId.values()).sort((a, b) => b.createdAt - a.createdAt);
}

function emit() {
  const snap = { ...state };
  for (const fn of listeners) {
    try { fn(snap); } catch (_) {}
  }
}

function emitCatalog() {
  const list = catalogItems.slice();
  for (const fn of catalogListeners) {
    try { fn(list); } catch (_) {}
  }
}

function emitSubscriptions() {
  const snapshot = {
    creators: Array.from(followedCreators),
    items: streamState.getSubscriptionFeedItems(),
    unreadCount: streamState.getSubscriptionUpdateCount()
  };
  for (const fn of subscriptionListeners) {
    try { fn(snapshot); } catch (_) {}
  }
}

export const streamState = {
  getSnapshot() {
    return { ...state };
  },
  subscribe(fn, { immediate = false } = {}) {
    if (typeof fn !== "function") return () => {};
    listeners.add(fn);
    if (immediate) {
      try { fn({ ...state }); } catch (_) {}
    }
    return () => listeners.delete(fn);
  },
  setActive(activeId, status = "playing") {
    if (state.activeId === activeId && state.status === status) return;
    state.activeId = activeId;
    state.status = status;
    state.updatedAt = Date.now();
    emit();
  },
  setStatus(status) {
    if (state.status === status) return;
    state.status = status;
    state.updatedAt = Date.now();
    emit();
  },
  setBitrate(bitrateKbps) {
    const next = typeof bitrateKbps === "number" && Number.isFinite(bitrateKbps) ? bitrateKbps : null;
    if (state.bitrateKbps === next) return;
    state.bitrateKbps = next;
    state.updatedAt = Date.now();
    emit();
  },
  recordReconnect(attempt) {
    const next = Number(attempt) || 0;
    if (state.reconnectAttempts === next) return;
    state.reconnectAttempts = next;
    state.updatedAt = Date.now();
    emit();
  },
  resetReconnect() {
    if (state.reconnectAttempts === 0) return;
    state.reconnectAttempts = 0;
    state.updatedAt = Date.now();
    emit();
  },

  // Full public catalog (no paywalls, no owner-only filtering)
  getItems() {
    return catalogItems.slice();
  },
  getById(id) {
    const target = String(id ?? "");
    return catalogItems.find((item) => item.id === target) || null;
  },
  setItems(items = []) {
    catalogItems = mergeCatalog(items);
    emitCatalog();
    emitSubscriptions();
  },
  upsertItems(items = []) {
    catalogItems = mergeCatalog([...catalogItems, ...(Array.isArray(items) ? items : [])]);
    emitCatalog();
    emitSubscriptions();
  },
  subscribeItems(fn, { immediate = false } = {}) {
    if (typeof fn !== "function") return () => {};
    catalogListeners.add(fn);
    if (immediate) {
      try { fn(catalogItems.slice()); } catch (_) {}
    }
    return () => catalogListeners.delete(fn);
  },

  // Free creator follow / new-update feed (no payment required)
  setFollowedCreators(creators = []) {
    const next = new Set();
    for (const c of Array.isArray(creators) ? creators : []) {
      const key = normalizeCreator(c);
      if (key) next.add(key);
    }
    followedCreators = next;
    emitSubscriptions();
  },
  isFollowingCreator(creator) {
    return followedCreators.has(normalizeCreator(creator));
  },
  getFollowedCreators() {
    return Array.from(followedCreators);
  },
  getSubscriptionFeedItems() {
    if (followedCreators.size === 0) return [];
    return catalogItems
      .filter((item) => followedCreators.has(normalizeCreator(item.author || item.creator)))
      .map((item) => ({
        ...item,
        isSubscriptionUpdate: true,
        isUnreadUpdate: !seenSubscriptionIds.has(item.id)
      }));
  },
  getSubscriptionUpdateCount() {
    return this.getSubscriptionFeedItems().filter((item) => item.isUnreadUpdate).length;
  },
  markSubscriptionsSeen(ids = null) {
    if (Array.isArray(ids)) {
      for (const id of ids) seenSubscriptionIds.add(String(id));
    } else {
      for (const item of this.getSubscriptionFeedItems()) {
        seenSubscriptionIds.add(item.id);
      }
    }
    emitSubscriptions();
  },
  subscribeSubscriptions(fn, { immediate = false } = {}) {
    if (typeof fn !== "function") return () => {};
    subscriptionListeners.add(fn);
    if (immediate) {
      try {
        fn({
          creators: Array.from(followedCreators),
          items: this.getSubscriptionFeedItems(),
          unreadCount: this.getSubscriptionUpdateCount()
        });
      } catch (_) {}
    }
    return () => subscriptionListeners.delete(fn);
  }
};

// users_page_assets/streams/services.js
import { authState } from "./auth.js";
import { encryptJsonAesGcm, decryptJsonAesGcm, buildRtdbPath, SCHEMA_PATHS } from "./schema.js";

const DB_NAME = "gomution_streams_services_db";
const STORE_QUEUE = "encrypted_delta_queue";
const STORE_CATALOG = "videos_catalog_cache";

let dbPromise = null;
const metricListeners = new Set();
let rtdbUnsubscribe = null;

function openDb() {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve) => {
    try {
      const req = indexedDB.open(DB_NAME, 2);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_QUEUE)) {
          db.createObjectStore(STORE_QUEUE, { keyPath: "key" });
        }
        if (!db.objectStoreNames.contains(STORE_CATALOG)) {
          db.createObjectStore(STORE_CATALOG, { keyPath: "id" });
        }
      };
      req.onblocked = () => resolve(null);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch (_) {
      resolve(null);
    }
  });
  return dbPromise;
}

function getRtdbConfig() {
  const cfg = globalThis.__GOMUTION_RTDB__ || globalThis.GOMUTION_CONFIG?.rtdb || null;
  if (cfg?.databaseURL) return cfg;
  const metaUrl = document.querySelector?.('meta[name="gomution-rtdb-url"]')?.content?.trim();
  return metaUrl ? { databaseURL: metaUrl.replace(/\/+$/, "") } : null;
}

function normalizeVideosPayload(payload) {
  if (!payload) return [];
  const entries = Array.isArray(payload)
    ? payload.map((v, idx) => [v?.id ?? `vid-${idx}`, v])
    : Object.entries(payload);

  return entries
    .filter(([key, val]) => key !== "deltas" && val && typeof val === "object")
    .map(([id, v]) => ({
      id: String(v.id || id),
      type: v.type || (v.media || v.videoUrl ? "video" : "photo"),
      tab: v.tab || "explore",
      author: v.author || v.creator || "GOMUTION",
      title: v.title || "Untitled Stream",
      body: v.body || v.description || "",
      media: v.media || v.videoUrl || v.url || "",
      poster: v.poster || v.thumbnail || "",
      views: Number(v.views ?? 0),
      likes: Number(v.likes ?? 0),
      comments: Array.isArray(v.comments) ? v.comments : [],
      createdAt: Number(v.createdAt ?? 0)
    }))
    .sort((a, b) => b.createdAt - a.createdAt);
}

async function readCachedCatalog() {
  const db = await openDb();
  if (!db || !db.objectStoreNames.contains(STORE_CATALOG)) return [];
  return new Promise((resolve) => {
    const tx = db.transaction(STORE_CATALOG, "readonly");
    const req = tx.objectStore(STORE_CATALOG).getAll();
    req.onsuccess = () => resolve(Array.isArray(req.result) ? req.result : []);
    req.onerror = () => resolve([]);
  });
}

async function writeCachedCatalog(items) {
  const db = await openDb();
  if (!db || !db.objectStoreNames.contains(STORE_CATALOG) || !Array.isArray(items)) return;
  return new Promise((resolve) => {
    const tx = db.transaction(STORE_CATALOG, "readwrite");
    const store = tx.objectStore(STORE_CATALOG);
    for (const item of items) {
      if (item?.id) store.put(item);
    }
    tx.oncomplete = () => resolve(true);
    tx.onerror = () => resolve(false);
  });
}

async function fetchVideosRest() {
  const cfg = getRtdbConfig();
  if (!cfg?.databaseURL || !navigator.onLine) return null;
  const path = buildRtdbPath(SCHEMA_PATHS.videos);
  const url = `${cfg.databaseURL}/${String(path).replace(/^\/+/, "")}.json`;
  const res = await fetch(url, { cache: "no-store" });
  if (!res.ok) return null;
  return res.json();
}

export const services = {
  /**
   * Non-blocking startup warm-up: opens IndexedDB and refreshes catalog in background.
   */
  prewarm() {
    const task = () => {
      openDb().catch(() => {});
      if (navigator.onLine) {
        this.fetchAllVideos({ preferCache: false }).catch(() => {});
      }
    };
    if (typeof requestIdleCallback === "function") {
      requestIdleCallback(task, { timeout: 300 });
    } else {
      setTimeout(task, 0);
    }
  },

  /**
   * Fetches ALL stored videos from RTDB (with IndexedDB cache fallback),
   * never restricting results to the current user's own uploads.
   */
  async fetchAllVideos({ preferCache = true } = {}) {
    const cached = preferCache ? await readCachedCatalog() : [];
    try {
      const raw = await fetchVideosRest();
      if (raw) {
        const items = normalizeVideosPayload(raw);
        await writeCachedCatalog(items);
        const metricsMap = Object.fromEntries(
          items.map((v) => [v.id, { views: v.views, likes: v.likes }])
        );
        for (const cb of metricListeners) cb(metricsMap, items);
        return items;
      }
    } catch (_) {
      // Fall through to cached catalog
    }
    return cached.length ? cached : await readCachedCatalog();
  },

  /**
   * Subscribes to live RTDB video metrics (and full catalog updates if SDK adapter is attached).
   * Matches the hook expected by feed-normal.html.
   */
  subscribeFeedMetrics(callback) {
    if (typeof callback !== "function") return () => {};
    metricListeners.add(callback);

    const cfg = getRtdbConfig();
    if (!rtdbUnsubscribe && typeof cfg?.subscribe === "function") {
      rtdbUnsubscribe = cfg.subscribe(buildRtdbPath(SCHEMA_PATHS.videos), (raw) => {
        const items = normalizeVideosPayload(raw);
        writeCachedCatalog(items).catch(() => {});
        const metricsMap = Object.fromEntries(
          items.map((v) => [v.id, { views: v.views, likes: v.likes }])
        );
        for (const cb of metricListeners) cb(metricsMap, items);
      });
    }

    // Seed once from REST/cache on first subscriber
    this.fetchAllVideos({ preferCache: true }).catch(() => {});

    return () => {
      metricListeners.delete(callback);
      if (metricListeners.size === 0 && typeof rtdbUnsubscribe === "function") {
        rtdbUnsubscribe();
        rtdbUnsubscribe = null;
      }
    };
  },

  async enqueueDelta(delta) {
    const db = await openDb();
    if (!db) return false;
    const passphrase = authState.getVaultPassphrase?.();
    if (!passphrase) return false;

    const key = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const record = {
      key,
      path: buildRtdbPath(SCHEMA_PATHS.videos, "deltas", key),
      createdAt: Date.now(),
      encrypted: await encryptJsonAesGcm(delta, passphrase)
    };
    return new Promise((resolve) => {
      const tx = db.transaction(STORE_QUEUE, "readwrite");
      tx.objectStore(STORE_QUEUE).put(record);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
    });
  },

  async getQueueCount() {
    const db = await openDb();
    if (!db) return 0;
    return new Promise((resolve) => {
      const tx = db.transaction(STORE_QUEUE, "readonly");
      const req = tx.objectStore(STORE_QUEUE).count();
      req.onsuccess = () => resolve(req.result || 0);
      req.onerror = () => resolve(0);
    });
  },

  async drainQueue(senderFn) {
    if (!navigator.onLine) return { flushed: 0, remaining: await this.getQueueCount() };
    const db = await openDb();
    if (!db) return { flushed: 0, remaining: 0 };
    const passphrase = authState.getVaultPassphrase?.();
    if (!passphrase) return { flushed: 0, remaining: await this.getQueueCount() };

    const entries = await new Promise((resolve) => {
      const tx = db.transaction(STORE_QUEUE, "readonly");
      const req = tx.objectStore(STORE_QUEUE).getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => resolve([]);
    });

    let flushed = 0;
    for (const entry of entries) {
      try {
        const delta = await decryptJsonAesGcm(entry.encrypted, passphrase);
        if (typeof senderFn === "function") await senderFn(entry.path, delta);
        await new Promise((resolve) => {
          const tx = db.transaction(STORE_QUEUE, "readwrite");
          tx.objectStore(STORE_QUEUE).delete(entry.key);
          tx.oncomplete = resolve;
          tx.onerror = resolve;
        });
        flushed += 1;
      } catch (_) {
        break;
      }
    }
    return { flushed, remaining: await this.getQueueCount() };
  }
};

services.prewarm();

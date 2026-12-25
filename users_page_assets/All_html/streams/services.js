// users_page_assets/streams/services.js
import { authState } from "./auth.js";
import { encryptJsonAesGcm, decryptJsonAesGcm, buildRtdbPath, SCHEMA_PATHS } from "./schema.js";

const DB_NAME = "gomution_streams_services_db";
const STORE_QUEUE = "encrypted_delta_queue";

function openDb() {
  return new Promise((resolve) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_QUEUE)) {
        db.createObjectStore(STORE_QUEUE, { keyPath: "key" });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => resolve(null);
  });
}

export const services = {
  async enqueueDelta(delta) {
    const db = await openDb();
    if (!db) return false;
    const key = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const passphrase = authState.getVaultPassphrase();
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
    const passphrase = authState.getVaultPassphrase();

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

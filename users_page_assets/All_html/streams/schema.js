// users_page_assets/streams/schema.js
export const SCHEMA_PATHS = Object.freeze({
  videos: "streams/catalog",
  manifests: "streams/manifests",
  userState: "users/state",
  streamSettings: "users/streamSettings",
  messages: "chats/rooms",
  searchIndex: "searchIndex/items"
});

const DEFAULT_TTL_MS = 1000 * 60 * 60 * 24; // 24h

export function sanitizePathSegment(seg) {
  return String(seg ?? "").replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 80) || "default";
}

export function buildRtdbPath(basePath, ...segments) {
  const cleanBase = String(basePath || "misc").replace(/^\/+|\/+$/g, "");
  const cleanSegs = segments.filter(Boolean).map(sanitizePathSegment);
  return [cleanBase, ...cleanSegs].join("/");
}

export function isExpired(envelope, now = Date.now()) {
  if (!envelope || typeof envelope.expiresAt !== "number") return false;
  return now > envelope.expiresAt;
}

export function pruneExpiredMap(recordMap = {}, now = Date.now()) {
  const next = {};
  for (const [key, val] of Object.entries(recordMap)) {
    if (!isExpired(val, now)) next[key] = val;
  }
  return next;
}

export function validateFeedItem(item) {
  if (!item || typeof item !== "object") return false;
  return Boolean(item.id && item.title && item.author);
}

export function buildValidatedStoreEnvelope({
  path = SCHEMA_PATHS.userState,
  payload = {},
  userKey = "gomution_active_user",
  quotaLimitBytes = 6.6 * 1024 * 1024,
  ttlMs = DEFAULT_TTL_MS
}) {
  const envelope = {
    v: 2,
    path: String(path),
    userKey: sanitizePathSegment(userKey),
    updatedAt: Date.now(),
    expiresAt: Date.now() + Math.max(1000, Number(ttlMs) || DEFAULT_TTL_MS),
    payload
  };
  const serialized = JSON.stringify({ envelope });
  const bytes = new Blob([serialized]).size;
  if (bytes > quotaLimitBytes) {
    return { envelope, bytes, exceeded: true };
  }
  return { envelope, bytes, exceeded: false };
}

// Web Crypto AES-256-GCM helpers (for local/IndexedDB envelope protection)
export async function deriveAesKey(passphrase, saltBytes) {
  const enc = new TextEncoder();
  const baseKey = await crypto.subtle.importKey(
    "raw",
    enc.encode(String(passphrase)),
    "PBKDF2",
    false,
    ["deriveKey"]
  );
  return crypto.subtle.deriveKey(
    { name: "PBKDF2", salt: saltBytes, iterations: 120000, hash: "SHA-256" },
    baseKey,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"]
  );
}

export async function encryptJsonAesGcm(obj, passphrase) {
  if (!globalThis.crypto?.subtle) {
    return { cipher: "plain-fallback", data: btoa(unescape(encodeURIComponent(JSON.stringify(obj)))) };
  }
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await deriveAesKey(passphrase, salt);
  const encoded = new TextEncoder().encode(JSON.stringify(obj));
  const ct = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, encoded);
  return {
    cipher: "AES-256-GCM-PBKDF2",
    salt: Array.from(salt),
    iv: Array.from(iv),
    data: Array.from(new Uint8Array(ct))
  };
}

export async function decryptJsonAesGcm(bundle, passphrase) {
  if (!bundle || bundle.cipher === "plain-fallback") {
    const raw = decodeURIComponent(escape(atob(bundle?.data || "")));
    return JSON.parse(raw || "null");
  }
  const salt = new Uint8Array(bundle.salt);
  const iv = new Uint8Array(bundle.iv);
  const data = new Uint8Array(bundle.data);
  const key = await deriveAesKey(passphrase, salt);
  const plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv }, key, data);
  return JSON.parse(new TextDecoder().decode(plain));
}

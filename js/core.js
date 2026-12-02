(function (window) {
  "use strict";

  const BASE_QUOTA = 500 * 1024;
  const BOOST_QUOTA = 3 * 1024 * 1024;
  const AUTO_BOOST_THRESHOLD_BYTES = 1024;
  const MAX_UPLOAD_BYTES = 100 * 1024 * 1024;
  const ONLINE_MS = 90 * 1000;
  const SESSION_STORAGE_KEY = "gomution_device_session_v5";
  const REMEMBER_PREF_KEY = "gomution_remember_pref_v5";
  const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;
  const GITHUB_FALLBACK_FAVICON = "https://raw.githubusercontent.com/godfreyanthony3245eng-lab/gomution/main/167.png";

  const ALLOWED_MIME = {
    image: ["image/jpeg", "image/png", "image/webp", "image/gif"],
    video: ["video/mp4", "video/webm", "video/quicktime"],
    audio: ["audio/mpeg", "audio/mp3", "audio/wav", "audio/ogg", "audio/webm", "audio/mp4", "audio/aac"],
    pdf: ["application/pdf"],
    text: ["text/plain", "text/markdown", "application/json", "text/csv"]
  };

  let cachedDbUrl = null;

  function ensureBrandAssets() {
    const probe = new Image();
    probe.onerror = () => {
      document.querySelectorAll("link[rel*='icon']").forEach((node) => {
        node.href = GITHUB_FALLBACK_FAVICON;
      });
      document.querySelectorAll(".brand-icon img").forEach((img) => {
        img.style.display = "block";
        img.src = GITHUB_FALLBACK_FAVICON;
      });
    };
    probe.src = "/167.png";
  }

  function cleanHandle(v) {
    return String(v || "").trim().toLowerCase().replace(/[^a-z0-9_]/g, "");
  }

  function cleanEmail(v) {
    return String(v || "").trim().toLowerCase();
  }

  function isEmail(v) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
  }

  function isSafeMediaUrl(url) {
    if (!url || typeof url !== "string") return false;
    const trimmed = url.trim();
    return /^data:(image|video|audio|application\/pdf)\/[a-zA-Z0-9.+-]+;base64,[A-Za-z0-9+/=]+$/i.test(trimmed) ||
      /^https:\/\//i.test(trimmed);
  }

  function parseRecord(raw, fallbackId) {
    if (!raw) return null;
    let obj = null;
    if (typeof raw === "string") {
      try { obj = JSON.parse(raw); } catch (_e) { return null; }
    } else if (typeof raw === "object") {
      obj = raw;
    }
    if (!obj || typeof obj !== "object") return null;
    return { id: obj.id || fallbackId, ...obj };
  }

  function formatBytes(b) {
    const n = Number(b) || 0;
    if (n < 1024) return n + " B";
    if (n < 1024 * 1024) return (n / 1024).toFixed(1) + " KB";
    return (n / (1024 * 1024)).toFixed(2) + " MB";
  }

  function byteSize(v) {
    try {
      return new TextEncoder().encode(typeof v === "string" ? v : JSON.stringify(v)).length;
    } catch (_e) {
      return String(v || "").length;
    }
  }

  function isOnline(u) {
    if (!u || u.showOnline === false || !u.lastSeen) return false;
    return Date.now() - Number(u.lastSeen) <= ONLINE_MS;
  }

  function presenceText(ts, show = true) {
    if (show === false || !ts) return "Offline";
    const diff = Date.now() - Number(ts);
    if (diff <= ONLINE_MS) return "online";
    const m = Math.floor(diff / 60000);
    if (m < 60) return `last seen ${m}m ago`;
    const h = Math.floor(m / 60);
    if (h < 24) return `last seen ${h}h ago`;
    return `last seen ${new Date(ts).toLocaleDateString()}`;
  }

  function checkPass(p) {
    const rules = {
      len: p.length >= 8,
      upper: /[A-Z]/.test(p),
      num: /[0-9]/.test(p),
      sym: /[^A-Za-z0-9]/.test(p)
    };
    const score = Object.values(rules).filter(Boolean).length;
    return { rules, score, ok: rules.len && rules.upper && rules.num };
  }

  function generateSessionToken() {
    const bytes = new Uint8Array(24);
    crypto.getRandomValues(bytes);
    return Array.from(bytes).map((b) => b.toString(16).padStart(2, "0")).join("");
  }

  async function sha256Hex(text) {
    const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
    return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
  }

  function saveDeviceSession(handle, email, sessionToken, persistLongTerm) {
    const payload = JSON.stringify({
      handle: cleanHandle(handle),
      email: cleanEmail(email),
      sessionToken: String(sessionToken || ""),
      savedAt: Date.now(),
      expiresAt: Date.now() + SESSION_TTL_MS
    });
    try {
      sessionStorage.setItem(SESSION_STORAGE_KEY, payload);
      if (persistLongTerm) localStorage.setItem(SESSION_STORAGE_KEY, payload);
      else localStorage.removeItem(SESSION_STORAGE_KEY);
    } catch (_e) {}
  }

  function readDeviceSession() {
    try {
      const raw = localStorage.getItem(SESSION_STORAGE_KEY) || sessionStorage.getItem(SESSION_STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || !parsed.handle || !parsed.sessionToken) {
        clearDeviceSession();
        return null;
      }
      if (parsed.expiresAt && Date.now() > Number(parsed.expiresAt)) {
        clearDeviceSession();
        return null;
      }
      return parsed;
    } catch (_e) {
      clearDeviceSession();
      return null;
    }
  }

  function clearDeviceSession() {
    try {
      localStorage.removeItem(SESSION_STORAGE_KEY);
      sessionStorage.removeItem(SESSION_STORAGE_KEY);
    } catch (_e) {}
  }

  function parseFirebaseConfig(raw) {
    if (!raw) throw new Error("Missing Firebase configuration.");
    if (typeof raw === "object") return raw;
    let s = String(raw).trim();
    s = s.replace(/^(?:const|let|var)\s+firebaseConfig\s*=\s*/i, "");
    s = s.replace(/^\/\/[^\n]*\n?/gm, "").trim();
    if (s.endsWith(";")) s = s.slice(0, -1).trim();
    try { return JSON.parse(s); } catch (_e) {
      return JSON.parse(s.replace(/([{,]\s*)([A-Za-z0-9_]+)\s*:/g, '$1"$2":'));
    }
  }

  async function initDatabase() {
    if (cachedDbUrl) return cachedDbUrl;
    const res = await fetch("/config", { cache: "no-store" });
    if (!res.ok) throw new Error("Configuration request failed (" + res.status + ").");
    const j = await res.json();
    const raw = j && (j.FIREBASE_Config ?? j.FIREBASE_CONFIG ?? j.firebaseConfig);
    const cfg = parseFirebaseConfig(raw);
    if (!cfg || !cfg.databaseURL) throw new Error("Database URL missing.");
    const clean = String(cfg.databaseURL).trim().replace(/\/+$/, "");
    if (!/^https?:\/\//i.test(clean)) throw new Error("Invalid database URL.");
    cachedDbUrl = clean;
    return cachedDbUrl;
  }

  async function rtdb(path, method = "GET", body = null) {
    const dbUrl = await initDatabase();
    const payloadBody = body === null || method === "GET"
      ? undefined
      : typeof body === "string"
        ? body
        : JSON.stringify(body);
    const res = await fetch(`${dbUrl}/${String(path).replace(/^\/+/, "")}.json`, {
      method,
      headers: { "Content-Type": "application/json" },
      body: payloadBody
    });
    let data = null;
    try { data = await res.json(); } catch (_e) { data = null; }
    if (!res.ok) throw new Error(data && data.error ? data.error : `Request failed (${res.status})`);
    if (data && typeof data === "object" && typeof data.error === "string") throw new Error(data.error);
    return data;
  }

  async function requireSession(redirectTo = "./auth.html") {
    const saved = readDeviceSession();
    if (!saved) {
      if (redirectTo) window.location.href = redirectTo;
      return null;
    }
    try {
      const rec = await rtdb(`users/${saved.handle}`, "GET");
      if (!rec || !rec.sessionToken || rec.sessionToken !== saved.sessionToken) {
        clearDeviceSession();
        if (redirectTo) window.location.href = redirectTo;
        return null;
      }
      return { handle: saved.handle, email: rec.email || saved.email || "", profile: rec };
    } catch (_e) {
      return { handle: saved.handle, email: saved.email || "", profile: null };
    }
  }

  function detectMediaKind(file, chosen) {
    if (chosen && chosen !== "auto") return chosen;
    const mime = String(file.type || "").toLowerCase();
    const ext = (file.name.split(".").pop() || "").toLowerCase();
    if (ALLOWED_MIME.image.includes(mime) || ["jpg", "jpeg", "png", "webp", "gif"].includes(ext)) return "image";
    if (ALLOWED_MIME.video.includes(mime) || ["mp4", "webm", "mov"].includes(ext)) return "video";
    if (ALLOWED_MIME.audio.includes(mime) || ["mp3", "wav", "ogg", "m4a", "aac"].includes(ext)) return "audio";
    if (ALLOWED_MIME.pdf.includes(mime) || ext === "pdf") return "pdf";
    if (ALLOWED_MIME.text.includes(mime) || ["txt", "md", "json", "csv"].includes(ext)) return "text";
    throw new Error("Unsupported file type.");
  }

  function readAsDataUrl(f) {
    return new Promise((res, rej) => {
      const r = new FileReader();
      r.onload = () => res(String(r.result || ""));
      r.onerror = () => rej(new Error("Could not read file."));
      r.readAsDataURL(f);
    });
  }

  function readAsText(f) {
    return new Promise((res, rej) => {
      const r = new FileReader();
      r.onload = () => res(String(r.result || ""));
      r.onerror = () => rej(new Error("Could not read text file."));
      r.readAsText(f);
    });
  }

  async function processAttachment(file, chosen, notes) {
    if (!file) return null;
    if (file.size > MAX_UPLOAD_BYTES) {
      throw new Error(`File exceeds 100 MB limit (${formatBytes(file.size)} selected).`);
    }
    const mime = String(file.type || "").toLowerCase();
    const kind = detectMediaKind(file, chosen);
    const valid = ALLOWED_MIME[kind] || [];
    if (mime && valid.length && !valid.includes(mime)) {
      throw new Error(`Selected file type (${mime}) does not match ${kind}.`);
    }
    if (kind === "text") {
      return { kind: "text", dataUrl: "", textContent: (await readAsText(file)) || notes, fileName: file.name };
    }
    if (kind === "pdf") {
      const header = new TextDecoder().decode(await file.slice(0, 5).arrayBuffer());
      if (header !== "%PDF-") throw new Error("Invalid PDF file header.");
      return { kind: "pdf", dataUrl: await readAsDataUrl(file), textContent: "", fileName: file.name };
    }
    return { kind, dataUrl: await readAsDataUrl(file), textContent: "", fileName: file.name };
  }

  function startHeartbeat(handle) {
    if (!handle) return;
    const beat = async () => {
      try {
        const show = await rtdb(`users/${handle}/showOnline`, "GET");
        if (show !== false) {
          await rtdb(`users/${handle}/lastSeen`, "PUT", Date.now());
        }
      } catch (_e) {}
    };
    beat();
    return setInterval(beat, 25000);
  }

  window.GomutionCore = {
    BASE_QUOTA,
    BOOST_QUOTA,
    AUTO_BOOST_THRESHOLD_BYTES,
    MAX_UPLOAD_BYTES,
    REMEMBER_PREF_KEY,
    ensureBrandAssets,
    cleanHandle,
    cleanEmail,
    isEmail,
    isSafeMediaUrl,
    parseRecord,
    formatBytes,
    byteSize,
    isOnline,
    presenceText,
    checkPass,
    generateSessionToken,
    sha256Hex,
    saveDeviceSession,
    readDeviceSession,
    clearDeviceSession,
    initDatabase,
    rtdb,
    requireSession,
    processAttachment,
    startHeartbeat
  };
})(window);

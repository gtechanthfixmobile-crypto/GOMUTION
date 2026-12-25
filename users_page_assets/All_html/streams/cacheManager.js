// users_page_assets/streams/cacheManager.js
const MAX_ENTRIES = 40;
const seenMedia = new Map();

function canPrefetch() {
  const conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
  if (!conn) return true;
  return !conn.saveData && !/2g|slow-2g/.test(conn.effectiveType || "");
}

export const cacheManager = {
  preloadMedia(url) {
    if (!url || !canPrefetch()) return false;
    const key = String(url);
    if (seenMedia.has(key)) {
      seenMedia.get(key).touchedAt = Date.now();
      return true;
    }

    if (seenMedia.size >= MAX_ENTRIES) {
      const oldestKey = seenMedia.keys().next().value;
      seenMedia.delete(oldestKey);
    }

    seenMedia.set(key, { url: key, touchedAt: Date.now() });

    if (/\.(png|jpe?g|webp|gif)(\?|$)/i.test(key)) {
      const img = new Image();
      img.decoding = "async";
      img.src = key;
    }
    return true;
  },
  has(url) {
    return seenMedia.has(String(url));
  },
  clear() {
    seenMedia.clear();
  }
};

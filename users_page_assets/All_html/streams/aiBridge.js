// users_page_assets/streams/aiBridge.js
const ENDPOINT = "/functions/gomo-webhook";
let activeController = null;

export const aiBridge = {
  abort() {
    if (activeController) {
      activeController.abort();
      activeController = null;
    }
  },
  async query(prompt, context = {}) {
    this.abort();
    activeController = new AbortController();
    const timer = setTimeout(() => activeController?.abort(), 15000);
    try {
      const res = await fetch(ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt, context, ts: Date.now() }),
        signal: activeController.signal
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      return data.reply || "Received.";
    } finally {
      clearTimeout(timer);
      activeController = null;
    }
  }
};

// users_page_assets/streams/manifest.js
import { services } from "./services.js";
import { streamState } from "./streamState.js";

let flushTimer = null;
let attempt = 0;

export const manifest = {
  cohorts: Object.freeze(["cohort-asaba-edge", "cohort-lagos-edge", "cohort-global-fallback"]),
  activeCohort: "cohort-asaba-edge",

  selectCohort(index = 0) {
    this.activeCohort = this.cohorts[index % this.cohorts.length];
    return this.activeCohort;
  },

  async flushOfflineQueue(senderFn) {
    if (!navigator.onLine) return null;
    clearTimeout(flushTimer);
    try {
      const res = await services.drainQueue(senderFn);
      attempt = 0;
      streamState.resetReconnect();
      return res;
    } catch (_) {
      attempt += 1;
      streamState.recordReconnect(attempt);
      const delay = Math.min(30000, 1000 * 2 ** Math.min(attempt, 5)) + Math.floor(Math.random() * 400);
      flushTimer = setTimeout(() => this.flushOfflineQueue(senderFn), delay);
      return null;
    }
  }
};

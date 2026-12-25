// users_page_assets/streams/streamEngine.js
import { manifest } from "./manifest.js";
import { streamPlayer } from "./streamPlayer.js";
import { streamState } from "./streamState.js";

export const streamEngine = {
  init({ cohortIndex = 0 } = {}) {
    manifest.selectCohort(cohortIndex);
    window.addEventListener("online", () => manifest.flushOfflineQueue());
    window.addEventListener("pagehide", () => streamPlayer.stopAll());
    return streamState.getSnapshot();
  },
  playItem(id, videoEl) {
    streamPlayer.play(id, videoEl);
  },
  pauseItem(id, videoEl) {
    streamPlayer.pause(id, videoEl);
  }
};

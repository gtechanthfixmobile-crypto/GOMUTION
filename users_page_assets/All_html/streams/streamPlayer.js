// users_page_assets/streams/streamPlayer.js
import { streamState } from "./streamState.js";

let currentId = null;
let currentEl = null;

export const streamPlayer = {
  play(id, videoEl) {
    if (!videoEl) return;
    if (currentEl && currentEl !== videoEl) {
      currentEl.pause();
    }
    currentId = id;
    currentEl = videoEl;
    streamState.setActive(id, "buffering");

    videoEl.play()
      .then(() => streamState.setActive(id, "playing"))
      .catch(() => streamState.setStatus("paused"));
  },
  pause(id, videoEl) {
    if (videoEl && !videoEl.paused) videoEl.pause();
    if (currentId === id) {
      currentId = null;
      currentEl = null;
      streamState.setStatus("paused");
    }
  },
  stopAll() {
    if (currentEl && !currentEl.paused) currentEl.pause();
    currentId = null;
    currentEl = null;
    streamState.setStatus("idle");
  }
};

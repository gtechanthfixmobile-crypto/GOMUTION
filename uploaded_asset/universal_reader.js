(function () {
  const EXTENSION_MAP = {
    ".mp3": "audio",
    ".m4a": "audio",
    ".wav": "audio",
    ".ogg": "audio",
    ".png": "image",
    ".jpg": "image",
    ".jpeg": "image",
    ".webp": "image",
    ".svg": "image",
    ".mp4": "video",
    ".webm": "video",
    ".mov": "video",
    ".pdf": "video",
    ".epub": "video"
  };

  function resolveGuideByInput(input) {
    const guides = {
      audio: window.GomutionAudioGuide,
      image: window.GomutionImageGuide,
      video: window.GomutionVideoGuide,
      app: window.GomutionAppGuide
    };

    const raw = String(input || "app").trim().toLowerCase();
    if (guides[raw]) return guides[raw];

    const dotIndex = raw.lastIndexOf(".");
    if (dotIndex !== -1) {
      const ext = raw.slice(dotIndex);
      if (EXTENSION_MAP[ext] && guides[EXTENSION_MAP[ext]]) {
        return guides[EXTENSION_MAP[ext]];
      }
    }

    return guides.app || Object.values(guides).find(Boolean) || null;
  }

  function readAnyGuideAsMarkdown(input) {
    const guide = resolveGuideByInput(input);
    if (!guide) {
      return "# GOMUTION\n\n© 2026 GOMUTION. All rights reserved.";
    }
    return typeof guide.toMarkdown === "function"
      ? guide.toMarkdown()
      : `${guide.title}\n\n${guide.welcomeMessage}\n\n${guide.copyright}`;
  }

  window.readAnyGuideAsMarkdown = readAnyGuideAsMarkdown;
})();

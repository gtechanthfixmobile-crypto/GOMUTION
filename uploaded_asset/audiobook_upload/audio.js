(function () {
  const GomutionAudioGuide = {
    guideType: "audio",
    title: "GOMUTION Audio & Audiobook Library",
    folder: "uploaded_asset/audiobook_upload",
    welcomeMessage:
      "Welcome to the GOMUTION Audio & Audiobook Library. Enjoy narrated stories, voice guides, lessons, and sound clips made for our community.",
    whatBelongsHere: [
      "Audiobooks and chapter recordings for smooth listening",
      "Voice guides, walkthroughs, and spoken community updates",
      "Clean sound clips and audio tracks for stories and showcases"
    ],
    supportedFileTypes: [".mp3", ".m4a", ".wav", ".ogg"],
    creatorCreditRule:
      "Original audio belongs to its creator. Always keep creator credit clear when sharing.",
    social: {
      tiktokHandle: "@godfreyanthony6821",
      tiktokUrl: "https://www.tiktok.com/@godfreyanthony682",
      discordUrl: "https://discord.gg/F3eXk3BA4"
    },
    copyright: "© 2026 GOMUTION. All rights reserved.",
    toMarkdown() {
      return [
        `# ${this.title}`,
        "",
        this.welcomeMessage,
        "",
        "## What Belongs Here",
        ...this.whatBelongsHere.map((item) => `* ${item}`),
        "",
        `## Creator Credit`,
        this.creatorCreditRule,
        "",
        `* TikTok: ${this.social.tiktokHandle} (${this.social.tiktokUrl})`,
        `* Discord: ${this.social.discordUrl}`,
        "",
        this.copyright
      ].join("\n");
    }
  };

  if (typeof window !== "undefined") {
    window.GomutionAudioGuide = GomutionAudioGuide;
  }
  if (typeof module !== "undefined" && module.exports) {
    module.exports = GomutionAudioGuide;
  }
})();

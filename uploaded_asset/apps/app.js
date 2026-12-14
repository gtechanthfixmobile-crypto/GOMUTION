(function () {
  const GomutionAppGuide = {
    guideType: "app",
    title: "GOMUTION App & Community Guide",
    folder: "uploaded_asset",
    welcomeMessage:
      "Welcome to GOMUTION—a friendly space built to connect creators, share ideas, and keep every member's work respected.",
    whatBelongsHere: [
      "Clear, welcoming pages designed for smooth everyday reading",
      "34 plain-language community guidelines across 6 topics with a clear Accept or Decline choice",
      "15 easy feedback and report topics with automatic saving and personal tracking IDs",
      "Organized spaces for audio, images, videos, and books"
    ],
    supportedFileTypes: ["any"],
    creatorCreditRule:
      "Respect original makers and keep community spaces welcoming for everyone.",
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
        "## Highlights",
        ...this.whatBelongsHere.map((item) => `* ${item}`),
        "",
        "## Connect With Us",
        `* TikTok: ${this.social.tiktokHandle} (${this.social.tiktokUrl})`,
        `* Discord: ${this.social.discordUrl}`,
        "",
        this.copyright
      ].join("\n");
    }
  };

  if (typeof window !== "undefined") {
    window.GomutionAppGuide = GomutionAppGuide;
  }
  if (typeof module !== "undefined" && module.exports) {
    module.exports = GomutionAppGuide;
  }
})();

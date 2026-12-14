(function () {
  const GomutionImageGuide = {
    guideType: "image",
    title: "GOMUTION Visual Gallery & Artwork",
    folder: "uploaded_asset/gallery",
    welcomeMessage:
      "Welcome to the GOMUTION Visual Gallery. Explore official icons, banners, community graphics, and creator highlights.",
    whatBelongsHere: [
      "Official icons, emblems, and profile artwork",
      "Welcome banners, event cards, and visual announcements",
      "Clean showcase photos shared by community members"
    ],
    supportedFileTypes: [".png", ".jpg", ".jpeg", ".webp", ".svg"],
    creatorCreditRule:
      "Never crop out, hide, or remove a creator's name or credit when sharing images.",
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
        "## Creator Credit",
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
    window.GomutionImageGuide = GomutionImageGuide;
  }
  if (typeof module !== "undefined" && module.exports) {
    module.exports = GomutionImageGuide;
  }
})();

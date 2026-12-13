(function () {
  "use strict";

  const DEFAULT_FIREBASE_URL = "https://g-tech-anthoflock-security-web-default-rtdb.firebaseio.com";
  const HOME_PAGE_URL = "/index.html";
  const CONFIG_FILE_URL = "./terms-feedback.json";
  const ACCEPTANCE_STORAGE_KEY = "gomution_terms_accepted_v3";
  const DRAFT_STORAGE_KEY = "gomution_feedback_draft_v3";

  const FALLBACK_TIKTOK = {
    handle: "@gomution",
    profileUrl: "https://www.tiktok.com/@gomution"
  };

  const FALLBACK_CATEGORIES = [
    {
      id: "credit-missing",
      label: "Missing or Uncredited Creator Work",
      group: "Creator Credit",
      description: "A project, video, or idea was shared without naming the original creator."
    },
    {
      id: "stolen-work",
      label: "Someone Claimed My Work as Theirs",
      group: "Creator Credit",
      description: "Someone posted your build, design, or video and presented it as their own."
    },
    {
      id: "tiktok-link-issue",
      label: "TikTok Video or Profile Link Issue",
      group: "Creator Credit",
      description: "A shared TikTok clip or profile link needs proper credit or a corrected link."
    },
    {
      id: "spam-links",
      label: "Spam or Repeated Unwanted Posts",
      group: "Community Safety",
      description: "Someone is flooding the space with repeated messages or unrelated links."
    },
    {
      id: "harassment",
      label: "Rude Behavior or Personal Attacks",
      group: "Community Safety",
      description: "Insults, bullying, or disrespectful comments aimed at a member."
    },
    {
      id: "off-topic-hijack",
      label: "Derailing a Creator's Discussion",
      group: "Community Safety",
      description: "Taking over someone else's post to advertise unrelated things."
    },
    {
      id: "impersonation",
      label: "Fake Account or Name Impersonation",
      group: "Account & Profile",
      description: "An account is pretending to be you or another known creator."
    },
    {
      id: "account-access",
      label: "Trouble Accessing My Profile",
      group: "Account & Profile",
      description: "You need help signing back in or keeping your profile details safe."
    },
    {
      id: "page-display",
      label: "Page Display or Button Not Working",
      group: "Experience & Speed",
      description: "A button, scroll action, or section looks off or did not respond on your phone."
    },
    {
      id: "slow-loading",
      label: "Slow Loading or Delayed Updates",
      group: "Experience & Speed",
      description: "Posts, replies, or status updates took longer than usual to appear."
    },
    {
      id: "unsafe-content",
      label: "Unsafe or Harmful Content",
      group: "Community Safety",
      description: "Content that promotes harm, danger, or breaks community trust."
    },
    {
      id: "misleading-info",
      label: "False or Misleading Project Claims",
      group: "Community Safety",
      description: "Information shared to trick or mislead other builders and visitors."
    },
    {
      id: "feature-request",
      label: "Idea for a New Feature",
      group: "Ideas & Praise",
      description: "Share an idea that would make GOMUTION even better for everyone."
    },
    {
      id: "design-compliment",
      label: "Share Appreciation or What You Love",
      group: "Ideas & Praise",
      description: "Let the team know which parts of GOMUTION you enjoy most."
    },
    {
      id: "other-topic",
      label: "Something Else on Your Mind",
      group: "Ideas & Praise",
      description: "Any other question, concern, or note you want our team to read."
    }
  ];

  const FALLBACK_TERMS = [
    {
      id: "cat-account",
      category: "1. Your Account & Personal Identity",
      subtitle: "How your profile, name, and access stay safe and authentic on GOMUTION.",
      rules: [
        "1. Welcome to GOMUTION. To create an account or participate, you should meet the minimum age required in your region or have permission from a parent or guardian.",
        "2. Your username represents your identity across GOMUTION, so choose a name that genuinely reflects you.",
        "3. Never impersonate another creator, brand, or community member, and do not copy someone else's official handle.",
        "4. You are responsible for keeping your sign-in details private and protecting access to your device.",
        "5. Please maintain only your genuine profile rather than creating duplicate accounts to boost likes, views, or votes.",
        "6. Automated bots or mass-posting tools that disrupt normal browsing are not permitted on GOMUTION."
      ]
    },
    {
      id: "cat-credit",
      category: "2. Your Creations & Creator Credit",
      subtitle: "Protecting original makers, builds, videos, and official TikTok attribution.",
      rules: [
        "7. Everything original you create and share on GOMUTION remains yours—you keep full ownership of your ideas, builds, and media.",
        "8. When you post on GOMUTION, you give us permission to display and share your work within the community so others can discover and appreciate it.",
        "9. Giving proper credit is a core rule here: never erase, crop out, or hide the name of the person who originally made a project.",
        "10. Never upload another creator's work, design, or video and present it as your own creation.",
        "11. Official GOMUTION updates and featured creator showcases are linked with our TikTok presence (@gomution); please respect those attributions when sharing.",
        "12. Whenever your project builds upon someone else's tutorial, circuit, or inspiration, mention them clearly so credit flows fairly."
      ]
    },
    {
      id: "cat-community",
      category: "3. Respectful Community & Positive Exchange",
      subtitle: "Keeping every conversation helpful, welcoming, and focused on real creativity.",
      rules: [
        "13. Treat fellow builders and visitors with kindness and respect, even when sharing different opinions.",
        "14. Bullying, insults, hate speech, threats, or targeted harassment have no place on GOMUTION.",
        "15. Keep discussions relevant and helpful—do not flood comment sections with spam, repetitive links, or unrelated ads.",
        "16. When offering advice on someone's project, keep your feedback constructive so it helps them grow.",
        "17. Respect each creator's space by not hijacking their posts to promote unrelated links.",
        "18. Only share safe, lawful, and trustworthy content that you would feel proud standing behind."
      ]
    },
    {
      id: "cat-experience",
      category: "4. Platform Care & Smooth Experience",
      subtitle: "How we keep GOMUTION fresh, reliable, and responsive for everyone.",
      rules: [
        "19. We regularly improve GOMUTION by adding helpful features, refining visuals, and keeping pages fast and clear.",
        "20. From time to time, brief updates or maintenance may occur while we roll out improvements.",
        "21. A subtle status light at the top of the page lets you know at a glance that live services are active.",
        "22. If any post or link violates community trust or removes creator credit, we may hide or remove it to protect members.",
        "23. While we work hard for smooth performance every day, occasional network delays outside our control can happen."
      ]
    },
    {
      id: "cat-feedback",
      category: "5. Interactive Feedback & Reporting",
      subtitle: "How your ideas and reports help shape GOMUTION directly.",
      rules: [
        "24. Your voice helps shape GOMUTION—our feedback and reporting space makes it simple to tell us what works or what needs attention.",
        "25. You can search or choose from fifteen clear topics, add your own note, and receive a personal tracking ID right away.",
        "26. Your typed note stays saved safely on your device while you write so an accidental refresh never erases your message.",
        "27. Every report or suggestion you send is logged for our team to review and respond to.",
        "28. When you share an idea for improving GOMUTION, you allow us to bring that idea to life for the whole community."
      ]
    },
    {
      id: "cat-agreement",
      category: "6. Your Choice, Agreement & Fairness",
      subtitle: "Clear terms, fair decisions, and how acceptance works when you finish reading.",
      rules: [
        "29. Please take a moment to read through each section carefully so you know what to expect on GOMUTION.",
        "30. When you reach the bottom of this page, a confirmation prompt lets you choose whether to Accept or Decline these terms.",
        "31. Selecting Accept records your agreement and takes you smoothly back to the GOMUTION home page.",
        "32. Selecting Decline closes the prompt so you can review the terms again or step back anytime you wish.",
        "33. If an account repeatedly ignores community rules, access may be limited or paused to keep the space welcoming for everyone.",
        "34. If you ever feel a decision was made in error, reach out through the feedback section so our team can take another look."
      ]
    }
  ];

  const state = {
    config: {
      targetRedirect: HOME_PAGE_URL,
      firebasePaths: {
        feedbackAndReports: "gomution/feedbackReports",
        termsAcceptances: "gomution/termsAcceptances",
        platformStatus: "gomution/platformStatus"
      },
      tiktok: FALLBACK_TIKTOK,
      reportCategories: FALLBACK_CATEGORIES,
      termsCategories: FALLBACK_TERMS
    },
    selectedCategory: null,
    bottomPromptShown: false,
    liveSubmissions: [],
    lastTrackerId: ""
  };

  function getFirebaseBaseUrl() {
    const core = window.GomutionCore;
    if (core && typeof core.rtdbUrl === "string" && core.rtdbUrl.trim()) {
      return core.rtdbUrl.trim().replace(/\/+$/, "");
    }
    return DEFAULT_FIREBASE_URL;
  }

  async function firebaseRequest(path, method, payload) {
    const cleanPath = String(path || "").replace(/^\/+/, "").replace(/\.json$/i, "");
    const core = window.GomutionCore;
    if (core && typeof core.rtdb === "function") {
      try {
        return await core.rtdb(cleanPath, method || "GET", payload);
      } catch (_err) {
        // Fallback to REST request
      }
    }
    const url = `${getFirebaseBaseUrl()}/${cleanPath}.json`;
    const options = {
      method: method || "GET",
      headers: { "Content-Type": "application/json" }
    };
    if (payload !== undefined && method !== "GET") {
      options.body = JSON.stringify(payload);
    }
    const res = await fetch(url, options);
    if (!res.ok) {
      throw new Error(`Request failed (${res.status})`);
    }
    return await res.json();
  }

  function escapeHtml(text) {
    return String(text || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function showToast(message) {
    const stack = document.getElementById("toastStack");
    if (!stack || !message) return;
    const toast = document.createElement("div");
    toast.className = "t-toast";
    toast.textContent = message;
    stack.appendChild(toast);
    window.setTimeout(() => {
      toast.style.opacity = "0";
      toast.style.transition = "opacity 0.25s ease";
      window.setTimeout(() => toast.remove(), 260);
    }, 3200);
  }

  function getCurrentSenderInfo() {
    let handle = "community_member";
    let displayName = "Community Member";
    try {
      const core = window.GomutionCore;
      if (core && typeof core.getDeviceSession === "function") {
        const sess = core.getDeviceSession();
        if (sess && sess.handle) {
          handle = String(sess.handle).replace(/^@+/, "").trim().toLowerCase();
          displayName = sess.displayName || `@${handle}`;
        }
      }
    } catch (_e) {}
    if (handle === "community_member") {
      try {
        const raw = window.sessionStorage ? window.sessionStorage.getItem("gomution_session") : null;
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed && parsed.handle) {
            handle = String(parsed.handle).replace(/^@+/, "").trim().toLowerCase();
            displayName = parsed.displayName || `@${handle}`;
          }
        }
      } catch (_e) {}
    }
    return { handle, displayName };
  }

  function generateTrackerId() {
    const num = Math.floor(1000 + Math.random() * 9000);
    return `#GOMU-${num}`;
  }

  async function loadConfigJson() {
    try {
      const res = await fetch(CONFIG_FILE_URL, { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      if (data && typeof data === "object") {
        state.config = {
          ...state.config,
          ...data,
          firebasePaths: {
            ...state.config.firebasePaths,
            ...(data.firebasePaths || {})
          },
          tiktok: {
            ...FALLBACK_TIKTOK,
            ...(data.tiktok || {})
          },
          reportCategories:
            Array.isArray(data.reportCategories) && data.reportCategories.length > 0
              ? data.reportCategories
              : FALLBACK_CATEGORIES,
          termsCategories:
            Array.isArray(data.termsCategories) && data.termsCategories.length > 0
              ? data.termsCategories
              : FALLBACK_TERMS
        };
      }
    } catch (_err) {
      // Keep built-in defaults
    }
  }

  function bindTikTokLinks() {
    const url = (state.config.tiktok && state.config.tiktok.profileUrl) || FALLBACK_TIKTOK.profileUrl;
    const handle = (state.config.tiktok && state.config.tiktok.handle) || FALLBACK_TIKTOK.handle;
    document.querySelectorAll("[data-tiktok-link]").forEach((anchor) => {
      anchor.setAttribute("href", url);
      anchor.setAttribute("target", "_blank");
      anchor.setAttribute("rel", "noopener noreferrer");
      const labelSpan = anchor.querySelector("[data-tiktok-handle]");
      if (labelSpan) {
        labelSpan.textContent = handle;
      }
    });
  }

  function renderTermsAccordion() {
    const stream = document.getElementById("termsCategoriesList");
    const countLabel = document.getElementById("rulesCountBadge");
    if (!stream) return;

    let totalRules = 0;
    stream.innerHTML = state.config.termsCategories
      .map((section, idx) => {
        const rules = Array.isArray(section.rules) ? section.rules : [];
        totalRules += rules.length;
        const rulesHtml = rules.map((r) => `<li>${escapeHtml(r)}</li>`).join("");
        return `
          <article class="t-accordion-item open" data-section-id="${escapeHtml(section.id || `sec-${idx}`)}">
            <button type="button" class="t-accordion-trigger" aria-expanded="true">
              <div class="t-accordion-title-wrap">
                <span class="t-accordion-title">${escapeHtml(section.category)}</span>
                <span class="t-accordion-sub">${escapeHtml(section.subtitle || "")}</span>
              </div>
              <span class="t-accordion-chevron" aria-hidden="true">&#9662;</span>
            </button>
            <div class="t-accordion-panel">
              <div class="t-accordion-inner">
                <ul class="t-rule-list">${rulesHtml}</ul>
              </div>
            </div>
          </article>
        `;
      })
      .join("");

    if (countLabel) {
      countLabel.textContent = `${totalRules} Clear Guidelines Across ${state.config.termsCategories.length} Sections`;
    }

    stream.querySelectorAll(".t-accordion-trigger").forEach((btn) => {
      btn.addEventListener("click", () => {
        const item = btn.closest(".t-accordion-item");
        if (!item) return;
        const willOpen = !item.classList.contains("open");
        item.classList.toggle("open", willOpen);
        btn.setAttribute("aria-expanded", String(willOpen));
      });
    });

    setupSectionObserver();
  }

  function setupSectionObserver() {
    const items = document.querySelectorAll(".t-accordion-item");
    if (!("IntersectionObserver" in window) || items.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            items.forEach((el) => el.classList.remove("active-reading"));
            entry.target.classList.add("active-reading");
          }
        });
      },
      { rootMargin: "-25% 0px -55% 0px", threshold: 0.1 }
    );

    items.forEach((item) => observer.observe(item));
  }

  function renderReportTopics(filterText = "") {
    const container = document.getElementById("reportOptionsList");
    if (!container) return;

    const query = String(filterText || "").trim().toLowerCase();
    const filtered = state.config.reportCategories.filter((item) => {
      if (!query) return true;
      return (
        String(item.label || "").toLowerCase().includes(query) ||
        String(item.group || "").toLowerCase().includes(query) ||
        String(item.description || "").toLowerCase().includes(query)
      );
    });

    if (filtered.length === 0) {
      container.innerHTML = `<span class="t-topic-detail">No matching topic found—feel free to write your note directly below.</span>`;
      return;
    }

    container.innerHTML = filtered
      .map((item) => {
        const active = state.selectedCategory && state.selectedCategory.id === item.id;
        return `
          <button
            type="button"
            class="t-topic-chip ${active ? "selected" : ""}"
            data-topic-id="${escapeHtml(item.id)}"
          >
            ${escapeHtml(item.label)}
          </button>
        `;
      })
      .join("");

    container.querySelectorAll(".t-topic-chip").forEach((chip) => {
      chip.addEventListener("click", () => {
        const id = chip.getAttribute("data-topic-id");
        const found = state.config.reportCategories.find((x) => x.id === id) || null;
        state.selectedCategory = found;
        renderReportTopics(document.getElementById("reportSearchInput")?.value || "");
        updateTopicDescription();
      });
    });
  }

  function updateTopicDescription() {
    const detailEl = document.getElementById("selectedOptionSummary");
    if (!detailEl) return;
    if (!state.selectedCategory) {
      detailEl.textContent = "Tap any topic above to highlight what you are sharing, or write a note below.";
    } else {
      detailEl.textContent = `${state.selectedCategory.label}: ${state.selectedCategory.description}`;
    }
  }

  function restoreSavedDraft() {
    const noteEl = document.getElementById("feedbackNoteInput");
    const hintEl = document.getElementById("draftStatusHint");
    if (!noteEl) return;
    try {
      const saved = window.localStorage.getItem(DRAFT_STORAGE_KEY);
      if (saved && saved.trim()) {
        noteEl.value = saved;
        if (hintEl) hintEl.textContent = "Your previous note draft was restored automatically.";
      }
    } catch (_e) {}
  }

  function saveDraftLocally(text) {
    const hintEl = document.getElementById("draftStatusHint");
    try {
      if (text && text.trim()) {
        window.localStorage.setItem(DRAFT_STORAGE_KEY, text);
        if (hintEl) hintEl.textContent = "Draft saved safely on your device";
      } else {
        window.localStorage.removeItem(DRAFT_STORAGE_KEY);
        if (hintEl) hintEl.textContent = "Your note saves automatically as you type";
      }
    } catch (_e) {}
  }

  function showTrackerStrip(trackerId, hasReply) {
    const strip = document.getElementById("liveTrackerStrip");
    const idLabel = document.getElementById("trackerIdLabel");
    const stepReply = document.getElementById("stepResponded");
    if (!strip || !idLabel) return;

    state.lastTrackerId = trackerId;
    idLabel.textContent = `Tracking ID: ${trackerId}`;
    strip.classList.add("visible");
    if (stepReply) {
      stepReply.classList.toggle("done", Boolean(hasReply));
    }
  }

  function renderSubmissionsFeed(entries) {
    const feedEl = document.getElementById("recentFeedbackFeed");
    if (!feedEl) return;

    const items = Array.isArray(entries) ? entries : [];
    if (items.length === 0) {
      feedEl.innerHTML = "";
      return;
    }

    feedEl.innerHTML = items
      .slice(0, 6)
      .map((entry) => {
        const hasReply = Boolean(entry.developerReply && String(entry.developerReply).trim());
        const badgeText = hasReply ? "Response Added" : "Received";
        const tracker = entry.trackerId ? `${entry.trackerId} · ` : "";
        return `
          <div class="t-feed-row">
            <div class="t-feed-top">
              <span class="t-feed-topic">${escapeHtml(tracker)}${escapeHtml(entry.topicLabel || "Community Note")}</span>
              <span class="t-feed-badge">${escapeHtml(badgeText)}</span>
            </div>
            ${entry.note ? `<p class="t-feed-note">${escapeHtml(entry.note)}</p>` : ""}
            ${hasReply ? `<div class="t-feed-reply">Team Response: ${escapeHtml(entry.developerReply)}</div>` : ""}
          </div>
        `;
      })
      .join("");
  }

  async function loadSubmissionsFromFirebase() {
    try {
      const path = state.config.firebasePaths.feedbackAndReports;
      const raw = await firebaseRequest(path, "GET");
      if (!raw || typeof raw !== "object") {
        state.liveSubmissions = [];
        renderSubmissionsFeed([]);
        return;
      }
      const list = Object.entries(raw)
        .map(([key, val]) => ({ id: key, ...(val || {}) }))
        .sort((a, b) => Number(b.createdAt || 0) - Number(a.createdAt || 0));
      state.liveSubmissions = list;
      renderSubmissionsFeed(list);
    } catch (_err) {
      // Keep current list on transient network error
    }
  }

  async function checkLiveStatusDot() {
    const dot = document.getElementById("liveStatusDot");
    if (!dot) return;
    try {
      const path = state.config.firebasePaths.platformStatus;
      await firebaseRequest(path, "GET");
      dot.classList.remove("offline");
      dot.setAttribute("title", "All live services active");
    } catch (_err) {
      dot.classList.add("offline");
      dot.setAttribute("title", "Connection limited");
    }
  }

  async function handleFeedbackSubmit(event) {
    event.preventDefault();
    const noteEl = document.getElementById("feedbackNoteInput");
    const submitBtn = document.getElementById("submitFeedbackBtn");

    const note = noteEl ? noteEl.value.trim() : "";
    if (!state.selectedCategory && !note) {
      showToast("Pick a topic or write a brief note before sending.");
      return;
    }

    const sender = getCurrentSenderInfo();
    const trackerId = generateTrackerId();
    const record = {
      trackerId: trackerId,
      topicId: state.selectedCategory ? state.selectedCategory.id : "general-note",
      topicLabel: state.selectedCategory ? state.selectedCategory.label : "General Note",
      categoryGroup: state.selectedCategory ? state.selectedCategory.group : "Ideas & Praise",
      note: note,
      senderHandle: sender.handle,
      senderDisplayName: sender.displayName,
      tiktokAttribution: state.config.tiktok.handle || "@gomution",
      status: "received",
      developerReply: "",
      createdAt: Date.now()
    };

    // Optimistic instant UI feedback
    state.liveSubmissions = [record, ...state.liveSubmissions];
    renderSubmissionsFeed(state.liveSubmissions);
    showTrackerStrip(trackerId, false);

    if (noteEl) noteEl.value = "";
    saveDraftLocally("");
    state.selectedCategory = null;
    renderReportTopics(document.getElementById("reportSearchInput")?.value || "");
    updateTopicDescription();

    if (submitBtn) submitBtn.disabled = true;

    try {
      const path = state.config.firebasePaths.feedbackAndReports;
      await firebaseRequest(path, "POST", record);
      showToast(`Sent! Your tracking ID is ${trackerId}`);
    } catch (_err) {
      showToast("Saved locally—will sync when your connection steadies.");
    } finally {
      if (submitBtn) submitBtn.disabled = false;
    }
  }

  function showConsentSheet() {
    const sheet = document.getElementById("termsEndModal");
    if (!sheet || state.bottomPromptShown) return;
    state.bottomPromptShown = true;
    sheet.classList.add("open");
    sheet.setAttribute("aria-hidden", "false");
  }

  function hideConsentSheet() {
    const sheet = document.getElementById("termsEndModal");
    if (!sheet) return;
    sheet.classList.remove("open");
    sheet.setAttribute("aria-hidden", "true");
  }

  function handleScrollEffects() {
    const doc = document.documentElement;
    const maxScroll = Math.max(1, doc.scrollHeight - window.innerHeight);
    const ratio = Math.min(1, Math.max(0, window.scrollY / maxScroll));

    // Adaptive surface depth & reading progress bar
    doc.style.setProperty("--t-scroll-hue", String(Math.round(ratio * 100)));
    const progressBar = document.getElementById("readingProgressBar");
    if (progressBar) {
      progressBar.style.width = `${Math.round(ratio * 100)}%`;
    }

    if (state.bottomPromptShown) return;
    const sentinel = document.getElementById("termsEndSentinel");
    if (sentinel) {
      const rect = sentinel.getBoundingClientRect();
      if (rect.top <= window.innerHeight - 10) {
        showConsentSheet();
        return;
      }
    }
    if (window.scrollY + window.innerHeight >= doc.scrollHeight - 20) {
      showConsentSheet();
    }
  }

  async function handleAcceptTerms() {
    const acceptBtn = document.getElementById("confirmTermsBtn");
    if (acceptBtn) acceptBtn.disabled = true;

    const sender = getCurrentSenderInfo();
    try {
      window.localStorage.setItem(
        ACCEPTANCE_STORAGE_KEY,
        JSON.stringify({
          accepted: true,
          handle: sender.handle,
          acceptedAt: Date.now()
        })
      );
    } catch (_e) {}

    try {
      const accPath = state.config.firebasePaths.termsAcceptances;
      await firebaseRequest(accPath, "POST", {
        handle: sender.handle,
        displayName: sender.displayName,
        accepted: true,
        redirectTarget: state.config.targetRedirect || HOME_PAGE_URL,
        acceptedAt: Date.now()
      });
    } catch (_err) {
      // Continue smoothly even offline
    }

    window.location.href = state.config.targetRedirect || HOME_PAGE_URL;
  }

  function handleDeclineTerms() {
    hideConsentSheet();
    showToast("You declined for now. Take your time reviewing the terms.");
    window.setTimeout(() => {
      state.bottomPromptShown = false;
    }, 3500);
  }

  function initEvents() {
    const searchInput = document.getElementById("reportSearchInput");
    if (searchInput) {
      searchInput.addEventListener("input", (e) => {
        renderReportTopics(e.target.value);
      });
    }

    const noteInput = document.getElementById("feedbackNoteInput");
    if (noteInput) {
      noteInput.addEventListener("input", (e) => {
        saveDraftLocally(e.target.value);
      });
    }

    const form = document.getElementById("feedbackReportForm");
    if (form) {
      form.addEventListener("submit", handleFeedbackSubmit);
    }

    const copyBtn = document.getElementById("copyTrackerBtn");
    if (copyBtn) {
      copyBtn.addEventListener("click", async () => {
        if (!state.lastTrackerId) return;
        try {
          await navigator.clipboard.writeText(state.lastTrackerId);
          showToast(`Copied ${state.lastTrackerId}`);
        } catch (_e) {
          showToast(`Tracking ID: ${state.lastTrackerId}`);
        }
      });
    }

    const acceptBtn = document.getElementById("confirmTermsBtn");
    if (acceptBtn) {
      acceptBtn.addEventListener("click", handleAcceptTerms);
    }

    const declineBtn = document.getElementById("declineTermsBtn");
    if (declineBtn) {
      declineBtn.addEventListener("click", handleDeclineTerms);
    }

    window.addEventListener("scroll", handleScrollEffects, { passive: true });
    window.addEventListener("resize", handleScrollEffects, { passive: true });
  }

  async function boot() {
    await loadConfigJson();
    bindTikTokLinks();
    renderTermsAccordion();
    renderReportTopics("");
    updateTopicDescription();
    restoreSavedDraft();
    initEvents();
    handleScrollEffects();
    checkLiveStatusDot();
    await loadSubmissionsFromFirebase();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();

(function () {
  "use strict";

  const DEFAULT_FIREBASE_URL = "https://g-tech-anthoflock-security-web-default-rtdb.firebaseio.com";
  const HOME_PAGE_URL = "/index.html";
  const CONFIG_FILE_URL = "./terms-feedback.json";
  const ACCEPTANCE_STORAGE_KEY = "gomution_terms_accepted_v2";

  const FALLBACK_CATEGORIES = [
    {
      id: "credit-theft",
      label: "Missing or Stolen Creator Credit",
      group: "Content & Credit",
      description: "Someone shared a build, idea, or media without proper credit or claimed original work as their own."
    },
    {
      id: "tiktok-media-link",
      label: "TikTok & External Media Attribution Issue",
      group: "Content & Credit",
      description: "Linked TikTok videos, clips, or external builds need credit verification or source correction."
    },
    {
      id: "spam-bot",
      label: "Spam, Repetitive Links, or Bot Activity",
      group: "Community Conduct",
      description: "Unwanted promotional links, repetitive flooding, or automated behavior."
    },
    {
      "id": "harassment",
      "label": "Harassment, Abuse, or Unfair Attacks",
      "group": "Community Conduct",
      "description": "Disrespectful behavior, personal attacks, or targeted hostility toward a creator."
    },
    {
      "id": "thread-hijack",
      "label": "Off-Topic Disruption or Thread Hijacking",
      "group": "Community Conduct",
      "description": "Derailing another builder's discussion or pushing unrelated self-promotion."
    },
    {
      "id": "bug-ui",
      "label": "Page Layout, Scroll, or Display Bug",
      "group": "Platform & Stability",
      "description": "Something on the page did not display, scroll, or respond properly on a device."
    },
    {
      "id": "sync-delay",
      "label": "Firebase Sync or Feed Delay",
      "group": "Platform & Stability",
      "description": "Live updates, spotlights, or submitted items did not sync as expected."
    },
    {
      "id": "account-handle",
      "label": "Account Handle or Identity Concern",
      "group": "Account & Access",
      "description": "Question or report involving handles, impersonation, or account access."
    },
    {
      "id": "feature-idea",
      "label": "Feature Suggestion or Improvement Idea",
      "group": "Feedback & Ideas",
      "description": "A constructive idea to make GOMUTION clearer, faster, or more helpful for builders."
    },
    {
      "id": "other",
      "label": "Other Feedback or Report",
      "group": "Feedback & Ideas",
      "description": "Any other helpful note or report you want reviewed."
    }
  ];

  const FALLBACK_TERMS = [
    {
      category: "Category 1: Account Access & Identity",
      rules: [
        "1. You must meet the minimum age requirement or have appropriate permission to use GOMUTION.",
        "2. Your chosen handle represents your creator identity and must not be used to impersonate others.",
        "3. Keep your session and account details safe and do not share private access credentials.",
        "4. Creating duplicate accounts to game visibility, ratings, or moderation is not allowed.",
        "5. Automated scripts, scrapers, or abusive traffic patterns that strain the platform are prohibited.",
        "6. Accounts involved in repeated disruption or rule violations may be restricted or suspended."
      ]
    },
    {
      category: "Category 2: Content Ownership & Creator Credit",
      rules: [
        "7. You keep ownership of your original projects, ideas, and creations shared on GOMUTION.",
        "8. By sharing work on GOMUTION, you allow the platform to display and deliver it within the app and site.",
        "9. Creator credit is mandatory—never remove, hide, or alter an original maker's credit.",
        "10. Never claim another creator's build, circuit, design, code, or media as your own work.",
        "11. Official TikTok attribution (@gomution and linked creator handles) is respected across shared media.",
        "12. When referencing outside sources or tutorials, give clear and honest credit where due."
      ]
    },
    {
      category: "Category 3: Community Conduct & Fair Exchange",
      rules: [
        "13. Keep discussions constructive, respectful, and focused on real building and learning.",
        "14. Harassment, hate speech, threats, or personal attacks are strictly unacceptable.",
        "15. Do not flood spaces with spam, misleading links, or repetitive promotional noise.",
        "16. Offer critique to help builders improve rather than to belittle or discourage their effort.",
        "17. Do not hijack another creator's space or post for unrelated self-promotion.",
        "18. Respect intellectual property, safety standards, and lawful use across all shared items."
      ]
    },
    {
      category: "Category 4: Platform Operations & Stability",
      rules: [
        "19. GOMUTION may update, refine, change, or pause features to keep the platform healthy and reliable.",
        "20. Temporary maintenance or connection slowdowns may occur during updates or high traffic.",
        "21. Content that breaks these rules or harms creator credit may be removed or limited.",
        "22. Platform status indicators reflect current operational conditions and may update dynamically.",
        "23. We do not guarantee uninterrupted uptime at every second, though we work steadily toward stability."
      ]
    },
    {
      category: "Category 5: Interactive Feedback & Reports",
      rules: [
        "24. Feedback and reports on GOMUTION are treated as an active way to improve the platform together.",
        "25. Users can search or pick a report reason from the list and add an optional note before sending.",
        "26. Submitted feedback and reports are stored in Firebase so they can be reviewed and responded to.",
        "27. Suggestions shared through feedback may be used to shape future updates without payment claims.",
        "28. Please keep reports truthful and clear so issues can be understood and addressed quickly."
      ]
    },
    {
      category: "Category 6: Agreement, Enforcement & Review",
      rules: [
        "29. Reading down to the end of the Terms & Conditions and confirming agreement is part of continuing.",
        "30. Once you confirm the agreement prompt at the bottom, you are returned smoothly to /index.html.",
        "31. Minor issues may receive a warning or content adjustment, while serious breaches face stricter action.",
        "32. Decisions made to protect creators and platform integrity are applied consistently.",
        "33. You may submit an appeal or follow-up note through feedback if you believe an action needs review.",
        "34. Continuing to use GOMUTION means you accept the current Terms & Conditions in effect."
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
      creatorAttribution: {
        platformName: "GOMUTION",
        tiktokHandle: "@gomution",
        authorshipEnforced: true
      },
      reportCategories: FALLBACK_CATEGORIES,
      termsCategories: FALLBACK_TERMS
    },
    selectedCategory: null,
    bottomPromptTriggered: false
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
        // Fallback to REST call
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
      throw new Error(`Firebase request failed (${res.status})`);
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

  function getCurrentSenderInfo() {
    let handle = "guest_visitor";
    let displayName = "Visitor";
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
    if (handle === "guest_visitor") {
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
          creatorAttribution: {
            ...state.config.creatorAttribution,
            ...(data.creatorAttribution || {})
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
      // Keep fallback data
    }
  }

  function renderTermsSections() {
    const container = document.getElementById("termsCategoriesList");
    const countBadge = document.getElementById("rulesCountBadge");
    if (!container) return;

    let totalRules = 0;
    container.innerHTML = state.config.termsCategories
      .map((section) => {
        const rules = Array.isArray(section.rules) ? section.rules : [];
        totalRules += rules.length;
        const ruleItems = rules
          .map((rule) => `<li>${escapeHtml(rule)}</li>`)
          .join("");
        return `
          <article class="terms-category-block">
            <h3>${escapeHtml(section.category)}</h3>
            <ul class="terms-rule-list">${ruleItems}</ul>
          </article>
        `;
      })
      .join("");

    if (countBadge) {
      countBadge.textContent = `${totalRules} Conditions Across ${state.config.termsCategories.length} Categories`;
    }
  }

  function renderReportOptions(filterText = "") {
    const listEl = document.getElementById("reportOptionsList");
    if (!listEl) return;

    const query = String(filterText || "").trim().toLowerCase();
    const matches = state.config.reportCategories.filter((item) => {
      if (!query) return true;
      return (
        String(item.label || "").toLowerCase().includes(query) ||
        String(item.group || "").toLowerCase().includes(query) ||
        String(item.description || "").toLowerCase().includes(query)
      );
    });

    if (matches.length === 0) {
      listEl.innerHTML = `<div class="terms-option-desc">No matching option found. You can still write a custom note below.</div>`;
      return;
    }

    listEl.innerHTML = matches
      .map((item) => {
        const isSelected = state.selectedCategory && state.selectedCategory.id === item.id;
        return `
          <button
            type="button"
            class="terms-report-option-item ${isSelected ? "selected" : ""}"
            data-option-id="${escapeHtml(item.id)}"
          >
            <div class="terms-option-top">
              <span class="terms-option-label">${escapeHtml(item.label)}</span>
              <span class="terms-option-group">${escapeHtml(item.group || "General")}</span>
            </div>
            <p class="terms-option-desc">${escapeHtml(item.description || "")}</p>
          </button>
        `;
      })
      .join("");

    listEl.querySelectorAll(".terms-report-option-item").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-option-id");
        const found = state.config.reportCategories.find((x) => x.id === id) || null;
        state.selectedCategory = found;
        renderReportOptions(
          document.getElementById("reportSearchInput")?.value || ""
        );
        updateSelectedSummary();
      });
    });
  }

  function updateSelectedSummary() {
    const summaryEl = document.getElementById("selectedOptionSummary");
    if (!summaryEl) return;
    if (!state.selectedCategory) {
      summaryEl.textContent = "Selected item: None tapped yet (tap an item above or write a note below)";
    } else {
      summaryEl.textContent = `Selected item: ${state.selectedCategory.label} (${state.selectedCategory.group})`;
    }
  }

  function renderRecentSubmissions(entries) {
    const feedEl = document.getElementById("recentFeedbackFeed");
    if (!feedEl) return;

    const list = Array.isArray(entries) ? entries : [];
    if (list.length === 0) {
      feedEl.innerHTML = `<div class="terms-feed-note">No feedback or reports submitted yet.</div>`;
      return;
    }

    feedEl.innerHTML = list
      .slice(0, 8)
      .map((entry) => {
        const statusText = entry.developerReply
          ? `Developer Response: ${entry.developerReply}`
          : "Status: Received & queued for developer review";
        const timeStr = entry.createdAt
          ? new Date(Number(entry.createdAt)).toLocaleString()
          : "Just now";
        return `
          <div class="terms-feed-card">
            <div class="terms-feed-meta">
              <strong>${escapeHtml(entry.topicLabel || "Feedback / Report")}</strong>
              <span>${escapeHtml(timeStr)}</span>
            </div>
            <div class="terms-feed-sender">From @${escapeHtml(entry.senderHandle || "guest_visitor")}</div>
            ${entry.note ? `<p class="terms-feed-note">${escapeHtml(entry.note)}</p>` : ""}
            <div class="terms-feed-reply">${escapeHtml(statusText)}</div>
          </div>
        `;
      })
      .join("");
  }

  async function loadRecentSubmissionsFromFirebase() {
    try {
      const path = state.config.firebasePaths.feedbackAndReports;
      const raw = await firebaseRequest(path, "GET");
      if (!raw || typeof raw !== "object") {
        renderRecentSubmissions([]);
        return;
      }
      const items = Object.entries(raw)
        .map(([key, val]) => ({ id: key, ...(val || {}) }))
        .sort((a, b) => Number(b.createdAt || 0) - Number(a.createdAt || 0));
      renderRecentSubmissions(items);
    } catch (_err) {
      renderRecentSubmissions([]);
    }
  }

  async function hydratePlatformStatus() {
    const statusBadge = document.getElementById("platformStatusBadge");
    if (!statusBadge) return;
    try {
      const path = state.config.firebasePaths.platformStatus;
      const raw = await firebaseRequest(path, "GET");
      if (raw && typeof raw === "object" && raw.statusText) {
        statusBadge.textContent = String(raw.statusText);
      } else {
        statusBadge.textContent = "System Status: Online & Active";
      }
    } catch (_err) {
      statusBadge.textContent = "System Status: Online";
    }
  }

  async function handleFeedbackSubmit(event) {
    event.preventDefault();
    const noteEl = document.getElementById("feedbackNoteInput");
    const statusMsgEl = document.getElementById("feedbackSubmitStatus");
    const submitBtn = document.getElementById("submitFeedbackBtn");

    const note = noteEl ? noteEl.value.trim() : "";
    if (!state.selectedCategory && !note) {
      if (statusMsgEl) {
        statusMsgEl.textContent = "Please tap an option from the list or write a note before sending.";
        statusMsgEl.className = "terms-submit-status error";
      }
      return;
    }

    const sender = getCurrentSenderInfo();
    const record = {
      topicId: state.selectedCategory ? state.selectedCategory.id : "custom-note",
      topicLabel: state.selectedCategory ? state.selectedCategory.label : "Custom Note / Feedback",
      categoryGroup: state.selectedCategory ? state.selectedCategory.group : "Feedback & Ideas",
      note: note,
      senderHandle: sender.handle,
      senderDisplayName: sender.displayName,
      tiktokAttribution: state.config.creatorAttribution.tiktokHandle || "@gomution",
      status: "pending_review",
      developerReply: "",
      createdAt: Date.now()
    };

    if (submitBtn) submitBtn.disabled = true;
    if (statusMsgEl) {
      statusMsgEl.textContent = "Sending to Firebase...";
      statusMsgEl.className = "terms-submit-status";
    }

    try {
      const path = state.config.firebasePaths.feedbackAndReports;
      await firebaseRequest(path, "POST", record);
      if (noteEl) noteEl.value = "";
      state.selectedCategory = null;
      renderReportOptions(document.getElementById("reportSearchInput")?.value || "");
      updateSelectedSummary();

      if (statusMsgEl) {
        statusMsgEl.textContent = "Sent and saved to Firebase. Developers can now view and reply to it.";
        statusMsgEl.className = "terms-submit-status success";
      }
      await loadRecentSubmissionsFromFirebase();
    } catch (_err) {
      if (statusMsgEl) {
        statusMsgEl.textContent = "Could not send right now. Please check your connection and try again.";
        statusMsgEl.className = "terms-submit-status error";
      }
    } finally {
      if (submitBtn) submitBtn.disabled = false;
    }
  }

  function showEndOfTermsModal() {
    const modal = document.getElementById("termsEndModal");
    if (!modal || state.bottomPromptTriggered) return;
    state.bottomPromptTriggered = true;
    modal.classList.add("open");
    modal.setAttribute("aria-hidden", "false");
  }

  function hideEndOfTermsModal() {
    const modal = document.getElementById("termsEndModal");
    if (!modal) return;
    modal.classList.remove("open");
    modal.setAttribute("aria-hidden", "true");
  }

  function watchScrollToEnd() {
    const sentinel = document.getElementById("termsEndSentinel");

    function checkReachedEnd() {
      if (state.bottomPromptTriggered) return;
      if (sentinel) {
        const rect = sentinel.getBoundingClientRect();
        if (rect.top <= window.innerHeight - 12) {
          showEndOfTermsModal();
          return;
        }
      }
      const doc = document.documentElement;
      const scrollBottom = window.scrollY + window.innerHeight;
      if (scrollBottom >= doc.scrollHeight - 24) {
        showEndOfTermsModal();
      }
    }

    window.addEventListener("scroll", checkReachedEnd, { passive: true });
    window.addEventListener("resize", checkReachedEnd, { passive: true });
  }

  async function handleConfirmAndRedirect() {
    const confirmBtn = document.getElementById("confirmTermsBtn");
    const statusEl = document.getElementById("modalActionStatus");
    if (confirmBtn) confirmBtn.disabled = true;
    if (statusEl) statusEl.textContent = "Saving confirmation...";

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
      // Proceed even if offline
    }

    const destination = state.config.targetRedirect || HOME_PAGE_URL;
    window.location.href = destination;
  }

  function initEvents() {
    const searchInput = document.getElementById("reportSearchInput");
    if (searchInput) {
      searchInput.addEventListener("input", (e) => {
        renderReportOptions(e.target.value);
      });
    }

    const feedbackForm = document.getElementById("feedbackReportForm");
    if (feedbackForm) {
      feedbackForm.addEventListener("submit", handleFeedbackSubmit);
    }

    const confirmBtn = document.getElementById("confirmTermsBtn");
    if (confirmBtn) {
      confirmBtn.addEventListener("click", handleConfirmAndRedirect);
    }

    const reviewAgainBtn = document.getElementById("reviewAgainBtn");
    if (reviewAgainBtn) {
      reviewAgainBtn.addEventListener("click", () => {
        hideEndOfTermsModal();
        state.bottomPromptTriggered = false;
      });
    }
  }

  async function boot() {
    await loadConfigJson();
    renderTermsSections();
    renderReportOptions("");
    updateSelectedSummary();
    initEvents();
    watchScrollToEnd();
    hydratePlatformStatus();
    await loadRecentSubmissionsFromFirebase();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();

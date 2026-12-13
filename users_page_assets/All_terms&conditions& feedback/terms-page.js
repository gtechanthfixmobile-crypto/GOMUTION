(function () {
  "use strict";

  const EngineClass = window.GomutionTermsEngine;
  if (!EngineClass) return;

  // Point to your JSON file path in your repository
  const engine = new EngineClass({
    jsonUrl: "./terms-feedback.json"
  });

  const els = {
    brandLogo: document.getElementById("tcBrandLogo"),
    searchInput: document.getElementById("tcSearchInput"),
    categorySelect: document.getElementById("tcCategorySelect"),
    modeSelect: document.getElementById("tcModeSelect"),
    shuffleBtn: document.getElementById("tcShuffleBtn"),
    dynamicRotateBtn: document.getElementById("tcDynamicRotateBtn"),
    modeBanner: document.getElementById("tcModeBanner"),
    clausesContainer: document.getElementById("tcClausesContainer"),
    progressText: document.getElementById("tcProgressText"),
    progressFill: document.getElementById("tcProgressFill"),
    ackNameInput: document.getElementById("tcAckNameInput"),
    ackBtn: document.getElementById("tcAckBtn"),
    ackStatus: document.getElementById("tcAckStatus"),
    fbForm: document.getElementById("tcFeedbackForm"),
    fbName: document.getElementById("tcFbName"),
    fbHandle: document.getElementById("tcFbHandle"),
    fbCategory: document.getElementById("tcFbCategory"),
    fbMood: document.getElementById("tcFbMood"),
    fbRating: document.getElementById("tcFbRating"),
    fbPromptHint: document.getElementById("tcFbPromptHint"),
    fbMessage: document.getElementById("tcFbMessage"),
    fbStatus: document.getElementById("tcFbStatus"),
    fbRecentList: document.getElementById("tcRecentFeedbackList"),
    contactCreator: document.getElementById("tcContactCreator"),
    contactTiktok: document.getElementById("tcContactTiktok"),
    contactGithub: document.getElementById("tcContactGithub"),
    contactRepo: document.getElementById("tcContactRepo"),
    contactArt: document.getElementById("tcContactArt")
  };

  function escapeText(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function populateSelectOptions(selectEl, items, includeAll = false) {
    if (!selectEl || !Array.isArray(items)) return;
    const prefix = includeAll ? [`<option value="ALL">All Categories</option>`] : [];
    selectEl.innerHTML = prefix
      .concat(items.map((item) => `<option value="${escapeText(item)}">${escapeText(item)}</option>`))
      .join("");
  }

  function renderOfficialChannels() {
    const ch = engine.data.officialChannels || {};
    if (els.brandLogo && ch.brandEmblem) {
      els.brandLogo.src = ch.brandEmblem;
    }
    if (els.contactCreator) {
      els.contactCreator.textContent = ch.creatorDisplay || "Godfrey Anthony (@godfreyanthony682)";
    }
    if (els.contactTiktok) {
      els.contactTiktok.href = ch.tiktokUrl || "https://www.tiktok.com/@godfreyanthony682";
      els.contactTiktok.textContent = `${ch.tiktokHandle || "@godfreyanthony682"} (${ch.tiktokUrl || "tiktok.com/@godfreyanthony682"})`;
    }
    if (els.contactGithub) {
      els.contactGithub.href = ch.githubUrl || "https://github.com/gtech-anthfix";
      els.contactGithub.textContent = ch.githubAccount || "gtech-anthfix";
    }
    if (els.contactRepo) {
      els.contactRepo.href = ch.githubRepoUrl || "https://github.com/gtech-anthfix/gtech-anthfixmobile-crypto";
      els.contactRepo.textContent = ch.githubRepo || "gtech-anthfixmobile-crypto";
    }
    if (els.contactArt && ch.featuredArtwork) {
      els.contactArt.src = ch.featuredArtwork;
    }
  }

  function updateProgressBar() {
    const stats = engine.getReadinessStats();
    if (els.progressText) {
      els.progressText.textContent = `Verified Clauses: ${stats.verified} / ${stats.total} (${stats.percent}%)${stats.acknowledged ? " • Accepted" : ""}`;
    }
    if (els.progressFill) {
      els.progressFill.style.width = `${stats.percent}%`;
    }
  }

  function renderModeBanner() {
    const mode = engine.getCurrentMode();
    if (els.modeBanner) {
      els.modeBanner.innerHTML = `<strong>${escapeText(mode.label)}</strong> (${escapeText(mode.badge)}): ${escapeText(mode.intro)}`;
    }
    if (els.modeSelect) {
      els.modeSelect.value = mode.id;
    }
  }

  function renderClauses() {
    renderModeBanner();
    updateProgressBar();
    if (!els.clausesContainer) return;

    const query = els.searchInput ? els.searchInput.value : "";
    const category = els.categorySelect ? els.categorySelect.value : "ALL";
    const clauses = engine.getFilteredClauses(query, category);

    if (clauses.length === 0) {
      els.clausesContainer.innerHTML = `<div class="clause-card"><p class="clause-summary">No matching clauses found. Try clearing your filter or search text.</p></div>`;
      return;
    }

    els.clausesContainer.innerHTML = clauses
      .map((clause) => {
        const blocksHtml = engine.formatClauseBlocks(clause, engine.activeModeId);
        const challenge = clause.verificationChallenge || { question: "", options: [] };
        const isVerified = engine.verifiedClauseIds.has(clause.id);

        const optionsHtml = (challenge.options || [])
          .map(
            (opt, idx) =>
              `<button type="button" class="tc-btn" data-challenge-clause="${escapeText(clause.id)}" data-challenge-opt="${idx}">${escapeText(opt)}</button>`
          )
          .join("");

        return `
          <article class="clause-card">
            <div class="clause-head">
              <span class="clause-code">${escapeText(clause.code)}</span>
              <span class="clause-cat">${escapeText(clause.category)}</span>
            </div>
            <h3>${escapeText(clause.title)}</h3>
            <p class="clause-summary">${escapeText(clause.summary)}</p>
            <div class="clause-blocks">${blocksHtml}</div>
            <div class="challenge-box">
              <div class="challenge-q">Quick Check: ${escapeText(challenge.question)}</div>
              <div class="challenge-opts">${optionsHtml}</div>
              <div class="challenge-result" id="res_${escapeText(clause.id)}">${isVerified ? "Verified for this session." : ""}</div>
            </div>
          </article>
        `;
      })
      .join("");
  }

  function renderRecentFeedback(list) {
    if (!els.fbRecentList) return;
    const items = Array.isArray(list) ? list : [];
    if (items.length === 0) {
      els.fbRecentList.innerHTML = `<div class="recent-item">No local feedback entries recorded yet on this device.</div>`;
      return;
    }
    els.fbRecentList.innerHTML = items
      .slice(0, 5)
      .map(
        (item) => `
          <div class="recent-item">
            <strong>${escapeText(item.name)}</strong> (${escapeText(item.category)} • ${escapeText(item.rating)}/5)
            <p>${escapeText(item.message)}</p>
          </div>
        `
      )
      .join("");
  }

  function bindEvents() {
    if (els.searchInput) {
      els.searchInput.addEventListener("input", renderClauses);
    }
    if (els.categorySelect) {
      els.categorySelect.addEventListener("change", renderClauses);
    }
    if (els.modeSelect) {
      els.modeSelect.addEventListener("change", () => {
        engine.setMode(els.modeSelect.value);
        renderClauses();
      });
    }
    if (els.shuffleBtn) {
      els.shuffleBtn.addEventListener("click", () => {
        const shuffled = engine.toggleShuffle();
        els.shuffleBtn.textContent = shuffled ? "Order: Shuffled" : "Shuffle Order";
        renderClauses();
      });
    }
    if (els.dynamicRotateBtn) {
      els.dynamicRotateBtn.addEventListener("click", () => {
        engine.pickNextDynamicMode();
        renderClauses();
      });
    }

    if (els.clausesContainer) {
      els.clausesContainer.addEventListener("click", (ev) => {
        const btn = ev.target.closest("[data-challenge-clause]");
        if (!btn) return;
        const clauseId = btn.dataset.challengeClause;
        const optIdx = Number(btn.dataset.challengeOpt);
        const outcome = engine.answerChallenge(clauseId, optIdx);
        const resultEl = document.getElementById(`res_${clauseId}`);
        if (resultEl) {
          resultEl.textContent = outcome.ok
            ? `Correct! ${outcome.explanation}`
            : "Not quite—try another option to verify this clause.";
        }
        updateProgressBar();
      });
    }

    if (els.ackBtn) {
      els.ackBtn.addEventListener("click", async () => {
        const builderName = els.ackNameInput ? els.ackNameInput.value : "";
        els.ackBtn.disabled = true;
        const res = await engine.acceptTerms(builderName);
        els.ackBtn.disabled = false;
        if (els.ackStatus) {
          els.ackStatus.textContent = res.syncedRemote
            ? `Terms recorded for ${res.record.builder} (saved locally + synced to RTDB).`
            : `Terms recorded locally for ${res.record.builder}.`;
        }
        updateProgressBar();
      });
    }

    if (els.fbForm) {
      els.fbForm.addEventListener("submit", async (ev) => {
        ev.preventDefault();
        if (els.fbStatus) els.fbStatus.textContent = "Sending feedback...";

        const result = await engine.submitFeedback({
          name: els.fbName ? els.fbName.value : "",
          contactHandle: els.fbHandle ? els.fbHandle.value : "",
          category: els.fbCategory ? els.fbCategory.value : "General Feedback",
          mood: els.fbMood ? els.fbMood.value : "Helpful & Constructive",
          rating: els.fbRating ? els.fbRating.value : 5,
          message: els.fbMessage ? els.fbMessage.value : ""
        });

        if (!result.ok) {
          if (els.fbStatus) els.fbStatus.textContent = result.error;
          return;
        }

        if (els.fbMessage) els.fbMessage.value = "";
        if (els.fbStatus) {
          els.fbStatus.textContent = result.syncedRemote
            ? "Feedback submitted and synced to Firebase Realtime Database."
            : "Feedback saved locally on your device.";
        }
        renderRecentFeedback(result.history);
      });
    }
  }

  async function init() {
    await engine.loadData();

    const categories = Array.from(
      new Set((engine.data.termsSections || []).map((c) => c.category).filter(Boolean))
    );
    populateSelectOptions(els.categorySelect, categories, true);

    if (els.modeSelect && Array.isArray(engine.data.presentationModes)) {
      els.modeSelect.innerHTML = engine.data.presentationModes
        .map((m) => `<option value="${escapeText(m.id)}">${escapeText(m.label)}</option>`)
        .join("");
    }

    populateSelectOptions(els.fbCategory, engine.data.feedbackConfig.categories || [], false);
    populateSelectOptions(els.fbMood, engine.data.feedbackConfig.moods || [], false);

    if (els.fbPromptHint && Array.isArray(engine.data.feedbackConfig.prompts) && engine.data.feedbackConfig.prompts.length > 0) {
      const idx = Math.floor(Math.random() * engine.data.feedbackConfig.prompts.length);
      els.fbPromptHint.textContent = `Prompt idea: ${engine.data.feedbackConfig.prompts[idx]}`;
    }

    if (engine.ackState && engine.ackState.builder && els.ackNameInput) {
      els.ackNameInput.value = engine.ackState.builder;
    }

    renderOfficialChannels();
    renderClauses();
    renderRecentFeedback(engine.localFeedback);
    bindEvents();
  }

  init();
})();

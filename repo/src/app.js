/* =========================================================================
 * RxSign app — UI wiring and orchestration
 * -------------------------------------------------------------------------
 * Owns the DOM, wires the SignSpeakClient, dialogue machine, counseling
 * card, and accessibility helpers. Exposed as `App` for the self-test.
 * ========================================================================= */
(function (global) {
  "use strict";

  const $ = (id) => document.getElementById(id);

  const app = {
    client: null,
    machine: null,
    questions: [],
    captions: [],
    lastCard: null,
    elements: {}
  };

  const PRESET_COUNSELING = "Amoxicillin 500 mg — take one capsule three times daily, after meals. Finish the full course. Watch for rash, diarrhea, or swelling; seek care if they appear. Keep out of reach of children.";

  function timestamp() {
    return new Date().toLocaleTimeString("en-US", { hour12: false });
  }

  function pushLog(kind, text, status) {
    const list = app.elements.sessionLog;
    if (!list) return;
    const li = document.createElement("li");
    const time = document.createElement("time");
    time.textContent = timestamp();
    li.appendChild(time);
    const label = document.createElement("strong");
    label.textContent = "[" + kind + "] ";
    li.appendChild(label);
    li.appendChild(document.createTextNode(text));
    if (status) {
      const s = document.createElement("span");
      s.textContent = " — status: " + status;
      li.appendChild(s);
    }
    app.elements.sessionLog.appendChild(li);
  }

  function showError(scope, err) {
    const banner = app.elements.errorBanner;
    const msg = app.client.friendlyMessage(err);
    if (banner) {
      banner.hidden = false;
      banner.textContent = "⚠ " + scope + ": " + msg;
    }
    pushLog(scope, msg, err && err.code ? err.code : "error");
  }

  function clearError() {
    const banner = app.elements.errorBanner;
    if (banner) {
      banner.hidden = true;
      banner.textContent = "";
    }
  }

  /* ----------------------------- renderers ---------------------------- */

  function renderQuestion(utterance, snapshot) {
    app.questions.push(utterance);
    const mount = app.elements.pharmacistQuestions;
    if (!mount) return;
    const card = document.createElement("article");
    card.className = "card";

    const tag = document.createElement("span");
    tag.className = "tag";
    tag.textContent = utterance.tag;

    const text = document.createElement("div");
    text.className = "text";
    text.textContent = utterance.text;

    const meta = document.createElement("div");
    meta.className = "meta";
    const pct = Math.round((utterance.confidence || 0) * 100);
    meta.textContent = "Confidence " + pct + "% · state: " + snapshot.state;

    const bar = document.createElement("div");
    bar.className = "confidence";
    const fill = document.createElement("span");
    fill.style.width = pct + "%";
    bar.appendChild(fill);

    card.append(tag, text, meta, bar);
    app.elements.pharmacistQuestions.appendChild(card);
  }

  function renderCaption(text, kind) {
    app.captions.push(text);
    const mount = app.elements.patientCaptions;
    if (!mount) return;
    const card = document.createElement("article");
    card.className = "card";
    const label = document.createElement("span");
    label.className = "tag";
    label.textContent = kind || "Counseling";
    const body = document.createElement("div");
    body.className = "text";
    body.textContent = text;
    card.append(label, body);
    app.elements.patientCaptions.appendChild(card);
    global.RxA11y.speak(text);
  }

  function renderPrompt(prompt) {
    if (app.elements.machinePrompt) app.elements.machinePrompt.textContent = prompt || "—";
  }

  function refreshCard(confirmation) {
    app.lastCard = global.RxCard.buildCard(app.machine.records, { confirmation });
    if (app.elements.cardPreview) app.elements.cardPreview.textContent = global.RxCard.cardToText(app.lastCard);
    return app.lastCard;
  }

  /* ---------------------------- handlers ----------------------------- */

  async function handleSign(phraseId) {
    try {
      const utterance = await app.client.recognize({ type: "realtime", phraseId });
      const snapshot = app.machine.handleUtterance(utterance);
      renderQuestion(utterance, snapshot);
      renderPrompt(snapshot.prompt);
      pushLog("Patient sign", utterance.text, "recognized (" + utterance.tag + ", conf " + Math.round((utterance.confidence || 0) * 100) + "%)");
      if (snapshot.state === "counseling" || snapshot.state === "confirmed") {
        renderCaption(snapshot.prompt, snapshot.state === "confirmed" ? "Confirmed" : "Counseling");
      }
      refreshCard();
      return snapshot;
    } catch (err) {
      showError("Patient sign", err);
      throw err;
    }
  }

  async function sendCounseling(text) {
    const trimmed = (text || "").trim();
    if (!trimmed) {
      showError("Counseling", new global.SignSpeakError("Type a counseling message first.", "bad_input"));
      return null;
    }
    if (trimmed.length > 1000) {
      showError("Counseling", new global.SignSpeakError("Message exceeds the 1000-character limit.", "bad_input"));
      return null;
    }
    try {
      const avatar = await app.client.generateAvatar(trimmed);
      renderCaption(trimmed, "Counseling");
      pushLog("Pharmacist counseling", trimmed, avatar.note);
      refreshCard();
      return avatar;
    } catch (err) {
      showError("Pharmacist counseling", err);
      throw err;
    }
  }

  function handleConfirmation(choice) {
    app.machine.records.confirmations.push(choice);
    app.machine.state = global.RX_STATES.CONFIRMED;
    if (app.elements.lastStatus) app.elements.lastStatus.textContent = "Last confirmation: " + choice;
    pushLog("Patient confirmation", choice, "recorded");
    refreshCard(choice);
  }

  /** Clear every feed and reset the dialogue machine for a fresh scenario. */
  function resetScenario() {
    app.machine.reset();
    app.questions = [];
    app.captions = [];
    app.lastCard = null;
    const clear = (mount) => { if (mount) mount.innerHTML = ""; };
    clear(app.elements.pharmacistQuestions);
    clear(app.elements.patientCaptions);
    if (app.elements.lastStatus) app.elements.lastStatus.textContent = "No confirmation yet.";
    if (app.elements.counselingInput) app.elements.counselingInput.value = "";
    clearError();
    refreshCard();
    pushLog("Session", "Scenario reset. Fresh counseling loop started.", "ready");
  }

  function exportCard(format) {
    const card = refreshCard();
    if (format === "txt") {
      global.RxCard.downloadFile("rxsign-counseling-card.txt", global.RxCard.cardToText(card), "text/plain;charset=utf-8");
    } else if (format === "json") {
      global.RxCard.downloadFile("rxsign-counseling-card.json", global.RxCard.cardToJSON(card), "application/json");
    } else if (format === "print") {
      global.RxCard.printCard(card);
    }
    pushLog("Card export", format + " requested", "done");
  }

  /* ---------------------------- camera check ------------------------- */

  function checkCamera() {
    const status = app.elements.cameraStatus;
    if (!status) return;
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      status.textContent = "Camera unavailable — placeholder demo mode.";
      return;
    }
    status.textContent = "Camera available (not started) — placeholder demo mode.";
  }

  /* ----------------------------- wiring ------------------------------ */

  function init() {
    app.elements = {
      modeBadge: $("mode-badge"),
      cameraStatus: $("camera-status"),
      pharmacistQuestions: $("pharmacist-questions"),
      patientCaptions: $("patient-captions"),
      lastStatus: $("last-status"),
      sessionLog: $("session-log"),
      testResults: $("test-results"),
      counselingInput: $("counseling-input"),
      machinePrompt: $("machine-prompt"),
      cardPreview: $("card-preview"),
      errorBanner: $("error-banner")
    };

    app.client = new global.SignSpeakClient(global.RX_CONFIG);
    app.machine = new global.DialogueStateMachine();

    document.querySelectorAll("[data-phrase]").forEach((btn) => {
      btn.addEventListener("click", () => handleSign(btn.dataset.phrase));
    });
    document.querySelectorAll("[data-choice]").forEach((btn) => {
      btn.addEventListener("click", () => handleConfirmation(btn.dataset.choice));
    });
    const presetBtn = $("btn-send-preset");
    if (presetBtn) presetBtn.addEventListener("click", () => sendCounseling(PRESET_COUNSELING));
    const customBtn = $("btn-send-custom");
    if (customBtn) customBtn.addEventListener("click", () => {
      sendCounseling(app.elements.counselingInput && app.elements.counselingInput.value);
      if (app.elements.counselingInput) app.elements.counselingInput.value = "";
    });
    document.querySelectorAll("[data-export]").forEach((btn) => {
      btn.addEventListener("click", () => exportCard(btn.dataset.export));
    });
    const fontBtn = $("btn-font");
    if (fontBtn) fontBtn.addEventListener("click", () => {
      const on = global.RxA11y.toggleLargeFont();
      fontBtn.setAttribute("aria-pressed", String(on));
    });
    const contrastBtn = $("btn-contrast");
    if (contrastBtn) contrastBtn.addEventListener("click", () => {
      const on = global.RxA11y.toggleHighContrast();
      contrastBtn.setAttribute("aria-pressed", String(on));
    });
    const speakBtn = $("btn-speak");
    if (speakBtn) speakBtn.addEventListener("click", () => {
      const on = global.RxA11y.toggleSpeak();
      speakBtn.setAttribute("aria-pressed", String(on));
    });
    const resetBtn = $("btn-reset");
    if (resetBtn) resetBtn.addEventListener("click", resetScenario);

    if (app.elements.modeBadge) app.elements.modeBadge.textContent = "Demo mode: " + app.client.mode;
    checkCamera();
    pushLog("Session", "RxSign demo loaded in " + app.client.mode + " mode.", "ready");
    refreshCard();
  }

  global.App = app;
  global.AppInit = init;
  global.APP_PRESET_COUNSELING = PRESET_COUNSELING;
  app.handleSign = handleSign;
  app.sendCounseling = sendCounseling;
  app.handleConfirmation = handleConfirmation;
  app.exportCard = exportCard;
  app.resetScenario = resetScenario;
})(typeof window !== "undefined" ? window : globalThis);

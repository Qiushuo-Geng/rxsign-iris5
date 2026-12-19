/* =========================================================================
 * Browser self-test suite
 * -------------------------------------------------------------------------
 * Runs from the page ("Run self-test" button) or via `runSelfTests()` in
 * the console. Covers the mock dictionary, dialogue state machine,
 * counseling card export, accessibility toggles, client fallback, and the
 * caption/confirmation UI flow.
 * ========================================================================= */
(function (global) {
  "use strict";

  function assert(condition, message) {
    if (!condition) throw new Error(message);
  }

  async function runSelfTests() {
    const results = [];
    const phrases = global.RX_PHRASES;

    const tests = [
      {
        name: "Dictionary: every phrase has text, intent, tag, confidence, segments",
        fn: () => {
          for (const [id, p] of Object.entries(phrases)) {
            assert(typeof p.text === "string" && p.text.length, id + ": text missing");
            assert(typeof p.intent === "string" && p.intent.length, id + ": intent missing");
            assert(typeof p.tag === "string" && p.tag.length, id + ": tag missing");
            assert(typeof p.confidence === "number" && p.confidence >= 0 && p.confidence <= 1, id + ": confidence out of range");
            assert(Array.isArray(p.segments) && p.segments.length > 0, id + ": segments missing");
            for (const s of p.segments) {
              assert(typeof s.start === "number" && typeof s.end === "number" && typeof s.text === "string", id + ": segment shape bad");
            }
          }
        }
      },
      {
        name: "Mock engine returns the expected transcript and rejects unknown phrases",
        fn: async () => {
          const u = await global.App.client.recognize({ type: "realtime", phraseId: "drug-amoxicillin" });
          assert(u.text === "I have amoxicillin.", "transcript mismatch");
          assert(u.drug === "Amoxicillin", "drug field mismatch");
          let threw = false;
          try { await global.App.client.recognize({ phraseId: "nope" }); }
          catch (_) { threw = true; }
          assert(threw, "unknown phrase should throw");
        }
      },
      {
        name: "Dialogue machine: greeting → drug → dose → frequency → counseling → confirmed",
        fn: () => {
          const m = new global.DialogueStateMachine();
          const s1 = m.handleUtterance(phrases["greeting"]);
          assert(s1.state === "drug_name", "after greeting: " + s1.state);
          const s2 = m.handleUtterance(phrases["drug-amoxicillin"]);
          assert(s2.state === "dose" && s2.records.drug === "Amoxicillin", "after drug");
          const s3 = m.handleUtterance(phrases["dose-500"]);
          assert(s3.state === "frequency" && s3.records.dose === "500 mg", "after dose");
          const s4 = m.handleUtterance(phrases["freq-tid"]);
          assert(s4.state === "counseling" && s4.records.frequency === "Three times daily", "after frequency");
          const s5 = m.handleUtterance(phrases["got-it"]);
          assert(s5.state === "confirmed" && m.isConfirmed, "after confirmation");
        }
      },
      {
        name: "Repeat utterance returns the machine to counseling",
        fn: () => {
          const m = new global.DialogueStateMachine();
          m.handleUtterance(phrases["drug-ibuprofen"]);
          m.handleUtterance(phrases["dose-200"]);
          m.handleUtterance(phrases["freq-bid"]);
          const rep = m.handleUtterance(phrases["say-again"]);
          assert(rep.state === "counseling", "repeat should go to counseling, got " + rep.state);
        }
      },
      {
        name: "Counseling card: fields populated, text contains drug, JSON parses",
        fn: () => {
          const m = new global.DialogueStateMachine();
          m.handleUtterance(phrases["drug-amoxicillin"]);
          m.handleUtterance(phrases["dose-500"]);
          m.handleUtterance(phrases["freq-tid"]);
          const card = global.RxCard.buildCard(m.records, { confirmation: "Got it" });
          assert(card.drug === "Amoxicillin", "card drug missing");
          assert(card.dose === "500 mg", "card dose missing");
          assert(card.frequency === "Three times daily", "card frequency missing");
          const text = global.RxCard.cardToText(card);
          assert(text.includes("Amoxicillin"), "text export missing drug");
          const json = JSON.parse(global.RxCard.cardToJSON(card));
          assert(json.confirmation === "Got it", "JSON confirmation missing");
        }
      },
      {
        name: "Accessibility toggles update state and root classes",
        fn: () => {
          global.RxA11y.reset();
          const root = document.documentElement;
          assert(global.RxA11y.toggleLargeFont() === true, "large font toggle");
          assert(root.classList.contains("large-font"), "large-font class missing");
          assert(global.RxA11y.toggleHighContrast() === true, "contrast toggle");
          assert(root.classList.contains("high-contrast"), "high-contrast class missing");
          assert(global.RxA11y.toggleSpeak() === true, "speak toggle");
          assert(global.RxA11y.speak("test") === true, "speak should run");
          global.RxA11y.reset();
          assert(!root.classList.contains("large-font"), "reset large-font");
        }
      },
      {
        name: "UI: sending counseling appends a caption; confirmation records status",
        fn: async () => {
          const app = global.App;
          const capBefore = app.captions.length;
          await app.sendCounseling("Test: take twice daily with water.");
          assert(app.captions.length === capBefore + 1, "caption not appended");
          app.handleConfirmation("Got it");
          assert(app.machine.isConfirmed, "machine should be confirmed");
          assert(app.machine.records.confirmations.includes("Got it"), "confirmation not recorded");
        }
      },
      {
        name: "Config defaults to offline mock mode; no secret key in browser",
        fn: () => {
          assert(global.RX_CONFIG.mode === "mock", "default should be mock");
          assert(!global.RX_CONFIG.apiKey, "browser config must not hold a secret key");
          assert(typeof global.SignSpeakClient === "function", "client class missing");
        }
      },
      {
        name: "Error mapper returns a friendly message for known codes",
        fn: () => {
          const client = global.App.client;
          assert(client.friendlyMessage({ code: "auth_failed" }).includes("401"), "auth message");
          assert(client.friendlyMessage({ code: "rate_limited" }).includes("429"), "rate-limit message");
          assert(client.friendlyMessage({ code: "unknown_phrase" }).length > 0, "unknown-phrase message");
          assert(client.friendlyMessage(new Error("boom")).includes("boom"), "fallback message");
        }
      },
      {
        name: "Unknown intent does not crash the machine",
        fn: () => {
          const m = new global.DialogueStateMachine();
          const snap = m.handleUtterance({ text: "??", intent: "unknown", segments: [] });
          assert(typeof snap.prompt === "string" && snap.prompt.length > 0, "fallback prompt");
        }
      },
      {
        name: "Reset scenario clears feeds, records and machine state",
        fn: async () => {
          const app = global.App;
          await app.handleSign("drug-amoxicillin");
          app.handleConfirmation("Got it");
          assert(app.captions.length > 0 && app.machine.isConfirmed, "precondition: session active");
          app.resetScenario();
          assert(app.machine.state === "idle", "machine should reset to idle");
          assert(app.captions.length === 0 && app.questions.length === 0, "feeds should clear");
          assert(app.machine.records.confirmations.length === 0, "confirmations should clear");
          assert(!app.elements.errorBanner || app.elements.errorBanner.hidden, "error banner hidden after reset");
        }
      },
      {
        name: "Counseling over the 1000-character limit is rejected",
        fn: async () => {
          const app = global.App;
          const result = await app.sendCounseling("x".repeat(1001));
          assert(result === null, "over-limit message returns null");
          assert(!app.elements.errorBanner || !app.elements.errorBanner.hidden, "error banner shown");
          app.resetScenario();
        }
      }
    ];

    for (const t of tests) {
      try {
        await t.fn();
        results.push({ name: t.name, ok: true });
      } catch (err) {
        results.push({ name: t.name, ok: false, error: err.message });
      }
    }

    const pass = results.filter((r) => r.ok).length;
    const box = global.App.elements.testResults;
    box.innerHTML = "";
    const summary = document.createElement("div");
    summary.className = pass === results.length ? "pass" : "fail";
    summary.textContent = "Self-test: " + pass + "/" + results.length + " passed";
    box.appendChild(summary);
    for (const r of results) {
      const line = document.createElement("div");
      line.className = r.ok ? "pass" : "fail";
      line.textContent = (r.ok ? "✔ " : "✘ ") + r.name + (r.error ? " — " + r.error : "");
      box.appendChild(line);
    }
    return results;
  }

  global.runSelfTests = runSelfTests;
})(typeof window !== "undefined" ? window : globalThis);

/* =========================================================================
 * Mock sign-language phrase dictionary (offline demo data)
 * -------------------------------------------------------------------------
 * Each entry stands in for one recognized ASL utterance. In live mode these
 * fields are populated from the Sign-Speak `slr.transcript.done` event
 * (`text`, `segments`, `confidence`); `intent` is classified locally from
 * the transcript for the pharmacy dialogue state machine.
 * ========================================================================= */
(function (global) {
  "use strict";

  const seg = (text, start, end) => ({ start, end, text });

  global.RX_PHRASES = {
    "greeting": {
      text: "Hello, I'd like to pick up my medicine.",
      intent: "greeting",
      tag: "Greeting",
      confidence: 0.9,
      segments: [seg("Hello, I'd like to pick up my medicine.", 0.3, 2.2)]
    },
    "prescription-ready": {
      text: "Is my prescription ready?",
      intent: "status-question",
      tag: "Prescription",
      confidence: 0.88,
      segments: [seg("Is my prescription ready?", 0.3, 1.6)]
    },
    "refill": {
      text: "I need a refill of this medicine.",
      intent: "drug",
      drug: "Refill (to confirm)",
      tag: "Refill",
      confidence: 0.86,
      segments: [seg("I need a refill of this medicine.", 0.3, 1.9)]
    },
    "drug-amoxicillin": {
      text: "I have amoxicillin.",
      intent: "drug",
      drug: "Amoxicillin",
      tag: "Drug",
      confidence: 0.89,
      segments: [seg("I have amoxicillin.", 0.2, 1.6)]
    },
    "drug-ibuprofen": {
      text: "This prescription is ibuprofen.",
      intent: "drug",
      drug: "Ibuprofen",
      tag: "Drug",
      confidence: 0.87,
      segments: [seg("This prescription is ibuprofen.", 0.3, 2.0)]
    },
    "how-take": {
      text: "How do I take this medicine?",
      intent: "dose-question",
      tag: "Dosage",
      confidence: 0.92,
      segments: [seg("How do I take this medicine?", 0.4, 2.1)]
    },
    "dose-500": {
      text: "Is it 500 milligrams?",
      intent: "dose",
      dose: "500 mg",
      tag: "Dose",
      confidence: 0.86,
      segments: [seg("Is it 500 milligrams?", 0.3, 1.8)]
    },
    "dose-200": {
      text: "The bottle says 200 milligrams.",
      intent: "dose",
      dose: "200 mg",
      tag: "Dose",
      confidence: 0.84,
      segments: [seg("The bottle says 200 milligrams.", 0.3, 2.1)]
    },
    "dose-low": {
      text: "Is this dose too small?",
      intent: "dose-question",
      tag: "Dosage",
      confidence: 0.83,
      segments: [seg("Is this dose too small?", 0.4, 1.8)]
    },
    "how-often": {
      text: "How often do I take it?",
      intent: "frequency-question",
      tag: "Frequency",
      confidence: 0.9,
      segments: [seg("How often do I take it?", 0.3, 1.7)]
    },
    "freq-tid": {
      text: "Three times a day?",
      intent: "frequency",
      frequency: "Three times daily",
      tag: "Frequency",
      confidence: 0.88,
      segments: [seg("Three times a day?", 0.2, 1.4)]
    },
    "freq-bid": {
      text: "Twice a day after food?",
      intent: "frequency",
      frequency: "Twice daily, after food",
      tag: "Frequency",
      confidence: 0.85,
      segments: [seg("Twice a day after food?", 0.3, 1.8)]
    },
    "food": {
      text: "Can I take it with food?",
      intent: "food",
      tag: "Food",
      confidence: 0.88,
      segments: [seg("Can I take it with food?", 0.3, 1.7)]
    },
    "headache": {
      text: "Is a headache a normal side effect?",
      intent: "side-effect",
      tag: "Side effect",
      confidence: 0.85,
      segments: [seg("Is a headache a normal side effect?", 0.5, 2.4)]
    },
    "allergy": {
      text: "Could this cause an allergy?",
      intent: "side-effect",
      tag: "Side effect",
      confidence: 0.84,
      segments: [seg("Could this cause an allergy?", 0.4, 1.9)]
    },
    "nausea": {
      text: "What if I feel nauseous?",
      intent: "side-effect",
      tag: "Side effect",
      confidence: 0.82,
      segments: [seg("What if I feel nauseous?", 0.4, 1.7)]
    },
    "rash": {
      text: "What if I get a rash?",
      intent: "side-effect",
      tag: "Side effect",
      confidence: 0.83,
      segments: [seg("What if I get a rash?", 0.3, 1.6)]
    },
    "got-it": {
      text: "I understand, thank you.",
      intent: "confirm",
      tag: "Confirmation",
      confidence: 0.94,
      segments: [seg("I understand, thank you.", 0.3, 1.8)]
    },
    "say-again": {
      text: "Can you say that again?",
      intent: "repeat",
      tag: "Repeat",
      confidence: 0.87,
      segments: [seg("Can you say that again?", 0.3, 1.7)]
    },
    "thanks": {
      text: "Thank you.",
      intent: "thanks",
      tag: "Thanks",
      confidence: 0.95,
      segments: [seg("Thank you.", 0.2, 1.0)]
    }
  };
})(typeof window !== "undefined" ? window : globalThis);

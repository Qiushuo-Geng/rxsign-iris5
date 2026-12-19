/* =========================================================================
 * Pharmacy dialogue state machine
 * -------------------------------------------------------------------------
 * Multi-turn counseling flow at the pickup counter:
 *
 *   idle → drug_name → dose → frequency → counseling → confirmed
 *
 * The machine only reasons about intent + structured records; it never
 * touches the DOM. Prompts are returned to the app layer for rendering.
 * ========================================================================= */
(function (global) {
  "use strict";

  const STATES = Object.freeze({
    IDLE: "idle",
    DRUG_NAME: "drug_name",
    DOSE: "dose",
    FREQUENCY: "frequency",
    COUNSELING: "counseling",
    CONFIRMED: "confirmed"
  });

  class DialogueStateMachine {
    constructor() {
      this.reset();
    }

    reset() {
      this.state = STATES.IDLE;
      this.records = {
        drug: null,
        dose: null,
        frequency: null,
        foodRelation: null,
        sideEffects: [],
        confirmations: []
      };
      this.events = [];
      return this.snapshot();
    }

    /**
     * Route one recognized utterance through the machine.
     * @param {object} utterance  { text, intent, drug?, dose?, frequency? }
     * @returns {{state:string, prompt:string, records:object, events:Array}}
     */
    handleUtterance(utterance) {
      const prev = this.state;
      const intent = utterance.intent || "unknown";
      let prompt = "";

      switch (intent) {
        case "greeting":
          prompt = "Welcome. Which medication are you picking up today?";
          if (this.state === STATES.IDLE) this.state = STATES.DRUG_NAME;
          break;

        case "drug":
          this.records.drug = utterance.drug || this.records.drug || utterance.text;
          this.state = STATES.DOSE;
          prompt = "Thanks. What dose is shown on the label?";
          break;

        case "dose-question":
          prompt = "Please check the dose printed on the bottle or box.";
          break;

        case "status-question":
          prompt = "Let me check whether your prescription is ready at the counter.";
          break;

        case "dose":
          this.records.dose = utterance.dose || this.records.dose;
          this.state = STATES.FREQUENCY;
          prompt = "How often will you take it?";
          break;

        case "frequency-question":
          prompt = "How many times per day is it prescribed?";
          break;

        case "frequency":
          this.records.frequency = utterance.frequency || this.records.frequency;
          this.state = STATES.COUNSELING;
          prompt = this._counselingPrompt();
          break;

        case "food":
          this.records.foodRelation = "Asked about taking it with food.";
          prompt = this._counselingPrompt();
          if (this.state !== STATES.CONFIRMED) this.state = STATES.COUNSELING;
          break;

        case "side-effect":
          this.records.sideEffects.push(utterance.text);
          prompt = this._counselingPrompt();
          if (this.state !== STATES.CONFIRMED) this.state = STATES.COUNSELING;
          break;

        case "repeat":
          this.state = STATES.COUNSELING;
          prompt = "Let me repeat the counseling: " + this._counselingPrompt();
          break;

        case "confirm":
          this.records.confirmations.push(utterance.text);
          this.state = STATES.CONFIRMED;
          prompt = "Glad it is clear. Your counseling record has been saved.";
          break;

        case "thanks":
          prompt = "You are welcome. Stay safe.";
          break;

        default:
          prompt = "Sorry, I did not catch that. Could you repeat the question?";
      }

      this.events.push({ from: prev, to: this.state, intent, text: utterance.text });
      return this.snapshot(prompt);
    }

    _counselingPrompt() {
      const r = this.records;
      const parts = [];
      parts.push(r.drug ? "Drug: " + r.drug : "Drug: to confirm");
      parts.push(r.dose ? "Dose: " + r.dose : "Dose: to confirm");
      parts.push(r.frequency ? "Frequency: " + r.frequency : "Frequency: to confirm");
      if (r.foodRelation) parts.push("Food: " + r.foodRelation);
      parts.push("Warnings: finish the full course; seek care for rash, swelling, or severe diarrhea.");
      return parts.join(" · ");
    }

    snapshot(prompt) {
      return {
        state: this.state,
        prompt: prompt || "",
        records: JSON.parse(JSON.stringify(this.records)),
        events: this.events.slice()
      };
    }

    /** True once the counseling loop has reached confirmation. */
    get isConfirmed() {
      return this.state === STATES.CONFIRMED;
    }
  }

  global.DialogueStateMachine = DialogueStateMachine;
  global.RX_STATES = STATES;
})(typeof window !== "undefined" ? window : globalThis);

/* =========================================================================
 * Accessibility helpers — large text, high contrast, speech readout
 * -------------------------------------------------------------------------
 * Toggles persist for the session only. Speech uses the browser's built-in
 * synthesis as a fallback; in live mode the same hook can call the
 * /audio/speech endpoint instead.
 * ========================================================================= */
(function (global) {
  "use strict";

  const root = () => global.document && global.document.documentElement;

  const A11y = {
    state: { largeFont: false, highContrast: false, speakCaptions: false },

    toggleLargeFont() {
      this.state.largeFont = !this.state.largeFont;
      root().classList.toggle("large-font", this.state.largeFont);
      return this.state.largeFont;
    },

    toggleHighContrast() {
      this.state.highContrast = !this.state.highContrast;
      root().classList.toggle("high-contrast", this.state.highContrast);
      return this.state.highContrast;
    },

    toggleSpeak() {
      this.state.speakCaptions = !this.state.speakCaptions;
      if (!this.state.speakCaptions && global.speechSynthesis) {
        global.speechSynthesis.cancel();
      }
      return this.state.speakCaptions;
    },

    /** Speak text if speech readout is enabled; no-op otherwise. */
    speak(text) {
      if (!this.state.speakCaptions) return false;
      if (!global.speechSynthesis || !text) return false;
      global.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.rate = 1;
      utter.lang = "en-US";
      global.speechSynthesis.speak(utter);
      return true;
    },

    reset() {
      this.state.largeFont = false;
      this.state.highContrast = false;
      this.state.speakCaptions = false;
      const r = root();
      r.classList.remove("large-font", "high-contrast");
      if (global.speechSynthesis) global.speechSynthesis.cancel();
    }
  };

  global.RxA11y = A11y;
})(typeof window !== "undefined" ? window : globalThis);

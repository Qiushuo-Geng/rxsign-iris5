/* =========================================================================
 * RxSign configuration
 * -------------------------------------------------------------------------
 * The browser never holds a Sign-Speak secret key (s8k_sk_). Config can be
 * injected by the dev/backend server as `window.__RX_CONFIG__`; otherwise the
 * app defaults to a fully offline mock build.
 *
 *   mode: "mock"  -> local scripted engine, no network, no credentials
 *   mode: "live"  -> call the Sign-Speak API; requires a backend that mints
 *                    short-lived client secrets (s8k_cs_) and proxies jobs
 * ========================================================================= */
(function (global) {
  "use strict";

  const defaults = {
    mode: "mock",
    apiBase: "https://api.sign-speak.com/v1",
    model: "iris.5.glance",
    // Backend endpoint that mints a client secret server-side.
    clientSecretEndpoint: "/api/client-secret",
    // Optional: publishable key for browser-facing calls (legacy public keys).
    publishableKey: ""
  };

  const injected = (global && global.__RX_CONFIG__) || {};
  global.RX_CONFIG = Object.assign({}, defaults, injected);

  // Safety: a live build without a backend mint endpoint falls back to mock.
  if (global.RX_CONFIG.mode === "live" && !global.RX_CONFIG.clientSecretEndpoint) {
    global.RX_CONFIG.mode = "mock";
  }
})(typeof window !== "undefined" ? window : globalThis);

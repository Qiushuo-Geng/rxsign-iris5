/* =========================================================================
 * SignSpeakClient — Sign-Speak API adapter
 * -------------------------------------------------------------------------
 * One layer between the UI and the network. Two modes:
 *
 *  - mock (default, offline): answers from the local phrase dictionary;
 *    no network call, no credentials, safe for the demo video.
 *  - live: talks to our same-origin backend seam (/api/*) for everything
 *    that needs the secret key (s8k_sk_). The secret NEVER lives in this
 *    file or in the browser. For WebRTC the backend only mints a
 *    short-lived client secret (s8k_cs_) and the browser presents that
 *    short-lived token directly to the realtime call endpoint.
 *
 * Verified live paths (https://docs.sign-speak.com/):
 *  - Realtime ASL recognition (WebRTC): client secret → POST /realtime/calls
 *  - Async video recognition: backend POST /files → POST /sign/translations
 *  - ASL avatar generation:   backend POST /sign/generations (slg.3.md)
 *  - Text to speech (MP3):    backend POST /audio/speech (tts.1)
 * ========================================================================= */
(function (global) {
  "use strict";

  class SignSpeakError extends Error {
    constructor(message, code) {
      super(message);
      this.name = "SignSpeakError";
      this.code = code || "unknown";
    }
  }

  const FRIENDLY_MESSAGES = Object.freeze({
    auth_failed: "Sign-in to the Sign-Speak service failed (401). Check the backend secret key.",
    forbidden: "This key is not allowed for that endpoint (403).",
    rate_limited: "Rate limit reached (429). Wait for Retry-After, then retry.",
    unknown_phrase: "The sign was not recognized. Please repeat slowly.",
    empty_transcript: "No clear transcript was returned. Check lighting and gesture, then retry.",
    job_failed: "The recognition or avatar task failed on the service side.",
    poll_timeout: "Recognition timed out. Please try again.",
    no_webrtc: "This browser does not support WebRTC.",
    no_secret_endpoint: "No backend client-secret endpoint is configured.",
    secret_failed: "The backend could not mint a short-lived client secret.",
    secret_bad_shape: "The client-secret response was missing the expected value.",
    media_rejected: "The uploaded video was rejected by the service.",
    mock_mode: "This path needs live mode. Restart the server with RX_SPEAK_MODE=live.",
    live_unavailable: "Live mode is not configured on the server (missing SIGN_SPEAK_API_KEY).",
    bad_input: "Live recognition needs a video file or a camera stream.",
    avatar_failed: "Avatar generation failed. Check the backend log and try again.",
    backend_error: "The RxSign backend returned an error. Check the server log.",
    not_wired: "This helper is not wired in the current build."
  });

  class SignSpeakClient {
    /**
     * @param {object} config  RX_CONFIG (see src/config.js)
     * @param {object} [deps]  injectable seams for tests
     */
    constructor(config, deps) {
      this.config = config;
      this.deps = deps || {};
      // Bind native fetch to its global: calling it as `this.fetch(...)` otherwise
      // throws "Illegal invocation" in browsers.
      this.fetch = this.deps.fetch || (global.fetch ? global.fetch.bind(global) : null);
      this.activeSession = null;
    }

    get mode() {
      return this.config.mode === "live" ? "live" : "mock";
    }

    /** Map an error to a short, user-facing message for the UI banner. */
    friendlyMessage(err) {
      if (!err) return "Something went wrong.";
      const code = err.code || "unknown";
      return FRIENDLY_MESSAGES[code] || err.message || "Something went wrong.";
    }

    /* ------------------------- unified entry ------------------------- */

    /**
     * Recognize sign language.
     * @param {object} input
     * @param {"realtime"|"video"} [input.type]  live routing
     * @param {string} [input.phraseId]           mock dictionary key
     * @param {Blob|File} [input.file]            async video file
     * @param {MediaStream} [input.mediaStream]  realtime camera stream
     * @param {object} [input.handlers]           onDelta / onDone callbacks
     */
    async recognize(input) {
      if (this.mode !== "live") {
        return this.recognizeMock(input.phraseId);
      }
      if (input.type === "video" && input.file) {
        return this.recognizeVideoAsync(input.file);
      }
      if (input.type === "realtime" && input.mediaStream) {
        return this.startRealtime({
          mediaStream: input.mediaStream,
          handlers: input.handlers || {}
        });
      }
      throw new SignSpeakError("Live recognition needs a video file or media stream.", "bad_input");
    }

    /* --------------------------- mock path --------------------------- */

    async recognizeMock(phraseId) {
      const phrases = this.deps.phrases || global.RX_PHRASES || {};
      const phrase = phrases[phraseId];
      if (!phrase) throw new SignSpeakError("Unknown mock phrase: " + phraseId, "unknown_phrase");
      await this._delay(350);
      return JSON.parse(JSON.stringify(phrase));
    }

    /* --------------------- async REST: video → text ------------------ */

    /**
     * Upload a recorded clip to our backend; the server performs
     * POST /files (purpose first) → /sign/translations (iris.5.glance) and
     * polls to completion. The response is {text, segments, confidence,
     * jobId, fileId, usage}.
     */
    async recognizeVideoAsync(file) {
      this._requireLive();
      const endpoint = this.config.recognizeEndpoint || "/api/recognize-video";
      const res = await this.fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": file.type || "video/mp4",
          "X-File-Name": file.name || "input.mp4"
        },
        body: file
      });
      const body = await this._json(res);
      if (!res.ok) throw this._errorFromResponse(res, body, "job_failed");
      const text = (body.text || "").trim();
      if (!text) throw new SignSpeakError("Empty transcript.", "empty_transcript");
      return {
        text,
        segments: body.segments || [],
        confidence: body.confidence ?? null,
        jobId: body.jobId || null,
        fileId: body.fileId || null,
        usage: body.usage || null
      };
    }

    /* ---------------------- realtime: WebRTC session ----------------- */

    /**
     * Open a realtime recognition session.
     * @param {object} opts
     * @param {MediaStream} opts.mediaStream
     * @param {object} [opts.handlers]  onDelta(text), onDone(utterance), onState(state)
     */
    async startRealtime({ mediaStream, handlers }) {
      this._requireLive();
      if (typeof global.RTCPeerConnection === "undefined") {
        throw new SignSpeakError("WebRTC is not supported in this browser.", "no_webrtc");
      }
      handlers = handlers || {};

      // 1. Backend mints a short-lived client secret (secret key stays server-side).
      const secret = await this._mintClientSecret();

      const pc = new global.RTCPeerConnection({ iceServers: secret.ice_servers || [] });
      const events = pc.createDataChannel("sign-speak-events");
      this.activeSession = { pc, secret: secret.value, callUrl: null };

      events.onmessage = (e) => this._onRealtimeEvent(JSON.parse(e.data), handlers);

      // Media order: audio section first, then video (per docs). Add an
      // audio transceiver even without a microphone track.
      if (!mediaStream.getAudioTracks().length) {
        pc.addTransceiver("audio");
      }
      mediaStream.getAudioTracks().forEach((t) => pc.addTrack(t, mediaStream));
      mediaStream.getVideoTracks().forEach((t) => pc.addTrack(t, mediaStream));

      await pc.setLocalDescription(await pc.createOffer());
      const res = await this._authFetch(`${this.config.apiBase}/realtime/calls`, {
        method: "POST",
        headers: { "Content-Type": "application/sdp" },
        body: pc.localDescription.sdp,
        token: secret.value
      });
      if (res.status !== 201) {
        throw new SignSpeakError("Realtime session rejected: HTTP " + res.status, "call_rejected");
      }
      this.activeSession.callUrl = new URL(res.headers.get("Location"), this.config.apiBase).toString();
      await pc.setRemoteDescription({ type: "answer", sdp: await res.text() });

      handlers.onState && handlers.onState("admitted");
      this._sendEvent(events, { type: "slr.start" });
      return {
        channel: events,
        hangup: () => this.hangup()
      };
    }

    async hangup() {
      if (!this.activeSession) return;
      const { pc, callUrl, secret } = this.activeSession;
      if (callUrl) {
        try {
          await this._authFetch(callUrl, { method: "DELETE", token: secret });
        } catch (_) { /* closing the peer connection ends the session anyway */ }
      }
      pc.close();
      this.activeSession = null;
    }

    _onRealtimeEvent(data, handlers) {
      switch (data.type) {
        case "slr.transcript.delta":
          handlers.onDelta && handlers.onDelta(data.text);
          break;
        case "slr.transcript.done":
          handlers.onDone && handlers.onDone({
            text: data.text,
            segments: data.segments || [],
            confidence: data.confidence ?? null,
            itemId: data.item_id
          });
          break;
        case "session.admitted":
          handlers.onState && handlers.onState("admitted");
          break;
        case "session.ended":
          handlers.onState && handlers.onState("ended:" + (data.reason || "unknown"));
          break;
        case "error":
          handlers.onState && handlers.onState("error:" + (data.message || "unknown"));
          break;
      }
    }

    _sendEvent(channel, event) {
      channel.send(JSON.stringify(Object.assign({ event_id: this._uuid() }, event)));
    }

    async _mintClientSecret() {
      if (!this.config.clientSecretEndpoint) {
        throw new SignSpeakError("No backend client-secret endpoint configured.", "no_secret_endpoint");
      }
      const res = await this.fetch(this.config.clientSecretEndpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          session: { modalities: ["slr"], slr: { model: this.config.model } }
        })
      });
      const body = await this._json(res);
      if (!res.ok) throw this._errorFromResponse(res, body, "secret_failed");
      if (!body.client_secret || !body.client_secret.value) {
        throw new SignSpeakError("Client secret response missing client_secret.value", "secret_bad_shape");
      }
      return { value: body.client_secret.value, ice_servers: body.ice_servers || [] };
    }

    /* --------------------- avatar generation: text → ASL ------------- */

    /**
     * Ask the backend to generate a Sign-Speak ASL avatar video for `text`
     * using slg.3.md, then poll /api/avatar-jobs/:id until completed.
     * @param {string} text
     * @returns {Promise<{jobId:string|null, avatarUrl:string|null, durationSec:number|null, model:string|null, note:string}>}
     */
    async generateAvatar(text) {
      if (this.mode !== "live") {
        await this._delay(250);
        return {
          jobId: null,
          avatarUrl: null,
          durationSec: null,
          model: null,
          note: "ASL avatar placeholder — live mode generates a real signing video via /api/generate-avatar."
        };
      }
      this._requireLive();
      const endpoint = this.config.avatarEndpoint || "/api/generate-avatar";
      const pollBase = this.config.avatarJobEndpoint || "/api/avatar-jobs";
      const queueRes = await this.fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text })
      });
      let job = await this._json(queueRes);
      if (!queueRes.ok || !job.id) throw this._errorFromResponse(queueRes, job, "avatar_failed");

      let attempts = 0;
      while (job.status !== "completed" && job.status !== "failed" && job.status !== "canceled") {
        if (attempts >= 90) throw new SignSpeakError("Avatar job polling timed out.", "poll_timeout");
        await this._delay(2000);
        attempts += 1;
        const pollRes = await this.fetch(`${pollBase}/${encodeURIComponent(job.id)}`, { method: "GET" });
        job = await this._json(pollRes);
        if (!pollRes.ok) throw this._errorFromResponse(pollRes, job, "avatar_failed");
      }
      if (job.status === "failed" || job.status === "canceled") {
        throw new SignSpeakError("Avatar job " + job.status + ": " + JSON.stringify(job.error || {}), "job_failed");
      }
      const output = job.output || {};
      const avatarUrl = output.url || job.url || null;
      if (!avatarUrl) throw new SignSpeakError("Avatar job completed without output.url", "avatar_failed");
      const duration = typeof output.duration_sec === "number" ? output.duration_sec : null;
      return {
        jobId: job.id,
        avatarUrl,
        durationSec: duration,
        model: job.model || this.config.slgModel || null,
        segments: job.segments || [],
        usage: job.usage || null,
        note: `ASL avatar video generated (${job.model || this.config.slgModel || "slg.3.md"}${duration ? ", " + duration + "s" : ""}).`
      };
    }

    /* ----------------------- speech: text ↔ audio --------------------- */

    /** Text to speech → MP3 object URL via backend /api/speak (live) or null (mock). */
    async speak(text) {
      if (this.mode !== "live") return { audioUrl: null, note: "Browser speech synthesis placeholder." };
      this._requireLive();
      const endpoint = this.config.speakEndpoint || "/api/speak";
      const res = await this.fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text })
      });
      if (!res.ok) {
        const body = await this._json(res);
        throw this._errorFromResponse(res, body, "job_failed");
      }
      const blob = await res.blob();
      return { audioUrl: global.URL ? global.URL.createObjectURL(blob) : null, note: "MP3 from /api/speak (tts.1)." };
    }

    /** Speech to text is not part of the hackathon UI path; live mode fails clearly. */
    async transcribeAudio() {
      if (this.mode !== "live") return { text: "", note: "Mock transcription." };
      throw new SignSpeakError("Audio transcription is not wired in this build; use recognizeVideoAsync for signing videos.", "not_wired");
    }

    /* ------------------------- internal helpers --------------------- */

    _requireLive() {
      if (this.mode !== "live") throw new SignSpeakError("Client is in mock mode.", "mock_mode");
    }

    async _authFetch(url, opts) {
      const headers = Object.assign({}, (opts && opts.headers) || {});
      const token = (opts && opts.token) || this.config.publishableKey;
      if (token) headers.Authorization = "Bearer " + token;
      const res = await this.fetch(url, Object.assign({}, opts, { headers }));
      if (res.status === 401) throw new SignSpeakError("Authentication failed (401).", "auth_failed");
      if (res.status === 403) throw new SignSpeakError("Key not allowed for this endpoint (403).", "forbidden");
      if (res.status === 429) throw new SignSpeakError("Rate limited (429). Retry after Retry-After.", "rate_limited");
      return res;
    }

    async _json(res) {
      const text = await res.text();
      try { return JSON.parse(text); } catch (_) { return { raw: text }; }
    }

    _errorFromResponse(res, body, fallbackCode) {
      const err = body && body.error;
      const code = (err && err.code) || (res.status === 401 ? "auth_failed" : res.status === 429 ? "rate_limited" : fallbackCode);
      const message = (err && err.message) || (typeof body.error === "string" ? body.error : null) || (body.raw ? body.raw.slice(0, 300) : null) || `HTTP ${res.status}`;
      return new SignSpeakError(`${message} (HTTP ${res.status})`, code);
    }

    _delay(ms) {
      return new Promise((resolve) => setTimeout(resolve, ms));
    }

    _uuid() {
      return global.crypto && global.crypto.randomUUID
        ? global.crypto.randomUUID()
        : "evt-" + Date.now() + "-" + Math.random().toString(16).slice(2);
    }
  }

  global.SignSpeakClient = SignSpeakClient;
  global.SignSpeakError = SignSpeakError;
})(typeof window !== "undefined" ? window : globalThis);
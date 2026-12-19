/* =========================================================================
 * SignSpeakClient — Sign-Speak API adapter
 * -------------------------------------------------------------------------
 * One layer between the UI and the network. Two modes:
 *
 *  - mock (default, offline): answers from the local phrase dictionary;
 *    no network call, no credentials, safe for the demo video.
 *  - live: calls https://api.sign-speak.com/v1. The secret key (s8k_sk_)
 *    NEVER lives in this file or in the browser. The browser obtains a
 *    short-lived client secret (s8k_cs_) from our own backend, which mints
 *    it server-side with the secret key.
 *
 * Supported live paths (per https://docs.sign-speak.com/):
 *  - Realtime ASL recognition (WebRTC): POST /realtime/calls
 *  - Async video recognition:          POST /files → POST /sign/translations
 *  - ASL avatar generation:            POST /sign/generations
 *  - Speech to text:                    POST /audio/transcriptions
 *  - Text to speech (MP3):              POST /audio/speech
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
    job_failed: "The recognition task failed on the service side.",
    poll_timeout: "Recognition timed out. Please try again.",
    no_webrtc: "This browser does not support WebRTC.",
    no_secret_endpoint: "No backend client-secret endpoint is configured.",
    secret_failed: "The backend could not mint a short-lived client secret.",
    secret_bad_shape: "The client-secret response was missing the expected value.",
    media_rejected: "The uploaded video was rejected by the service.",
    mock_mode: "This path is not wired in offline mock mode.",
    bad_input: "Live recognition needs a video file or a camera stream."
  });

  class SignSpeakClient {
    /**
     * @param {object} config  RX_CONFIG (see src/config.js)
     * @param {object} [deps]  injectable seams for tests
     */
    constructor(config, deps) {
      this.config = config;
      this.deps = deps || {};
      this.fetch = this.deps.fetch || global.fetch;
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

    async recognizeVideoAsync(file) {
      this._requireLive();
      const base = this.config.apiBase;

      // 1. Upload the video. `purpose` must come before `file` (per docs).
      const uploadForm = new FormData();
      uploadForm.append("purpose", "input");
      uploadForm.append("file", file);
      const uploadRes = await this._authFetch(`${base}/files`, { method: "POST", body: uploadForm });
      const upload = await this._json(uploadRes);
      if (upload.status === "rejected") {
        throw new SignSpeakError("Video rejected: " + (upload.reason || "unknown"), "media_rejected");
      }

      // 2. Start a translation job.
      const jobRes = await this._authFetch(`${base}/sign/translations`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: this.config.model,
          input: { file_id: upload.id },
          response_format: "text"
        })
      });
      const job = await this._json(jobRes);
      const jobUrl = jobRes.headers && jobRes.headers.get("Location")
        ? new URL(jobRes.headers.get("Location"), base).toString()
        : `${base}/sign/translations/${job.id}`;

      // 3. Poll until completed / failed.
      const finalJob = await this._pollJob(jobUrl);
      const text = (finalJob.text || "").trim();
      if (!text) throw new SignSpeakError("Empty transcript.", "empty_transcript");
      return {
        text,
        segments: finalJob.segments || [],
        confidence: finalJob.confidence ?? null,
        jobId: finalJob.id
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
      if (!res.ok) {
        const body = await res.text();
        throw new SignSpeakError("Client secret mint failed: " + res.status + " " + body, "secret_failed");
      }
      const body = await res.json();
      if (!body.client_secret || !body.client_secret.value) {
        throw new SignSpeakError("Client secret response missing client_secret.value", "secret_bad_shape");
      }
      return { value: body.client_secret.value, ice_servers: body.ice_servers || [] };
    }

    /* --------------------- avatar generation: text → ASL ------------- */

    /**
     * Generate an ASL avatar video job.
     * @param {string} text
     * @returns {Promise<{jobId:string, avatarUrl:string|null, note:string}>}
     */
    async generateAvatar(text) {
      if (this.mode !== "live") {
        await this._delay(250);
        return { jobId: null, avatarUrl: null, note: "ASL avatar placeholder — wired to /sign/generations in live mode." };
      }
      this._requireLive();
      const res = await this._authFetch(`${this.config.apiBase}/sign/generations`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ model: this.config.model, input: { text } })
      });
      const job = await this._json(res);
      const jobUrl = res.headers && res.headers.get("Location")
        ? new URL(res.headers.get("Location"), this.config.apiBase).toString()
        : `${this.config.apiBase}/sign/generations/${job.id}`;
      const finalJob = await this._pollJob(jobUrl);
      return { jobId: finalJob.id, avatarUrl: finalJob.url || null, note: "Avatar video generated." };
    }

    /* ----------------------- speech: text ↔ audio --------------------- */

    /** Text to speech → MP3 object URL (live) or null (mock). */
    async speak(text) {
      if (this.mode !== "live") return { audioUrl: null, note: "Browser speech synthesis placeholder." };
      this._requireLive();
      const res = await this._authFetch(`${this.config.apiBase}/audio/speech`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ input: { text } })
      });
      const blob = await res.blob();
      return { audioUrl: global.URL ? global.URL.createObjectURL(blob) : null, note: "MP3 from /audio/speech." };
    }

    /** Speech to text. */
    async transcribeAudio(blob) {
      if (this.mode !== "live") return { text: "", note: "Mock transcription." };
      this._requireLive();
      const form = new FormData();
      form.append("purpose", "input");
      form.append("file", blob);
      const res = await this._authFetch(`${this.config.apiBase}/audio/transcriptions`, { method: "POST", body: form });
      const job = await this._json(res);
      return { text: job.text || "", segments: job.segments || [] };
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

    async _pollJob(jobUrl, attempts) {
      attempts = attempts || 0;
      const maxAttempts = 30;
      const res = await this._authFetch(jobUrl, { method: "GET" });
      const job = await this._json(res);
      if (job.status === "completed") return job;
      if (job.status === "failed") throw new SignSpeakError("Job failed: " + (job.error || "unknown"), "job_failed");
      if (attempts >= maxAttempts) throw new SignSpeakError("Job polling timed out.", "poll_timeout");
      await this._delay(1000);
      return this._pollJob(jobUrl, attempts + 1);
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

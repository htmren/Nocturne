/**
 * NOCTURNE (2189) — Comm-Link Voice TTS Engine (Phase 2)
 * - Tier 1: Gemini Native TTS (reuses the user's existing BYOK Gemini API Key).
 * - Tier 2: Browser Web Speech API fallback (0 API quota, automatic on error/404/429).
 * - Optional Telephone / Analog bandpass filter (OFF by default to preserve natural voice).
 * - Never persists audio blobs; every async step guarded by playToken to prevent ghost audio.
 */

export const DEFAULT_CALL_VOICE_PREFS = {
  mode: "gemini", // "gemini" | "browser" | "off"
  telephoneFx: false,
  voices: {},
};

export const GEMINI_VOICE_OPTIONS = [
  { id: "Orus", label: "Orus — Trầm chắc · điềm tĩnh" },
  { id: "Iapetus", label: "Iapetus — Rõ ràng · tự nhiên" },
  { id: "Algieba", label: "Algieba — Trầm mượt · lịch lãm" },
  { id: "Enceladus", label: "Enceladus — Trầm nhẹ · ấm êm" },
  { id: "Puck", label: "Puck — Sáng · trẻ trung" },
  { id: "Charon", label: "Charon — Trầm lạnh · ổn định" },
  { id: "Umbriel", label: "Umbriel — Thoải mái · đời thường" },
  { id: "Algenib", label: "Algenib — Khàn trầm · bụi bặm" },
  { id: "Achird", label: "Achird — Mềm nhẹ · gần gũi" },
];

export const DEFAULT_NPC_VOICE_PROFILES = {
  "NPC-CORE-ADRIAN-VOSS": {
    voiceName: "Orus",
    pitch: 0.85,
    rate: 0.94,
    style: "calm, firm, low-pitched, disciplined and concise",
    preview: "Adrian nghe. Có chuyện gì thì nói ngắn gọn thôi.",
  },
  "NPC-CORE-KAEL": {
    voiceName: "Iapetus",
    pitch: 0.96,
    rate: 1.04,
    style: "natural, slightly gritty, casual and lively",
    preview: "Alo? Gọi giờ này là lại sắp kéo tôi vào rắc rối gì nữa đây?",
  },
  "NPC-CORE-LUCIEN-ARDENT": {
    voiceName: "Algieba",
    pitch: 0.82,
    rate: 0.90,
    style: "smooth, composed, refined and unhurried",
    preview: "Tôi nghe. Hi vọng điều cậu sắp nói đủ thú vị để tôi nhấc máy.",
  },
  "NPC-CORE-VINCENT-HALE": {
    voiceName: "Enceladus",
    pitch: 0.90,
    rate: 0.92,
    style: "warm, soft, breathy and reassuring",
    preview: "Alo, tôi đây. Hôm nay cậu có ngủ đủ giấc không đấy?",
  },
  "NPC-CORE-SOREN-VALE": {
    voiceName: "Puck",
    pitch: 1.06,
    rate: 0.98,
    style: "clear, earnest, youthful and gentle",
    preview: "Chào cậu. Đường truyền hôm nay nghe rất rõ, cậu đang ở đâu thế?",
  },
};

const VALID_VOICE_IDS = new Set(GEMINI_VOICE_OPTIONS.map((v) => v.id));
const TTS_FETCH_TIMEOUT_MS = 22000;
const TTS_CACHE_MAX = 24;

export function formatTtsFallbackNotice(err, { timedOut = false } = {}) {
  if (timedOut) {
    return "Gemini TTS phản hồi quá 22 giây — tự chuyển sang giọng trình duyệt.";
  }
  const status = Number(err?.status) || 0;
  if (status === 429) {
    return "Hết hạn mức Gemini TTS tạm thời (HTTP 429) — tự chuyển sang giọng trình duyệt.";
  }
  if (status === 404) {
    return "Key chưa mở model Gemini TTS (HTTP 404) — tự chuyển sang giọng trình duyệt.";
  }
  if (status === 401 || status === 403) {
    return `API Key chưa được cấp quyền Gemini TTS (HTTP ${status}) — tự chuyển sang giọng trình duyệt.`;
  }
  if (status === 400) {
    return "Model không hỗ trợ yêu cầu Gemini TTS này (HTTP 400) — tự chuyển sang giọng trình duyệt.";
  }
  const detail = String(err?.message || "lỗi không xác định").slice(0, 80);
  return `Giọng AI tạm không khả dụng (${detail}) — tự chuyển sang giọng trình duyệt.`;
}

export function getNpcVoiceProfile(npcId, voicePrefs = null) {
  const base = DEFAULT_NPC_VOICE_PROFILES[npcId] || {
    voiceName: "Orus",
    pitch: 0.95,
    rate: 0.98,
    style: "calm, natural, conversational",
    preview: "Alo, tôi đang nghe đây.",
  };
  const override = voicePrefs?.voices?.[npcId];
  const voiceName = override && VALID_VOICE_IDS.has(override) ? override : base.voiceName;
  return {
    voiceName,
    pitch: base.pitch,
    rate: base.rate,
    style: base.style,
    preview: base.preview,
  };
}

export function parsePcmSampleRate(mimeType, fallback = 24000) {
  const m = String(mimeType || "").match(/rate\s*=\s*(\d{4,6})/i);
  if (!m) return fallback;
  const parsed = Number(m[1]);
  return Number.isFinite(parsed) && parsed >= 8000 && parsed <= 96000 ? parsed : fallback;
}

function base64ToUint8Array(base64Str) {
  const clean = String(base64Str || "").replace(/\s+/g, "");
  if (!clean) return new Uint8Array(0);
  if (typeof atob === "function") {
    const bin = atob(clean);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i += 1) {
      out[i] = bin.charCodeAt(i);
    }
    return out;
  }
  return new Uint8Array(Buffer.from(clean, "base64"));
}

export function decodePcm16Base64ToFloat32(base64Str) {
  const bytes = base64ToUint8Array(base64Str);
  const sampleCount = Math.floor(bytes.length / 2);
  const floats = new Float32Array(sampleCount);
  const view = new DataView(bytes.buffer, bytes.byteOffset, sampleCount * 2);
  for (let i = 0; i < sampleCount; i += 1) {
    const int16 = view.getInt16(i * 2, true); // little-endian
    floats[i] = int16 < 0 ? int16 / 32768 : int16 / 32767;
  }
  return floats;
}

function pickVietnameseBrowserVoice() {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return null;
  const voices = window.speechSynthesis.getVoices() || [];
  if (!voices.length) return null;
  const viVoices = voices.filter((v) => /^vi\b/i.test(String(v.lang || "")));
  if (!viVoices.length) return null;
  const preferredMale = viVoices.find((v) => /(namminh|nam minh|male|an\b|minh\b)/i.test(String(v.name || "")));
  return preferredMale || viVoices[0];
}

export function createCallTts({
  synthesizeGeminiTtsFn,
  getApiKey,
  getTtsModel,
  getTtsModels,
  getPrefs,
  onFallbackNotice,
  onSpeakingChange,
} = {}) {
  let ctx = null;
  let muted = false;
  let speaking = false;
  let playToken = 0;
  let activeAbort = null;
  let activeSource = null;
  let activeTimer = 0;
  let fallbackNotifiedInCall = false;
  const audioCache = new Map();

  function rememberAudio(cacheKey, value) {
    if (!cacheKey || !value?.base64Data) return;
    if (audioCache.has(cacheKey)) {
      audioCache.delete(cacheKey);
    }
    audioCache.set(cacheKey, value);
    if (audioCache.size > TTS_CACHE_MAX) {
      const oldest = audioCache.keys().next().value;
      if (oldest !== undefined) audioCache.delete(oldest);
    }
  }

  function resolveTtsCandidates() {
    if (typeof getTtsModels === "function") {
      const list = getTtsModels();
      if (Array.isArray(list) && list.length) {
        return list.filter(Boolean).slice(0, 2);
      }
    }
    if (typeof getTtsModel === "function") {
      const single = getTtsModel();
      if (single) return [single];
    }
    return [undefined];
  }

  function ensureContext() {
    if (ctx) return ctx;
    if (typeof window === "undefined") return null;
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return null;
    try {
      ctx = new AudioCtor();
    } catch {
      ctx = null;
    }
    return ctx;
  }

  function resolvePrefs() {
    const p = typeof getPrefs === "function" ? getPrefs() : null;
    const mode = p?.mode === "browser" || p?.mode === "off" || p?.mode === "gemini"
      ? p.mode
      : DEFAULT_CALL_VOICE_PREFS.mode;
    return {
      mode,
      telephoneFx: Boolean(p?.telephoneFx),
      voices: p?.voices && typeof p.voices === "object" ? p.voices : {},
    };
  }

  function setSpeaking(flag) {
    const next = Boolean(flag);
    if (speaking === next) return;
    speaking = next;
    try {
      onSpeakingChange?.(next);
    } catch {
      // Ignore UI callback errors
    }
  }

  function stopBrowserSpeech() {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore
      }
    }
  }

  function stop() {
    playToken += 1;
    if (activeTimer) {
      clearTimeout(activeTimer);
      activeTimer = 0;
    }
    if (activeAbort) {
      try {
        activeAbort.abort();
      } catch {
        // ignore
      }
      activeAbort = null;
    }
    if (activeSource) {
      try {
        activeSource.onended = null;
        activeSource.stop();
      } catch {
        // already stopped
      }
      try {
        activeSource.disconnect();
      } catch {
        // ignore
      }
      activeSource = null;
    }
    stopBrowserSpeech();
    setSpeaking(false);
  }

  async function playDecodedAudio({ base64Data, mimeType, telephoneFx, analog, token }) {
    const ac = ensureContext();
    if (!ac || ac.state === "closed") {
      throw new Error("Trình duyệt không hỗ trợ Web Audio API.");
    }
    if (ac.state === "suspended") {
      try {
        await ac.resume();
      } catch {
        // continue
      }
    }
    if (token !== playToken) return false;

    let audioBuffer;
    if (/(pcm|l16)/i.test(String(mimeType || ""))) {
      const rate = parsePcmSampleRate(mimeType, 24000);
      const samples = decodePcm16Base64ToFloat32(base64Data);
      if (!samples.length) throw new Error("Dữ liệu PCM rỗng.");
      audioBuffer = ac.createBuffer(1, samples.length, rate);
      audioBuffer.copyToChannel(samples, 0);
    } else {
      const bytes = base64ToUint8Array(base64Data);
      audioBuffer = await ac.decodeAudioData(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength));
    }

    if (token !== playToken) return false;

    return new Promise((resolve) => {
      const source = ac.createBufferSource();
      source.buffer = audioBuffer;

      const gain = ac.createGain();
      gain.gain.value = 1.0;

      if (telephoneFx) {
        const hp = ac.createBiquadFilter();
        hp.type = "highpass";
        hp.frequency.value = 300;
        hp.Q.value = 0.7;

        const lp = ac.createBiquadFilter();
        lp.type = "lowpass";
        lp.frequency.value = analog ? 2800 : 3400;
        lp.Q.value = 0.7;

        source.connect(hp);
        hp.connect(lp);
        lp.connect(gain);
      } else {
        source.connect(gain);
      }
      gain.connect(ac.destination);

      activeSource = source;
      const done = () => {
        if (activeSource === source) activeSource = null;
        try { source.disconnect(); } catch {}
        resolve(true);
      };
      source.onended = done;
      try {
        source.start(0);
      } catch {
        done();
      }
    });
  }

  function speakBrowserTts({ text, pitch, rate, token }) {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      return Promise.resolve(false);
    }
    if (token !== playToken) return Promise.resolve(false);

    return new Promise((resolve) => {
      let settled = false;
      const finish = (ok) => {
        if (settled) return;
        settled = true;
        if (activeTimer) {
          clearTimeout(activeTimer);
          activeTimer = 0;
        }
        resolve(ok);
      };

      const safetyMs = Math.max(9000, text.length * 160);
      activeTimer = setTimeout(() => finish(true), safetyMs);

      try {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(text);
        utter.lang = "vi-VN";
        utter.pitch = Math.max(0.5, Math.min(1.6, Number(pitch) || 1));
        utter.rate = Math.max(0.6, Math.min(1.4, Number(rate) || 1));
        const viVoice = pickVietnameseBrowserVoice();
        if (viVoice) utter.voice = viVoice;
        utter.onend = () => finish(true);
        utter.onerror = () => finish(false);
        window.speechSynthesis.speak(utter);
      } catch {
        finish(false);
      }
    });
  }

  async function speak({
    text,
    npcId,
    tone = "",
    analog = false,
    overrideVoiceName = null,
    overrideMode = null,
    overrideTelephoneFx = null,
  } = {}) {
    const rawJoined = Array.isArray(text) ? text.filter(Boolean).join(" ") : String(text || "");
    const cleanText = rawJoined.replace(/\s+/g, " ").trim();
    const prefs = resolvePrefs();
    const mode = overrideMode === "browser" || overrideMode === "off" || overrideMode === "gemini"
      ? overrideMode
      : prefs.mode;

    if (!cleanText || muted || mode === "off") {
      return { played: false, engine: "off" };
    }

    stop();
    const token = playToken;
    setSpeaking(true);

    const profile = getNpcVoiceProfile(npcId, prefs);
    const voiceName = overrideVoiceName && VALID_VOICE_IDS.has(overrideVoiceName)
      ? overrideVoiceName
      : profile.voiceName;
    const telephoneFx = overrideTelephoneFx !== null ? Boolean(overrideTelephoneFx) : prefs.telephoneFx;

    const cleanTone = String(tone || "").replace(/\s+/g, " ").trim().slice(0, 60);
    void cleanTone;

    try {
      const apiKey = typeof getApiKey === "function" ? String(getApiKey() || "").trim() : "";
      if (mode === "gemini" && apiKey && typeof synthesizeGeminiTtsFn === "function") {
        const cacheKey = `${voiceName}|${cleanText}`;
        const cached = audioCache.get(cacheKey);
        if (cached) {
          audioCache.delete(cacheKey);
          audioCache.set(cacheKey, cached);
          if (token !== playToken) return { played: false, engine: "cancelled" };
          await playDecodedAudio({
            base64Data: cached.base64Data,
            mimeType: cached.mimeType,
            telephoneFx,
            analog,
            token,
          });
          return { played: true, engine: "gemini", voiceName, cached: true };
        }

        const candidates = resolveTtsCandidates();
        let lastErr = null;
        let lastTimedOut = false;

        for (let i = 0; i < candidates.length; i += 1) {
          const ctrl = new AbortController();
          activeAbort = ctrl;
          let timedOut = false;
          const timeoutId = setTimeout(() => {
            timedOut = true;
            try { ctrl.abort(); } catch {}
          }, TTS_FETCH_TIMEOUT_MS);

          try {
            const { base64Data, mimeType } = await synthesizeGeminiTtsFn({
              apiKey,
              model: candidates[i],
              text: cleanText,
              voiceName,
              styleCue: "",
              signal: ctrl.signal,
            });
            clearTimeout(timeoutId);
            if (activeAbort === ctrl) activeAbort = null;
            if (token !== playToken) return { played: false, engine: "cancelled" };

            rememberAudio(cacheKey, { base64Data, mimeType });
            await playDecodedAudio({ base64Data, mimeType, telephoneFx, analog, token });
            return { played: true, engine: "gemini", voiceName };
          } catch (err) {
            clearTimeout(timeoutId);
            if (activeAbort === ctrl) activeAbort = null;
            if (token !== playToken) return { played: false, engine: "cancelled" };
            lastErr = err;
            lastTimedOut = timedOut;
            if (err?.status === 404 && !timedOut && i + 1 < candidates.length) {
              continue;
            }
            break;
          }
        }

        if (!fallbackNotifiedInCall && typeof onFallbackNotice === "function") {
          fallbackNotifiedInCall = true;
          try {
            const noticeErr = lastErr instanceof Error ? lastErr : new Error(String(lastErr || "TTS error"));
            noticeErr.shortNotice = formatTtsFallbackNotice(noticeErr, { timedOut: lastTimedOut });
            onFallbackNotice(noticeErr);
          } catch {
            // ignore
          }
        }
        // Fall through cleanly to browser Web Speech API
      }

      if (token !== playToken) return { played: false, engine: "cancelled" };
      const ok = await speakBrowserTts({
        text: cleanText,
        pitch: profile.pitch,
        rate: profile.rate,
        token,
      });
      return { played: Boolean(ok), engine: "browser" };
    } finally {
      if (token === playToken) {
        setSpeaking(false);
      }
    }
  }

  return {
    unlock() {
      const ac = ensureContext();
      if (ac && ac.state === "suspended") {
        ac.resume().catch(() => {});
      }
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        try { window.speechSynthesis.getVoices(); } catch {}
      }
      return Boolean(ac);
    },
    resetCallNotices() {
      fallbackNotifiedInCall = false;
    },
    clearCache() {
      audioCache.clear();
    },
    setMuted(flag) {
      muted = Boolean(flag);
      if (muted) stop();
    },
    isMuted() {
      return muted;
    },
    isEnabled() {
      return !muted && resolvePrefs().mode !== "off";
    },
    isSpeaking() {
      return speaking;
    },
    speak,
    stop,
  };
}

/**
 * NOCTURNE (2189) — Main Application Controller (Stage 3 Upgraded)
 * Tích hợp trọn bộ 16 ảnh thật + 7 ý tưởng Welcome Hub + Lightbox + Workspace preview.
 */

import {
  createVaultSession,
  hasStoredVault,
  importSlotNocsave,
  triggerFileDownload,
} from "./storage_crypto.js";
import {
  getLocationLabel,
  loadActPack,
  parseAtlasLocations,
} from "./nocpack_loader.js";
import {
  CORE_CAST,
  UNRESOLVED_LINK_OPTIONS,
  advanceGameMinutes,
  appendCallRecord,
  applyLedgerDelta,
  autoCompressRollingSummary,
  buildAnonymizedDiagnostic,
  capAdvisorMessages,
  createNewSlot,
  deepClone,
  ensureCommLink,
  ensureMemoryLayers,
  ensureWeatherState,
  pruneOldLedgerSnapshots,
  formatGameDate,
  getGameCalendar,
  getWeatherDisplay,
  inferDistrictFromLocationId,
  normalizeDistrictName,
  suggestActMode,
} from "./state_engine.js";
import { compileCallRequest, compileGmRequest } from "./compiler.js";
import { evaluateLocationAccess, isLocationVisibleOnMap } from "./access_gate.js";
import { computeHeatSummary } from "./heat_engine.js";
import { createCallAudio } from "./call_audio.js";
import { createCallEngine } from "./call_engine.js";
import {
  DEFAULT_CALL_VOICE_PREFS,
  GEMINI_VOICE_OPTIONS,
  createCallTts,
  getNpcVoiceProfile,
} from "./call_tts.js";
import {
  DEFAULT_FAST_MODEL,
  DEFAULT_MODEL_OPTIONS,
  DEFAULT_TTS_MODEL,
  DEFAULT_TTS_MODEL_CANDIDATES,
  createDeltaStreamFilter,
  listAvailableModels,
  migrateModelId,
  streamGemini,
  synthesizeGeminiTts,
} from "./transport.js";
import { compileAdvisorRequest } from "./advisor_panel.js";
import { DISTRICT_SHOWCASE } from "./welcome_hub.js";
import {
  DISTRICT_CARD_META,
  attachCitizenIdInteractions,
  buildCardDataFromLedger,
  compressAvatarFile,
  renderCitizenIdCardHtml,
} from "./citizen_id_card.js";
import {
  formatYouTubeError,
  loadYouTubeIframeApi,
  parseYouTubeUrl,
} from "./youtube_audio.js";

const CHAR_IMAGES = {
  "NPC-CORE-ADRIAN-VOSS": {
    portrait: "./assets/images/characters/adrian_portrait.webp",
    intimate: "./assets/images/characters/adrian_intimate.webp",
  },
  "NPC-CORE-KAEL": {
    portrait: "./assets/images/characters/kael_portrait.webp",
    intimate: "./assets/images/characters/kael_intimate.webp",
  },
  "NPC-CORE-LUCIEN-ARDENT": {
    portrait: "./assets/images/characters/lucien_portrait.webp",
    intimate: "./assets/images/characters/lucien_intimate.webp",
  },
  "NPC-CORE-VINCENT-HALE": {
    portrait: "./assets/images/characters/vincent_portrait.webp",
    intimate: "./assets/images/characters/vincent_intimate.webp",
  },
  "NPC-CORE-SOREN-VALE": {
    portrait: "./assets/images/characters/soren_portrait.webp",
    intimate: "./assets/images/characters/soren_intimate.webp",
  },
};

const JOB_SUGGESTIONS = [
  "Thợ sửa thiết bị âm thanh analog",
  "Nhân viên lưu trữ ca đêm",
  "Nhà báo điều tra tự do",
  "Sinh viên Midtown Polytech",
  "Bác sĩ trực phòng khám nhỏ",
  "Người giao hàng xuyên tầng",
];

const vault = createVaultSession();

const appState = {
  currentScreen: "gate",
  vaultExists: false,
  activeSlotId: null,
  activeHudTab: "home",
  hudUnread: false,
  atmosphereOn: true,
  audioOn: false,
  mapDistrictFilter: "ALL",
  obStep: 1,
  obLinkCategory: "System",
  obAvatarDataUrl: null,
  obSimDistrict: "home",
  obSimHeat: 0,
  sandboxIdState: {
    name: "Kieran Tan",
    age: 26,
    gender_identity: "Male",
    residenceDistrict: "Underline",
    currentDistrict: "Midtown",
    occupation: "Thợ sửa thiết bị âm thanh analog",
    linkStatus: "Standard",
    heat: 0,
    avatarUrl: null,
  },
  act1Pack: null,
  currentPack: null,
  availableModels: [],
  availableTtsModels: [],
  isStreaming: false,
  abortCtrl: null,
  advisorStreaming: false,
  advisorAbortCtrl: null,
  globalAdvisorMessages: [],
  chatVisibleLimit: 40,
  newsUnread: false,
};

const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => [...document.querySelectorAll(sel)];

function escapeHtml(str) {
  return String(str ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function toast(message, kind = "info") {
  const el = document.createElement("div");
  el.className = `toast ${kind}`;
  el.textContent = message;
  el.onclick = () => el.remove();
  $("#toastStack").appendChild(el);
  setTimeout(() => el.remove(), 4200);
}

function getActiveSlot() {
  return (vault.data.slots || []).find((s) => s.id === appState.activeSlotId) || null;
}

function getDistrictImage(district) {
  const found = DISTRICT_SHOWCASE.find((d) => d.id === district);
  return found ? found.image : DISTRICT_SHOWCASE[0].image;
}

function setDistrictTheme(district, weatherMode = "dry") {
  const target = normalizeDistrictName(district) || "Midtown";
  const mode = target === "The Ether" ? "dry" : (weatherMode === "rain" ? "rain" : "dry");
  document.body.dataset.district = target;
  document.body.dataset.weather = mode;
  const bg = $("#workspaceBgLayer");
  if (bg) {
    bg.style.backgroundImage = `url("${getDistrictImage(target)}")`;
  }
  atmosphereEngine.syncState(target, mode);
  ambientAudio.syncWeather(target, mode);
}

const atmosphereEngine = (() => {
  let canvas = null;
  let ctx = null;
  let rafId = null;
  let lastTickAt = 0;
  let visBound = false;
  let particles = [];
  let district = "Midtown";
  let weatherMode = "dry";
  let enabled = true;
  let userOverride = false;
  let running = false;
  const glowSprites = new Map();

  function getGlowSprite(hexColor) {
    if (glowSprites.has(hexColor)) return glowSprites.get(hexColor);
    const c = document.createElement("canvas");
    c.width = 32;
    c.height = 32;
    const g = c.getContext("2d");
    if (g) {
      const grad = g.createRadialGradient(16, 16, 1, 16, 16, 15);
      grad.addColorStop(0, hexColor);
      grad.addColorStop(0.38, hexColor);
      grad.addColorStop(1, "rgba(0, 0, 0, 0)");
      g.fillStyle = grad;
      g.fillRect(0, 0, 32, 32);
    }
    glowSprites.set(hexColor, c);
    return c;
  }

  const isReducedMotion = () =>
    typeof window !== "undefined" &&
    window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function resize() {
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const w = window.innerWidth;
    const h = window.innerHeight;
    canvas.width = Math.max(1, Math.floor(w * dpr));
    canvas.height = Math.max(1, Math.floor(h * dpr));
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;
    if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function spawnParticles() {
    const w = window.innerWidth || 1280;
    const h = window.innerHeight || 720;
    const isRain = weatherMode === "rain" && district !== "The Ether";
    let count = 65;
    if (district === "The Ether") count = 72;
    else if (isRain) {
      count = district === "Midtown" ? 120 : district === "Underline" ? 95 : district === "Aurelia" ? 80 : 105;
    } else {
      count = district === "Aurelia" ? 65 : district === "Midtown" ? 48 : district === "Underline" ? 56 : 55;
    }
    particles = Array.from({ length: count }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      len:
        district === "Aurelia" ? 14 + Math.random() * 16 :
        district === "Underline" ? 15 + Math.random() * 16 :
        16 + Math.random() * 20,
      lw: district === "Aurelia" ? 0.9 + Math.random() * 0.45 : district === "Zero District" ? 1.25 + Math.random() * 0.65 : 1.05 + Math.random() * 0.5,
      r:
        district === "Midtown" && !isRain ? 2.4 + Math.random() * 4.5 :
        district === "Underline" && !isRain ? 1.8 + Math.random() * 3.4 :
        1.4 + Math.random() * 2.2,
      speed: isRain
        ? (district === "Aurelia" ? 5.2 + Math.random() * 3.4 :
           district === "Underline" ? 5.8 + Math.random() * 3.8 :
           district === "Zero District" ? 7.4 + Math.random() * 4.6 :
           6.8 + Math.random() * 4.8)
        : (district === "Aurelia" ? 0.35 + Math.random() * 0.5 :
           district === "The Ether" ? 0.65 + Math.random() * 1.1 :
           district === "Underline" ? 0.45 + Math.random() * 0.7 :
           district === "Midtown" ? 0.25 + Math.random() * 0.45 :
           0.4 + Math.random() * 0.75),
      drift: (Math.random() - 0.5) * 1.1,
      alpha: isRain
        ? (district === "Aurelia" ? 0.28 + Math.random() * 0.32 : 0.32 + Math.random() * 0.36)
        : (district === "Midtown" ? 0.16 + Math.random() * 0.22 :
           district === "Aurelia" ? 0.34 + Math.random() * 0.38 :
           district === "The Ether" ? 0.38 + Math.random() * 0.4 :
           0.26 + Math.random() * 0.32),
      phase: Math.random() * Math.PI * 2,
    }));
  }

  function tick(now) {
    if (!running || !canvas || !ctx) return;
    if (document.hidden) {
      rafId = null;
      lastTickAt = 0;
      return;
    }
    if (lastTickAt && now - lastTickAt < 24) {
      rafId = requestAnimationFrame(tick);
      return;
    }
    const dtMs = lastTickAt ? Math.min(48, Math.max(10, now - lastTickAt)) : 24;
    lastTickAt = now;
    const dtScale = Math.min(2.5, Math.max(0.5, dtMs / 16.667));
    const w = window.innerWidth;
    const h = window.innerHeight;
    ctx.clearRect(0, 0, w, h);

    if (district === "The Ether") {
      // Digital data pulses drifting up
      for (let i = 0; i < particles.length; i += 1) {
        const p = particles[i];
        const color = i % 2 === 0 ? "#67e8f9" : "#c084fc";
        ctx.fillStyle = color;
        ctx.globalAlpha = p.alpha * 0.45;
        ctx.fillRect(p.x + p.r * 0.35, p.y + p.r, Math.max(1, p.r * 0.5), p.len * 0.55);
        ctx.globalAlpha = p.alpha;
        ctx.fillRect(p.x, p.y, p.r * 1.4, p.r * 1.4);
        p.y -= p.speed * dtScale;
        p.x += p.drift * 0.3 * dtScale;
        if (p.y < -20) {
          p.y = h + 20;
          p.x = Math.random() * w;
        }
      }
    } else if (weatherMode === "rain") {
      // 4 Rain Presets
      if (district === "Aurelia") {
        ctx.strokeStyle = "#e0f2fe";
      } else if (district === "Underline") {
        ctx.strokeStyle = "#fdba74";
      } else if (district === "Zero District") {
        ctx.strokeStyle = "#cbd5e1";
      } else {
        ctx.strokeStyle = "#bae6fd";
      }
      const slant = district === "Aurelia" ? 0.16 : district === "Zero District" ? 0.3 : 0.24;
      ctx.lineCap = "round";
      for (const p of particles) {
        ctx.lineWidth = p.lw;
        ctx.globalAlpha = p.alpha;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x - p.len * slant, p.y + p.len);
        ctx.stroke();
        p.x -= p.speed * slant * dtScale;
        p.y += p.speed * dtScale;
        if (p.y > h + 30) {
          p.y = -30;
          p.x = Math.random() * (w + 180);
        }
      }
    } else if (district === "Aurelia") {
      // Dry: Champagne-gold sun dust motes floating up (pre-rendered sprite, no shadowBlur)
      for (let i = 0; i < particles.length; i += 1) {
        const p = particles[i];
        const col = i % 2 === 0 ? "#fef3c7" : "#f3d299";
        const sprite = getGlowSprite(col);
        const sz = p.r * 2.4;
        ctx.globalAlpha = p.alpha;
        ctx.drawImage(sprite, p.x - sz, p.y - sz, sz * 2, sz * 2);
        p.y -= p.speed * 0.75 * dtScale;
        p.x += Math.sin(p.y * 0.015 + p.phase) * 0.38 * dtScale;
        if (p.y < -16) {
          p.y = h + 16;
          p.x = Math.random() * w;
        }
      }
    } else if (district === "Midtown") {
      // Dry: Drifting neon bay mist & bokeh specks in cobalt/violet (pre-rendered sprite, no shadowBlur)
      for (let i = 0; i < particles.length; i += 1) {
        const p = particles[i];
        const col = i % 3 === 0 ? "#93c5fd" : i % 3 === 1 ? "#c4b5fd" : "#67e8f9";
        const sprite = getGlowSprite(col);
        const sz = p.r * 2.6;
        ctx.globalAlpha = p.alpha;
        ctx.drawImage(sprite, p.x - sz, p.y - sz, sz * 2, sz * 2);
        p.x += (p.drift * 0.45 + Math.sin(p.y * 0.01 + p.phase) * 0.18) * dtScale;
        p.y -= p.speed * 0.55 * dtScale;
        if (p.y < -20 || p.x < -20 || p.x > w + 20) {
          p.y = h + 16;
          p.x = Math.random() * w;
        }
      }
    } else if (district === "Underline") {
      // Dry: Warm rising steam wisps & amber forge dust drifting up (pre-rendered sprite, no shadowBlur)
      for (let i = 0; i < particles.length; i += 1) {
        const p = particles[i];
        const col = i % 3 === 0 ? "#fdba74" : i % 3 === 1 ? "#fed7aa" : "#f59e0b";
        const sprite = getGlowSprite(col);
        const sz = p.r * 2.0;
        ctx.globalAlpha = p.alpha;
        ctx.drawImage(sprite, p.x - sz, p.y - sz, sz * 2, sz * 2);
        p.y -= p.speed * 0.9 * dtScale;
        p.x += Math.sin(p.y * 0.02 + p.phase) * 0.46 * dtScale;
        if (p.y < -18) {
          p.y = h + 18;
          p.x = Math.random() * w;
        }
      }
    } else {
      // Zero District Dry: slow quiet gray ash flecks
      for (let i = 0; i < particles.length; i += 1) {
        const p = particles[i];
        ctx.fillStyle = i % 2 === 0 ? "#e2e8f0" : "#94a3b8";
        ctx.globalAlpha = p.alpha * (Math.random() > 0.16 ? 0.78 : 1.0);
        ctx.fillRect(p.x, p.y, p.r * 2.2, 1.4);
        p.x += p.drift * 0.9 * dtScale;
        p.y += p.speed * 0.4 * dtScale;
        if (p.x < -16 || p.x > w + 16 || p.y > h + 16) {
          p.x = Math.random() * w;
          p.y = Math.random() * h;
        }
      }
    }
    ctx.globalAlpha = 1;
    rafId = requestAnimationFrame(tick);
  }

  function bindVisibility() {
    if (visBound || typeof document === "undefined") return;
    visBound = true;
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) {
        if (rafId) cancelAnimationFrame(rafId);
        rafId = null;
        lastTickAt = 0;
      } else if (running && !rafId) {
        lastTickAt = 0;
        rafId = requestAnimationFrame(tick);
      }
    });
  }

  function updateRunState() {
    if (!canvas) {
      canvas = $("#atmosphereCanvas");
      ctx = canvas ? canvas.getContext("2d") : null;
      if (canvas) {
        resize();
        window.addEventListener("resize", () => {
          resize();
          if (running) spawnParticles();
        });
      }
    }
    if (!canvas) return;
    bindVisibility();
    canvas.classList.toggle("is-off", !enabled);
    const motionAllowed = userOverride || !isReducedMotion();
    const shouldRun = enabled && appState.currentScreen === "play" && motionAllowed;
    if (shouldRun && !running) {
      running = true;
      lastTickAt = 0;
      resize();
      spawnParticles();
      if (!document.hidden) {
        rafId = requestAnimationFrame(tick);
      }
    } else if (!shouldRun && running) {
      running = false;
      lastTickAt = 0;
      if (rafId) cancelAnimationFrame(rafId);
      rafId = null;
      if (ctx) ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
  }

  return {
    syncState(nextDistrict, nextWeatherMode) {
      const d = nextDistrict || district;
      const w = nextWeatherMode === "rain" ? "rain" : "dry";
      if (d !== district || w !== weatherMode) {
        district = d;
        weatherMode = w;
        if (running) spawnParticles();
      }
    },
    syncDistrict(next) {
      if (next && next !== district) {
        district = next;
        if (running) spawnParticles();
      }
    },
    setEnabled(val, { manual = false } = {}) {
      enabled = Boolean(val);
      if (manual) userOverride = true;
      appState.atmosphereOn = enabled;
      updateRunState();
    },
    syncScreen() {
      updateRunState();
    },
  };
})();

const ambientAudio = (() => {
  let audioCtx = null;
  let masterGain = null;
  let bedGain = null;
  let warmFilter = null;
  let dropBuffer = null;
  let dropTimer = null;
  let active = false;
  let volume = 0.35;
  let currentDistrict = "Midtown";
  let currentWeather = "dry";

  function clearDropTimer() {
    if (dropTimer) {
      clearTimeout(dropTimer);
      dropTimer = null;
    }
  }

  function ensureGraph() {
    if (audioCtx) return;
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return;
    audioCtx = new AudioCtor();

    // Gentle lowpass keeps every droplet silky and never harsh
    warmFilter = audioCtx.createBiquadFilter();
    warmFilter.type = "lowpass";
    warmFilter.frequency.value = 4600;
    warmFilter.Q.value = 0.5;

    masterGain = audioCtx.createGain();
    masterGain.gain.value = 0.0001;

    warmFilter.connect(masterGain);
    masterGain.connect(audioCtx.destination);

    // Layer 1: Ultra-soft distant mist bed (quiet air, NOT downpour noise)
    const bedLen = audioCtx.sampleRate * 3;
    const bedBuffer = audioCtx.createBuffer(1, bedLen, audioCtx.sampleRate);
    const bedData = bedBuffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < bedLen; i += 1) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.03 * white) / 1.03;
      bedData[i] = last * 1.15;
    }
    const bedSrc = audioCtx.createBufferSource();
    bedSrc.buffer = bedBuffer;
    bedSrc.loop = true;

    const bedFilter = audioCtx.createBiquadFilter();
    bedFilter.type = "bandpass";
    bedFilter.frequency.value = 950;
    bedFilter.Q.value = 0.7;

    bedGain = audioCtx.createGain();
    bedGain.gain.value = 0.012;

    bedSrc.connect(bedFilter);
    bedFilter.connect(bedGain);
    bedGain.connect(warmFilter);
    bedSrc.start();

    // Pre-generated short white-noise buffer for crisp window-tap ("lách tách") droplets
    const tapLen = Math.max(1, Math.floor(audioCtx.sampleRate * 0.1));
    dropBuffer = audioCtx.createBuffer(1, tapLen, audioCtx.sampleRate);
    const tapData = dropBuffer.getChannelData(0);
    for (let i = 0; i < tapLen; i += 1) {
      tapData[i] = Math.random() * 2 - 1;
    }
  }

  function spawnDroplet() {
    if (!audioCtx || !warmFilter || !active || volume <= 0.001) return;
    if (typeof document !== "undefined" && document.hidden) return;
    const now = audioCtx.currentTime;

    let dest = warmFilter;
    if (typeof audioCtx.createStereoPanner === "function") {
      const panner = audioCtx.createStereoPanner();
      panner.pan.value = Math.random() * 1.56 - 0.78;
      panner.connect(warmFilter);
      dest = panner;
    }

    if (Math.random() < 0.65) {
      // Soft water-drop plink ("tí / tách") with Minnaert-style upward glide
      const osc = audioCtx.createOscillator();
      const g = audioCtx.createGain();
      const baseFreq = 900 + Math.random() * 1600;
      const glideDur = 0.022 + Math.random() * 0.02;
      const decayDur = 0.028 + Math.random() * 0.037;
      const peak = 0.035 + Math.random() * 0.075;

      osc.type = "sine";
      osc.frequency.setValueAtTime(baseFreq, now);
      osc.frequency.exponentialRampToValueAtTime(baseFreq * (1.18 + Math.random() * 0.12), now + glideDur);

      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(peak, now + 0.002);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.002 + decayDur);

      osc.connect(g);
      g.connect(dest);
      osc.start(now);
      osc.stop(now + 0.085);
    } else if (dropBuffer) {
      // Crisp window-tap ("lách tách") filtered noise burst
      const src = audioCtx.createBufferSource();
      src.buffer = dropBuffer;
      const bp = audioCtx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.value = 2000 + Math.random() * 2400;
      bp.Q.value = 6 + Math.random() * 4;

      const g = audioCtx.createGain();
      const decayDur = 0.018 + Math.random() * 0.02;
      const peak = 0.04 + Math.random() * 0.08;
      const sliceDur = 0.012 + Math.random() * 0.012;

      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(peak, now + 0.002);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.002 + decayDur);

      src.connect(bp);
      bp.connect(g);
      g.connect(dest);
      src.start(now, Math.random() * 0.05, sliceDur + 0.04);
      src.stop(now + 0.085);
    }
  }

  function scheduleDrop() {
    clearDropTimer();
    if (!active || volume <= 0.001) return;
    const isRain = currentWeather === "rain" && currentDistrict !== "The Ether";
    const delay = isRain
      ? (85 + Math.random() * 165)
      : (200 + Math.random() * 280);
    dropTimer = setTimeout(() => {
      spawnDroplet();
      // Occasional gentle double-drop pair for authentic rain-on-window rhythm
      if (isRain && Math.random() < 0.24) {
        setTimeout(() => {
          if (active && volume > 0.001) spawnDroplet();
        }, 35 + Math.random() * 40);
      }
      scheduleDrop();
    }, delay);
  }

  function applyLevels() {
    if (!masterGain || !bedGain || !audioCtx) return;
    if (!active || volume <= 0.001) {
      clearDropTimer();
      masterGain.gain.cancelScheduledValues(audioCtx.currentTime);
      masterGain.gain.setTargetAtTime(0.0001, audioCtx.currentTime, 0.25);
      return;
    }
    const isRain = currentWeather === "rain" && currentDistrict !== "The Ether";
    bedGain.gain.cancelScheduledValues(audioCtx.currentTime);
    bedGain.gain.setTargetAtTime(isRain ? 0.022 : 0.010, audioCtx.currentTime, 0.45);
    masterGain.gain.cancelScheduledValues(audioCtx.currentTime);
    masterGain.gain.setTargetAtTime(volume * 0.9, audioCtx.currentTime, 0.35);
    if (!dropTimer) scheduleDrop();
  }

  return {
    setEnabled(on) {
      active = Boolean(on);
      appState.audioOn = active;
      if (active) {
        ensureGraph();
        if (audioCtx?.state === "suspended") audioCtx.resume().catch(() => {});
        applyLevels();
        scheduleDrop();
      } else {
        clearDropTimer();
        applyLevels();
      }
      syncAudioToolbarIndicator();
    },
    setVolume(v) {
      volume = Math.max(0, Math.min(1, Number(v) || 0));
      applyLevels();
    },
    getVolume() {
      return volume;
    },
    syncWeather(district, weatherMode) {
      currentDistrict = district || currentDistrict;
      currentWeather = weatherMode === "rain" ? "rain" : "dry";
      if (active) applyLevels();
    },
    isOn() {
      return active;
    },
  };
})();

const musicPlayer = (() => {
  const DEFAULT_TRACK = {
    id: "builtin-nocturne-chill",
    kind: "audio",
    title: "Nocturne Chill (Mặc định)",
    src: "./assets/audio/nocturne_chill.mp3",
    builtin: true,
  };
  let tracks = [DEFAULT_TRACK];
  let currentIndex = 0;
  let volume = 0.55;
  let lastNonZeroVolume = 0.55;
  let loopOne = false;
  let playing = false;
  let audioEl = null;
  let fadeTimer = null;

  // YouTube IFrame API state
  let ytPlayer = null;
  let ytReadyPromise = null;
  let ytLoadedTrackId = null;
  let ytLoading = false;
  let ytNowTitle = "";
  let ytPlaylistMeta = "";
  let playToken = 0;
  let onTracksChange = null;

  function isYouTubeTrack(track) {
    return Boolean(track && (track.kind === "yt-video" || track.kind === "yt-playlist"));
  }

  function notifyTracksChange() {
    if (typeof onTracksChange === "function") {
      try {
        onTracksChange(getSavedYouTubeTracks());
      } catch {
        // Persistence errors must not disrupt playback.
      }
    }
  }

  function clearFade() {
    if (fadeTimer) {
      clearInterval(fadeTimer);
      fadeTimer = null;
    }
  }

  function pauseHtmlAudio() {
    clearFade();
    if (audioEl) {
      try { audioEl.pause(); } catch {}
    }
  }

  function pauseYtSafe() {
    if (ytPlayer && typeof ytPlayer.pauseVideo === "function") {
      try { ytPlayer.pauseVideo(); } catch {}
    }
  }

  function stopYtSafe() {
    if (ytPlayer && typeof ytPlayer.stopVideo === "function") {
      try { ytPlayer.stopVideo(); } catch {}
    }
    ytLoadedTrackId = null;
    ytNowTitle = "";
    ytPlaylistMeta = "";
  }

  function applyYtVolume() {
    if (!ytPlayer) return;
    const pct = Math.round(Math.max(0, Math.min(1, volume)) * 100);
    try {
      if (typeof ytPlayer.setVolume === "function") ytPlayer.setVolume(pct);
      if (pct <= 0) {
        if (typeof ytPlayer.mute === "function") ytPlayer.mute();
      } else if (typeof ytPlayer.unMute === "function") {
        ytPlayer.unMute();
      }
    } catch {
      // Player might still be initializing.
    }
  }

  function syncYtMeta(track) {
    if (!ytPlayer || !isYouTubeTrack(track)) return;
    let videoTitle = "";
    try {
      const data = typeof ytPlayer.getVideoData === "function" ? ytPlayer.getVideoData() : null;
      videoTitle = String(data?.title || "").trim();
    } catch {
      videoTitle = "";
    }
    if (videoTitle) {
      ytNowTitle = videoTitle;
    }
    if (track.kind === "yt-video") {
      if (videoTitle && videoTitle !== track.title) {
        track.title = videoTitle;
        notifyTracksChange();
      }
      ytPlaylistMeta = "";
    } else if (track.kind === "yt-playlist") {
      try {
        const list = typeof ytPlayer.getPlaylist === "function" ? ytPlayer.getPlaylist() : null;
        const idx = typeof ytPlayer.getPlaylistIndex === "function" ? ytPlayer.getPlaylistIndex() : -1;
        if (Array.isArray(list) && list.length > 0 && typeof idx === "number" && idx >= 0) {
          ytPlaylistMeta = `YouTube · Bài ${idx + 1}/${list.length}`;
        } else {
          ytPlaylistMeta = "YouTube · Playlist";
        }
      } catch {
        ytPlaylistMeta = "YouTube · Playlist";
      }
    }
  }

  function handleYtStateChange(event) {
    const track = tracks[currentIndex];
    if (!isYouTubeTrack(track)) return;
    const state = event?.data;
    const PS = window.YT?.PlayerState || {
      ENDED: 0,
      PLAYING: 1,
      PAUSED: 2,
      BUFFERING: 3,
      CUED: 5,
    };

    if (state === PS.PLAYING) {
      playing = true;
      ytLoading = false;
      syncYtMeta(track);
      renderAudioPanel();
    } else if (state === PS.BUFFERING) {
      ytLoading = true;
      renderAudioPanel();
    } else if (state === PS.PAUSED) {
      if (!ytLoading) {
        playing = false;
        renderAudioPanel();
      }
    } else if (state === PS.ENDED) {
      if (track.kind === "yt-video") {
        if (loopOne || tracks.length <= 1) {
          try {
            ytPlayer.seekTo(0, true);
            ytPlayer.playVideo();
          } catch {
            playing = false;
            renderAudioPanel();
          }
        } else {
          play((currentIndex + 1) % tracks.length);
        }
      } else if (track.kind === "yt-playlist") {
        if (loopOne || tracks.length <= 1) {
          try {
            ytPlayer.playVideoAt(0);
          } catch {
            playing = false;
            renderAudioPanel();
          }
        } else {
          play((currentIndex + 1) % tracks.length);
        }
      }
    }
  }

  function handleYtError(event) {
    const track = tracks[currentIndex];
    if (!isYouTubeTrack(track)) return;
    ytLoading = false;
    playing = false;
    renderAudioPanel();
    if (typeof toast === "function") {
      toast(formatYouTubeError(event?.data), "err");
    }
  }

  function ensureYtPlayer() {
    if (ytPlayer) return Promise.resolve(ytPlayer);
    if (ytReadyPromise) return ytReadyPromise;

    ytReadyPromise = loadYouTubeIframeApi()
      .then((YT) => new Promise((resolve, reject) => {
        const host = document.getElementById("audioYtPlayerHost");
        if (!host) {
          reject(new Error("Không tìm thấy vùng chứa trình phát YouTube."));
          return;
        }
        const playerVars = {
          autoplay: 0,
          controls: 1,
          rel: 0,
          modestbranding: 1,
          playsinline: 1,
        };
        if (typeof window !== "undefined" && /^https?:\/\//i.test(window.location.origin || "")) {
          playerVars.origin = window.location.origin;
        }
        try {
          const instance = new YT.Player("audioYtPlayerHost", {
            width: "100%",
            height: "100%",
            playerVars,
            events: {
              onReady: () => {
                ytPlayer = instance;
                applyYtVolume();
                resolve(ytPlayer);
              },
              onStateChange: handleYtStateChange,
              onError: handleYtError,
            },
          });
        } catch (err) {
          reject(err);
        }
      }))
      .catch((err) => {
        ytReadyPromise = null;
        throw err;
      });

    return ytReadyPromise;
  }

  function ensureAudioEl() {
    if (audioEl) return audioEl;
    if (typeof Audio === "undefined") return null;
    audioEl = new Audio();
    audioEl.preload = "none";
    audioEl.volume = volume;
    audioEl.addEventListener("ended", () => {
      if (isYouTubeTrack(tracks[currentIndex])) return;
      if (loopOne || tracks.length <= 1) {
        audioEl.currentTime = 0;
        audioEl.play().catch(() => {
          playing = false;
          renderAudioPanel();
        });
      } else {
        play((currentIndex + 1) % tracks.length);
      }
    });
    audioEl.addEventListener("error", () => {
      if (isYouTubeTrack(tracks[currentIndex])) return;
      playing = false;
      clearFade();
      renderAudioPanel();
      if (typeof toast === "function") {
        toast("Không phát được tệp âm thanh này. Hãy kiểm tra định dạng (.mp3, .ogg, .wav).", "err");
      }
    });
    return audioEl;
  }

  function fadeInTo(targetVol) {
    clearFade();
    const el = audioEl;
    if (!el) return;
    if (targetVol <= 0.001) {
      el.volume = 0;
      return;
    }
    let step = 0;
    const totalSteps = 10;
    el.volume = 0;
    fadeTimer = setInterval(() => {
      step += 1;
      if (!audioEl || !playing || isYouTubeTrack(tracks[currentIndex])) {
        clearFade();
        return;
      }
      el.volume = Math.min(targetVol, (targetVol * step) / totalSteps);
      if (step >= totalSteps) {
        el.volume = targetVol;
        clearFade();
      }
    }, 30);
  }

  function play(index) {
    if (!tracks.length) return;
    const nextIdx = index !== undefined
      ? ((index % tracks.length) + tracks.length) % tracks.length
      : currentIndex;
    const trackChanged = nextIdx !== currentIndex;
    currentIndex = nextIdx;
    const track = tracks[currentIndex];
    if (!track) return;

    const myToken = ++playToken;

    if (isYouTubeTrack(track)) {
      pauseHtmlAudio();
      playing = true;
      ytLoading = true;
      if (trackChanged || ytLoadedTrackId !== track.id) {
        ytNowTitle = "";
        ytPlaylistMeta = "";
      }
      renderAudioPanel();
      ensureYtPlayer()
        .then((player) => {
          if (myToken !== playToken) return;
          applyYtVolume();
          if (!trackChanged && ytLoadedTrackId === track.id) {
            player.playVideo();
          } else if (track.kind === "yt-video") {
            ytLoadedTrackId = track.id;
            player.loadVideoById(track.videoId);
          } else {
            ytLoadedTrackId = track.id;
            player.loadPlaylist({
              list: track.playlistId,
              listType: "playlist",
              index: track.startIndex || 0,
            });
          }
        })
        .catch(() => {
          if (myToken !== playToken) return;
          playing = false;
          ytLoading = false;
          renderAudioPanel();
          if (typeof toast === "function") {
            toast("Không thể tải trình phát YouTube. Hãy kiểm tra kết nối mạng.", "err");
          }
        });
      return;
    }

    pauseYtSafe();
    ytLoading = false;
    ytNowTitle = "";
    ytPlaylistMeta = "";

    const el = ensureAudioEl();
    if (!el) return;
    if (trackChanged || !el.getAttribute("src") || el.getAttribute("src") !== track.src) {
      el.src = track.src;
    }
    playing = true;
    renderAudioPanel();
    const p = el.play();
    fadeInTo(volume);
    if (p && typeof p.catch === "function") {
      p.catch(() => {
        if (myToken !== playToken) return;
        playing = false;
        clearFade();
        renderAudioPanel();
      });
    }
  }

  function pause() {
    playToken += 1;
    playing = false;
    ytLoading = false;
    pauseHtmlAudio();
    pauseYtSafe();
    renderAudioPanel();
  }

  function stop() {
    playToken += 1;
    playing = false;
    ytLoading = false;
    pauseHtmlAudio();
    if (audioEl) {
      try { audioEl.currentTime = 0; } catch {}
    }
    stopYtSafe();
    renderAudioPanel();
  }

  function togglePlay() {
    if (playing) pause();
    else play(currentIndex);
  }

  function next() {
    if (!tracks.length) return;
    const track = tracks[currentIndex];
    if (track?.kind === "yt-playlist" && ytPlayer && ytLoadedTrackId === track.id) {
      try {
        const pl = typeof ytPlayer.getPlaylist === "function" ? ytPlayer.getPlaylist() : null;
        const plIdx = typeof ytPlayer.getPlaylistIndex === "function" ? ytPlayer.getPlaylistIndex() : -1;
        if (Array.isArray(pl) && pl.length > 1 && typeof plIdx === "number" && plIdx >= 0 && plIdx < pl.length - 1) {
          ytLoading = true;
          playing = true;
          ytPlayer.nextVideo();
          renderAudioPanel();
          return;
        }
      } catch {
        // Fall through to cycling app track list.
      }
    }
    play((currentIndex + 1) % tracks.length);
  }

  function prev() {
    if (!tracks.length) return;
    const track = tracks[currentIndex];
    if (track?.kind === "yt-playlist" && ytPlayer && ytLoadedTrackId === track.id) {
      try {
        const pl = typeof ytPlayer.getPlaylist === "function" ? ytPlayer.getPlaylist() : null;
        const plIdx = typeof ytPlayer.getPlaylistIndex === "function" ? ytPlayer.getPlaylistIndex() : -1;
        if (Array.isArray(pl) && pl.length > 1 && typeof plIdx === "number" && plIdx > 0) {
          ytLoading = true;
          playing = true;
          ytPlayer.previousVideo();
          renderAudioPanel();
          return;
        }
      } catch {
        // Fall through to cycling app track list.
      }
    }
    play((currentIndex - 1 + tracks.length) % tracks.length);
  }

  function setVolume(v) {
    clearFade();
    volume = Math.max(0, Math.min(1, Number(v) || 0));
    if (volume > 0.01) lastNonZeroVolume = volume;
    if (audioEl) audioEl.volume = volume;
    applyYtVolume();
    renderAudioPanel();
  }

  function toggleMute() {
    if (volume > 0.001) setVolume(0);
    else setVolume(lastNonZeroVolume || 0.55);
  }

  function toggleLoopOne() {
    loopOne = !loopOne;
    renderAudioPanel();
    return loopOne;
  }

  function setLoopOne(val) {
    loopOne = Boolean(val);
    renderAudioPanel();
  }

  function addFiles(fileList) {
    const files = Array.from(fileList || []).filter((f) => f && (f.type?.startsWith("audio/") || /\.(mp3|ogg|wav|m4a|flac|aac|webm)$/i.test(f.name || "")));
    if (!files.length) return 0;
    const firstNewIdx = tracks.length;
    for (const file of files) {
      const cleanTitle = String(file.name || "Bản nhạc").replace(/\.[^.]+$/, "");
      tracks.push({
        id: `local-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        kind: "audio",
        title: cleanTitle,
        src: URL.createObjectURL(file),
        builtin: false,
      });
    }
    renderAudioPanel();
    if (!playing) play(firstNewIdx);
    return files.length;
  }

  function addYouTubeUrl(rawUrl) {
    const parsed = parseYouTubeUrl(rawUrl);
    if (!parsed.ok) return parsed;

    const existingIdx = tracks.findIndex((t) => (
      parsed.kind === "yt-video"
        ? t.kind === "yt-video" && t.videoId === parsed.videoId
        : t.kind === "yt-playlist" && t.playlistId === parsed.playlistId
    ));
    if (existingIdx >= 0) {
      play(existingIdx);
      return { ok: true, duplicate: true, track: tracks[existingIdx] };
    }

    const track = {
      id: `yt-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      kind: parsed.kind,
      title: parsed.defaultTitle,
      videoId: parsed.videoId,
      playlistId: parsed.playlistId,
      startIndex: parsed.startIndex,
      url: parsed.canonicalUrl,
      builtin: false,
    };
    const newIdx = tracks.length;
    tracks.push(track);
    notifyTracksChange();
    renderAudioPanel();
    play(newIdx);
    return { ok: true, duplicate: false, track };
  }

  function getSavedYouTubeTracks() {
    return tracks
      .filter((t) => isYouTubeTrack(t))
      .map((t) => ({
        id: t.id,
        kind: t.kind,
        title: t.title,
        videoId: t.videoId || "",
        playlistId: t.playlistId || "",
        startIndex: Number(t.startIndex) || 0,
        url: t.url || "",
      }));
  }

  function loadSavedYouTubeTracks(savedList) {
    const kept = tracks.filter((t) => !isYouTubeTrack(t));
    const validSaved = Array.isArray(savedList)
      ? savedList
        .filter((item) => item && (item.kind === "yt-video" || item.kind === "yt-playlist"))
        .map((item) => {
          const parsed = parseYouTubeUrl(item.url || (item.playlistId
            ? `https://www.youtube.com/playlist?list=${item.playlistId}`
            : item.videoId
              ? `https://www.youtube.com/watch?v=${item.videoId}`
              : ""));
          if (!parsed.ok) return null;
          return {
            id: typeof item.id === "string" && item.id.startsWith("yt-")
              ? item.id
              : `yt-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            kind: parsed.kind,
            title: String(item.title || "").trim() || parsed.defaultTitle,
            videoId: parsed.videoId,
            playlistId: parsed.playlistId,
            startIndex: Number.isFinite(Number(item.startIndex)) && Number(item.startIndex) >= 0
              ? Math.floor(Number(item.startIndex))
              : parsed.startIndex,
            url: parsed.canonicalUrl,
            builtin: false,
          };
        })
        .filter(Boolean)
      : [];

    const activeTrack = tracks[currentIndex];
    tracks = [...kept, ...validSaved];
    if (!tracks.length) tracks = [DEFAULT_TRACK];

    const preservedIdx = activeTrack ? tracks.findIndex((t) => t.id === activeTrack.id) : -1;
    currentIndex = preservedIdx >= 0 ? preservedIdx : 0;
    if (preservedIdx < 0 && isYouTubeTrack(activeTrack)) {
      stopYtSafe();
      playing = false;
      ytLoading = false;
    }
    renderAudioPanel();
  }

  function resetCustomTracks() {
    stop();
    for (const t of tracks) {
      if (!t.builtin && !isYouTubeTrack(t) && t.src && typeof URL !== "undefined" && typeof URL.revokeObjectURL === "function") {
        try { URL.revokeObjectURL(t.src); } catch {}
      }
    }
    tracks = [DEFAULT_TRACK];
    currentIndex = 0;
    ytLoadedTrackId = null;
    ytNowTitle = "";
    ytPlaylistMeta = "";
    renderAudioPanel();
  }

  function removeTrack(id) {
    const idx = tracks.findIndex((t) => t.id === id);
    if (idx < 0 || tracks[idx].builtin) return false;
    const [removed] = tracks.splice(idx, 1);
    const removedIsYt = isYouTubeTrack(removed);
    if (!removedIsYt && removed?.src && typeof URL !== "undefined" && typeof URL.revokeObjectURL === "function") {
      try { URL.revokeObjectURL(removed.src); } catch {}
    }
    if (idx < currentIndex) {
      currentIndex -= 1;
    } else if (idx === currentIndex) {
      const wasPlaying = playing;
      currentIndex = Math.min(currentIndex, tracks.length - 1);
      if (removedIsYt) {
        stopYtSafe();
        ytLoading = false;
      } else if (audioEl) {
        pauseHtmlAudio();
      }
      if (wasPlaying) {
        play(currentIndex);
      } else if (!isYouTubeTrack(tracks[currentIndex]) && audioEl) {
        audioEl.src = tracks[currentIndex].src;
      }
    }
    if (removedIsYt) notifyTracksChange();
    renderAudioPanel();
    return true;
  }

  return {
    play,
    pause,
    stop,
    togglePlay,
    next,
    prev,
    setVolume,
    getVolume: () => volume,
    toggleMute,
    toggleLoopOne,
    setLoopOne,
    addFiles,
    addYouTubeUrl,
    removeTrack,
    setOnTracksChange: (fn) => {
      onTracksChange = typeof fn === "function" ? fn : null;
    },
    getSavedYouTubeTracks,
    loadSavedYouTubeTracks,
    resetCustomTracks,
    isPlaying: () => playing,
    getState: () => {
      const currentTrack = tracks[currentIndex] || DEFAULT_TRACK;
      return {
        tracks: tracks.slice(),
        currentIndex,
        currentTrack,
        playing,
        volume,
        loopOne,
        ytLoading,
        ytNowTitle,
        ytPlaylistMeta,
        isYouTubeActive: isYouTubeTrack(currentTrack),
      };
    },
  };
})();

let vaultAudioHydrated = false;

const callAudio = createCallAudio();
let savedAudioBeforeCall = null;
let lastCallTranscriptSig = "";
let prevCallStatus = "idle";
let prevCallWaiting = false;
let lastCallNpcId = null;

function getCallVoicePrefs() {
  const raw = vault.data.prefs?.callVoice;
  const mode = raw?.mode === "browser" || raw?.mode === "off" || raw?.mode === "gemini"
    ? raw.mode
    : DEFAULT_CALL_VOICE_PREFS.mode;
  return {
    mode,
    telephoneFx: Boolean(raw?.telephoneFx),
    voices: raw?.voices && typeof raw.voices === "object" ? raw.voices : {},
  };
}

function getTtsModelCandidates() {
  const seen = new Set();
  const out = [];
  for (const m of appState.availableTtsModels || []) {
    if (m?.id && !seen.has(m.id)) {
      seen.add(m.id);
      out.push(m.id);
    }
  }
  for (const id of DEFAULT_TTS_MODEL_CANDIDATES) {
    if (id && !seen.has(id)) {
      seen.add(id);
      out.push(id);
    }
  }
  if (!out.length) out.push(DEFAULT_TTS_MODEL);
  return out;
}

const callTts = createCallTts({
  synthesizeGeminiTtsFn: synthesizeGeminiTts,
  getApiKey: () => vault.data.apiKey,
  getTtsModels: getTtsModelCandidates,
  getPrefs: getCallVoicePrefs,
  onFallbackNotice: (err) => {
    toast(err?.shortNotice || "Giọng AI tạm không khả dụng — đã tự chuyển sang giọng trình duyệt.", "info");
  },
  onSpeakingChange: (flag) => {
    callEngine.setSpeaking(flag);
  },
});

function formatCallDuration(sec) {
  const s = Math.max(0, Math.floor(Number(sec) || 0));
  const mm = String(Math.floor(s / 60)).padStart(2, "0");
  const ss = String(s % 60).padStart(2, "0");
  return `${mm}:${ss}`;
}

function renderCallOverlay(st) {
  const overlay = $("#callOverlay");
  if (!overlay) return;
  if (!st || st.status === "idle") {
    overlay.classList.add("hidden");
    overlay.setAttribute("aria-hidden", "true");
    lastCallTranscriptSig = "";
    prevCallStatus = "idle";
    prevCallWaiting = false;
    return;
  }

  if (st.npcId) lastCallNpcId = st.npcId;

  overlay.classList.remove("hidden");
  overlay.setAttribute("aria-hidden", "false");
  overlay.dataset.analog = st.analog ? "true" : "false";

  const avatarEl = $("#callAvatar");
  if (avatarEl) {
    if (st.npcAvatar) avatarEl.src = st.npcAvatar;
    avatarEl.alt = st.npcName || "";
    avatarEl.style.borderColor = st.npcColor || "var(--accent)";
  }
  const nameEl = $("#callName");
  if (nameEl) nameEl.textContent = st.npcName || "—";

  const statusEl = $("#callStatusLine");
  const timerEl = $("#callTimer");
  const waveEl = $("#callWave");
  const formEl = $("#callForm");
  const inputEl = $("#callInput");
  const sendBtn = $("#btnCallSend");
  const hangupBtn = $("#btnCallHangup");
  const retryBtn = $("#btnCallRetry");
  const dismissBtn = $("#btnCallDismiss");
  const closeBtn = $("#btnCallClose");
  const muteBtn = $("#btnCallMute");

  if (statusEl) {
    statusEl.classList.toggle("is-live", st.status === "connected");
    statusEl.classList.toggle("is-ended", st.status === "ended");
    if (st.status === "dialing") {
      statusEl.textContent = st.analog ? "Đang quay số..." : "Đang đổ chuông...";
    } else if (st.status === "connected") {
      statusEl.textContent = st.isWaitingReply ? "Đang lắng nghe..." : "Đang kết nối";
    } else {
      statusEl.textContent = st.endReason || "Cuộc gọi đã kết thúc";
    }
  }
  if (timerEl) timerEl.textContent = formatCallDuration(st.durationSec);
  if (waveEl) {
    waveEl.classList.toggle(
      "is-active",
      st.status === "dialing" || (st.status === "connected" && (st.isWaitingReply || st.isSpeaking)),
    );
    waveEl.classList.toggle("is-speaking", st.status === "connected" && Boolean(st.isSpeaking));
  }

  const sigBanner = $("#callSignalBanner");
  if (sigBanner) {
    if (st.maxHeat >= 4) {
      sigBanner.textContent = `CẢNH BÁO HEAT ${st.maxHeat}/5 · Đường truyền có nguy cơ bị giám sát`;
      sigBanner.classList.remove("hidden");
      sigBanner.classList.add("is-danger");
    } else if (st.analog) {
      sigBanner.textContent = "ANALOG LINE · Không qua mạng EVE";
      sigBanner.classList.remove("hidden", "is-danger");
    } else {
      sigBanner.classList.add("hidden");
      sigBanner.classList.remove("is-danger");
    }
  }

  const vsEl = $("#callVoiceState");
  if (vsEl) {
    if (st.voiceState) {
      vsEl.textContent = st.voiceState;
      vsEl.classList.remove("hidden");
    } else {
      vsEl.classList.add("hidden");
    }
  }

  const trEl = $("#callTranscript");
  if (trEl) {
    const trList = st.transcript || [];
    const lastEntry = trList.length ? trList[trList.length - 1] : null;
    const transcriptSig = [
      st.status,
      st.isWaitingReply ? "1" : "0",
      st.dialSlowHint ? "1" : "0",
      st.activeModel || "",
      st.npcName || "",
      trList.length,
      lastEntry ? `${lastEntry.role}:${lastEntry.text}` : "",
    ].join("|");

    if (transcriptSig !== lastCallTranscriptSig) {
      lastCallTranscriptSig = transcriptSig;
      const stick = isNearBottom(trEl, 96);
      if (st.status === "dialing" && !trList.length) {
        const firstName = String(st.npcName || "người này").split(" ")[0];
        const subHint = st.dialSlowHint
          ? "Đầu dây bên kia vẫn đang đổ chuông · AI đang xử lý..."
          : `Đang chờ ${escapeHtml(firstName)} nhấc máy...`;
        const modelTag = st.activeModel
          ? `<div class="call-model-tag">Model: ${escapeHtml(st.activeModel)}</div>`
          : "";
        trEl.innerHTML = `<div class="call-dial-card">
          <div class="call-dial-title">Đang kết nối đường dây tới ${escapeHtml(st.npcName || "—")}...</div>
          <div class="call-dial-sub">${subHint}</div>
          ${modelTag}
        </div>`;
      } else {
        let html = trList
          .map((line) => {
            if (line.role === "sys") {
              return `<div class="call-line is-sys">${escapeHtml(line.text)}</div>`;
            }
            if (line.role === "user") {
              return `<div class="call-line is-user">${escapeHtml(line.text)}</div>`;
            }
            return `<div class="call-line is-npc${line.isNudge ? " is-nudge" : ""}">${escapeHtml(line.text)}</div>`;
          })
          .join("");
        if (st.status === "connected" && st.isWaitingReply) {
          html += `<div class="call-line is-npc is-thinking">${renderTypingIndicatorHtml("Đang trả lời")}</div>`;
        }
        trEl.innerHTML = html;
      }
      if (stick || st.status === "dialing") {
        trEl.scrollTop = trEl.scrollHeight;
      }
    }
  }

  const isConnected = st.status === "connected";
  const isEnded = st.status === "ended";
  const canRetry = isEnded && (st.finalStatus === "error" || st.finalStatus === "missed") && Boolean(lastCallNpcId);
  if (formEl) formEl.classList.toggle("hidden", !isConnected);
  if (inputEl) inputEl.disabled = !isConnected || st.isWaitingReply;
  if (sendBtn) sendBtn.disabled = !isConnected || st.isWaitingReply;
  if (hangupBtn) hangupBtn.classList.toggle("hidden", isEnded);
  if (retryBtn) retryBtn.classList.toggle("hidden", !canRetry);
  if (dismissBtn) dismissBtn.classList.toggle("hidden", !isEnded);
  if (closeBtn) closeBtn.classList.toggle("hidden", !isEnded);
  if (muteBtn) {
    const muted = callAudio.isMuted();
    muteBtn.textContent = muted ? "🔇" : "🔊";
    muteBtn.setAttribute("aria-pressed", muted ? "true" : "false");
  }

  if (
    (prevCallStatus !== "connected" || prevCallWaiting) &&
    isConnected &&
    !st.isWaitingReply &&
    window.innerWidth > 768 &&
    inputEl
  ) {
    setTimeout(() => {
      try { inputEl.focus(); } catch {}
    }, 30);
  }
  prevCallStatus = st.status;
  prevCallWaiting = Boolean(st.isWaitingReply);
}

const callEngine = createCallEngine({
  callAudio,
  callTts,
  onStateChange: renderCallOverlay,
  onBeforeStart: () => {
    savedAudioBeforeCall = {
      wasMusicPlaying: musicPlayer.isPlaying(),
      wasAmbientOn: ambientAudio.isOn(),
    };
    if (savedAudioBeforeCall.wasMusicPlaying) {
      musicPlayer.pause();
    }
    if (savedAudioBeforeCall.wasAmbientOn) {
      ambientAudio.setEnabled(false);
    }
    const audioPop = $("#audioPopover");
    if (audioPop) {
      audioPop.classList.add("hidden");
      audioPop.setAttribute("aria-hidden", "true");
    }
    $("#btnToggleAudio")?.setAttribute("aria-expanded", "false");
    $("#advisorPanel")?.classList.add("closed");
  },
  onAfterEnd: ({ restoreAudio } = {}) => {
    const prev = savedAudioBeforeCall;
    savedAudioBeforeCall = null;
    if (restoreAudio && prev) {
      if (prev.wasMusicPlaying && !musicPlayer.isPlaying()) musicPlayer.play();
      if (prev.wasAmbientOn) ambientAudio.setEnabled(true);
    }
  },
  callGemini: async ({ slot, npcId, pack, callHistory, userUtterance, isOpening, signal, onModelSelected }) => {
    const requestBody = compileCallRequest(pack, slot, npcId, callHistory, userUtterance, { isOpening });
    let activeModel = pickCallModel();
    let skipMig = isLiveAvailableModel(activeModel);
    let useJsonMime = true;
    for (let attempt = 0; attempt < 3; attempt += 1) {
      onModelSelected?.(activeModel);
      let acc = "";
      try {
        await streamGemini({
          apiKey: vault.data.apiKey,
          model: activeModel,
          requestBody,
          signal,
          temperature: isOpening ? 0.8 : 0.82,
          maxOutputTokens: 2560,
          skipMigration: skipMig,
          responseMimeType: useJsonMime ? "application/json" : "",
          onChunk: (chunk) => {
            acc += chunk;
          },
        });
        return acc;
      } catch (err) {
        if (err?.status === 400 && useJsonMime) {
          useJsonMime = false;
          continue;
        }
        if (err?.status === 404 && attempt < 2) {
          const fallbackModel = await resolveFallbackModelOn404(activeModel);
          if (fallbackModel) {
            activeModel = fallbackModel;
            skipMig = true;
            toast(`Model gọi điện không khả dụng — tự chuyển sang ${fallbackModel}.`, "info");
            continue;
          }
        }
        throw err;
      }
    }
    return "";
  },
  onCallFinished: async ({ slotId, record }) => {
    const slot = (vault.data.slots || []).find((s) => s.id === slotId);
    if (!slot || !record) return;
    appendCallRecord(slot.ledger, record, 15);
    if (record.status === "connected") {
      const mins = Math.max(2, Math.min(10, Math.ceil((record.duration_sec || 60) / 30)));
      advanceGameMinutes(slot.ledger.world_state, mins);
    }
    await vault.persist();
    if (appState.activeSlotId === slotId && appState.currentScreen === "play") {
      renderTopBar();
      renderHud();
    }
  },
});

async function initiateCommLinkCall(npcId) {
  const slot = getActiveSlot();
  if (!slot) return;
  if (!vault.data.apiKey) {
    toast("Bạn chưa nhập Gemini API Key (BYOK). Mở nút ⚙ Cài đặt để thêm khóa cá nhân.", "err");
    $("#settingsModal")?.classList.remove("hidden");
    return;
  }
  if (appState.isStreaming) {
    toast("Hãy chờ lượt kể chuyện hiện tại hoàn tất trước khi gọi.", "info");
    return;
  }
  if (callEngine.isActive()) {
    toast("Bạn đang trong một cuộc gọi khác.", "info");
    return;
  }
  const ws = slot.ledger.world_state || {};
  if (ws.district === "Zero District") {
    toast("Ngoài vùng phủ sóng EVE — không thể gọi điện từ Zero District.", "err");
    return;
  }
  if ((ws.active_characters_in_scene || []).includes(npcId)) {
    toast("Người này đang ở ngay cạnh bạn trong cảnh hiện tại.", "info");
    return;
  }
  const npc = CORE_CAST.find((c) => c.id === npcId);
  if (!npc) return;

  callAudio.unlock();
  callTts.unlock();

  try {
    const pack = await ensureActPack(ws.act_mode || "ACT_1");
    const heatVals = Object.values(slot.ledger.investigation_state?.heat_levels || {}).map((v) => Number(v) || 0);
    const maxHeat = heatVals.length ? Math.max(...heatVals) : 0;
    const analog = slot.ledger.mc_profile?.neural_link_status === "Unlinked";
    const avatar = CHAR_IMAGES[npc.id]?.portrait || "";

    if (window.innerWidth <= 960) {
      setHudOpen(false);
    }
    await callEngine.startCall({
      slot,
      npc,
      pack,
      analog,
      maxHeat,
      startedAtText: ws.time_24h || "08:30",
      avatar,
    });
  } catch (err) {
    toast(err?.message || "Không thể khởi tạo cuộc gọi Comm-Link.", "err");
  }
}

function syncAudioToolbarIndicator() {
  const btn = $("#btnToggleAudio");
  if (!btn) return;
  const anyOn = Boolean(musicPlayer.isPlaying() || ambientAudio.isOn());
  btn.classList.toggle("active", anyOn);
  btn.setAttribute("aria-pressed", anyOn ? "true" : "false");
}

function renderAudioPanel() {
  syncAudioToolbarIndicator();
  const st = musicPlayer.getState();
  const nameEl = $("#audioTrackName");
  const stateEl = $("#audioPlayState");
  const dotEl = $("#audioEqDot");
  const playBtn = $("#btnAudioPlay");
  const loopBtn = $("#btnAudioLoop");
  const countEl = $("#audioTrackCount");
  const musicRange = $("#musicVolumeRange");
  const musicVal = $("#musicVolumeVal");
  const muteBtn = $("#btnMuteMusic");
  const rainBtn = $("#btnToggleRainBed");
  const rainRange = $("#rainVolumeRange");
  const rainVal = $("#rainVolumeVal");
  const listEl = $("#audioPlaylist");

  const ytStage = $("#audioYtStage");

  if (ytStage) ytStage.classList.toggle("is-inactive", !st.isYouTubeActive);
  if (nameEl) {
    nameEl.textContent = (st.isYouTubeActive && st.ytNowTitle)
      ? st.ytNowTitle
      : (st.currentTrack?.title || "Chưa chọn bài");
  }
  if (stateEl) {
    if (st.ytLoading) stateEl.textContent = "Đang tải YouTube...";
    else if (st.playing && st.ytPlaylistMeta) stateEl.textContent = st.ytPlaylistMeta;
    else if (st.playing && st.isYouTubeActive) stateEl.textContent = "Đang phát · YouTube";
    else if (st.playing) stateEl.textContent = "Đang phát";
    else stateEl.textContent = "Đang tạm dừng";
  }
  if (dotEl) dotEl.classList.toggle("is-playing", st.playing);
  if (playBtn) playBtn.textContent = st.playing ? "⏸ Tạm dừng" : "▶ Phát";
  if (loopBtn) {
    loopBtn.classList.toggle("active", st.loopOne);
    loopBtn.setAttribute("aria-pressed", st.loopOne ? "true" : "false");
    loopBtn.textContent = st.loopOne ? "↻ Lặp 1 bài" : "↻ Danh sách";
  }
  if (countEl) countEl.textContent = String(st.tracks.length);

  const mPct = Math.round(st.volume * 100);
  if (musicRange && Number(musicRange.value) !== mPct) musicRange.value = String(mPct);
  if (musicVal) musicVal.textContent = `${mPct}%`;
  if (muteBtn) muteBtn.classList.toggle("active", st.volume > 0.001 && st.playing);

  const rainOn = ambientAudio.isOn();
  const rPct = Math.round(ambientAudio.getVolume() * 100);
  if (rainBtn) {
    rainBtn.classList.toggle("active", rainOn);
    rainBtn.setAttribute("aria-pressed", rainOn ? "true" : "false");
  }
  if (rainRange && Number(rainRange.value) !== rPct) rainRange.value = String(rPct);
  if (rainVal) rainVal.textContent = `${rPct}%`;

  if (listEl) {
    listEl.innerHTML = st.tracks
      .map((t, idx) => {
        const isActive = idx === st.currentIndex;
        const badge = t.kind === "yt-playlist"
          ? `<span class="audio-track-badge">YT LIST</span>`
          : t.kind === "yt-video"
            ? `<span class="audio-track-badge">YT</span>`
            : "";
        return `
          <div class="audio-track-item ${isActive ? "active" : ""}" data-audio-idx="${idx}" role="button" tabindex="0">
            <span>${isActive && st.playing ? "♫" : "•"}</span>
            <span class="audio-track-item-title">${escapeHtml(t.title)}</span>
            ${badge}
            ${t.builtin ? "" : `<button type="button" class="audio-track-del" data-audio-del="${escapeHtml(t.id)}" title="Gỡ khỏi danh sách" aria-label="Gỡ bài hát">✕</button>`}
          </div>`;
      })
      .join("");

    listEl.querySelectorAll("[data-audio-idx]").forEach((row) => {
      const idx = Number(row.dataset.audioIdx);
      row.onclick = () => musicPlayer.play(idx);
      row.onkeydown = (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          musicPlayer.play(idx);
        }
      };
    });
    listEl.querySelectorAll("[data-audio-del]").forEach((btn) => {
      btn.onclick = (e) => {
        e.stopPropagation();
        musicPlayer.removeTrack(btn.dataset.audioDel);
      };
    });
  }
}

function showScreen(name) {
  appState.currentScreen = name;
  if (name === "gate" || name === "slots") {
    setDistrictTheme("Midtown", "rain");
  } else if (name === "onboarding") {
    setDistrictTheme($("#obDistrict")?.value || "Midtown", "dry");
  }
  $$(".screen").forEach((s) => s.classList.remove("active"));
  const target = $(`#view-${name}`);
  if (target) target.classList.add("active");
  if (name !== "play") {
    callEngine.forceTeardown({ restoreAudio: false });
    const pop = $("#audioPopover");
    if (pop) {
      pop.classList.add("hidden");
      pop.setAttribute("aria-hidden", "true");
    }
    $("#btnToggleAudio")?.setAttribute("aria-expanded", "false");
  }
  atmosphereEngine.syncScreen();
  window.scrollTo({ top: 0, behavior: "instant" });
}

function openLightbox(src, caption = "", blurInitial = false) {
  const modal = $("#lightboxModal");
  const img = $("#lightboxImg");
  img.src = src;
  img.alt = caption;
  img.classList.toggle("intimate-blur", blurInitial);
  img.classList.remove("revealed");
  $("#lightboxCaption").textContent = blurInitial
    ? `${caption} (Bấm vào ảnh để bỏ/bật làm mờ kín đáo)`
    : caption;
  img.onclick = blurInitial ? () => img.classList.toggle("revealed") : null;
  modal.classList.remove("hidden");
}

function closeLightbox() {
  $("#lightboxModal").classList.add("hidden");
  $("#lightboxImg").src = "";
}

function openIdCardModal(data, { title = "Thẻ Công Dân Kỹ Thuật Số", sandbox = false } = {}) {
  $("#idCardModalTitle").textContent = title;
  $("#idCardSandboxControls").classList.toggle("hidden", !sandbox);
  const mount = $("#idCardModalMount");
  mount.innerHTML = renderCitizenIdCardHtml(data, { compact: false });
  attachCitizenIdInteractions(mount);
  $("#idCardModal").classList.remove("hidden");
}

function closeIdCardModal() {
  $("#idCardModal").classList.add("hidden");
}

function renderSandboxIdModal() {
  const s = appState.sandboxIdState;
  const mockLedger = {
    mc_profile: {
      mc_id: "MC-PREVIEW",
      name: s.name,
      age: s.age,
      gender_identity: s.gender_identity,
      pronouns_public: "tôi - cậu",
      pronouns_intimate_pref: "auto",
      residence_district: s.residenceDistrict,
      occupation: s.occupation,
      neural_link_status: s.linkStatus,
      unresolved_link: {
        category: "Temporal",
        manifestation: "Đầu cuối cũ quanh xưởng thi thoảng khựng lại đúng mốc 00:00:00 trong 1 giây.",
      },
    },
    world_state: {
      district: s.currentDistrict,
      location_id: DISTRICT_CARD_META[s.currentDistrict]?.defaultResidence?.split(" · ")[0] || "MID-06",
      credits: 950,
      neural_load: s.linkStatus === "Unlinked" ? "N/A (Unlinked)" : s.currentDistrict === "Zero District" ? 0 : 2,
    },
    investigation_state: {
      heat_levels: { ardent: s.heat, bdc: s.heat, underworld: 0, fco: 0 },
    },
  };
  const data = buildCardDataFromLedger(mockLedger, s.avatarUrl);
  $("#sbHeatVal").textContent = `${s.heat}/5`;
  $("#sbHeatSlider").value = String(s.heat);
  $("#sbLinkRow").querySelectorAll("[data-sb-link]").forEach((b) => {
    b.classList.toggle("active", b.dataset.sbLink === s.linkStatus);
  });
  $("#sbZoneRow").querySelectorAll("[data-sb-zone]").forEach((b) => {
    b.classList.toggle("active", b.dataset.sbZone === s.currentDistrict);
  });
  openIdCardModal(data, { title: "Thử nghiệm Thẻ Công Dân (Live Code)", sandbox: true });
}

const BACKGROUND_TEMPLATE = [
  "- Xuất thân & gia đình: ",
  "- Lịch sinh hoạt hằng ngày: ",
  "- Mối quan hệ đời thường ngoài 5 nhân vật chính: ",
].join("\n");

const BIOMARK_SUGGESTIONS = [
  "Vết sẹo mảnh sau gáy",
  "Mắt dị sắc (trái hổ phách, phải xám)",
  "Hình xăm đường mạch dọc xương đòn",
  "Khớp ngón tay trái bọc hợp kim",
  "Nốt ruồi nhỏ dưới đuôi mắt phải",
  "Vết bỏng cũ ở cổ tay trái",
];

function joinLabeledFields(pairs, maxLen) {
  const lines = [];
  for (const [label, sel] of pairs) {
    const val = ($(sel)?.value || "").trim();
    if (val) lines.push(`- ${label}: ${val}`);
  }
  return lines.join("\n").slice(0, maxLen);
}

function composeAppearanceNotes() {
  return joinLabeledFields(
    [
      ["Vóc dáng & chiều cao", "#obAppBuild"],
      ["Gương mặt, tóc & ánh mắt", "#obAppFace"],
      ["Trang phục & mùi hương", "#obAppStyle"],
      ["Ngôn ngữ cơ thể & thói quen", "#obAppManner"],
      ["Chi tiết thêm", "#obAppExtra"],
    ],
    2600,
  );
}

function composePersonalityNotes() {
  return joinLabeledFields(
    [
      ["Tính cách cốt lõi", "#obPersCore"],
      ["Thói quen đời thường", "#obPersHabits"],
      ["Ranh giới cá nhân", "#obPersLimits"],
    ],
    1800,
  );
}

function syncCollapseBadges() {
  const checks = {
    appExtra: Boolean(($("#obAppExtra")?.value || "").trim()),
    pers: Boolean(composePersonalityNotes()),
    bg: Boolean(($("#obBackground")?.value || "").trim()),
    tech: Boolean(
      ($("#obTechName")?.value || "").trim() ||
        ($("#obTechDesc")?.value || "").trim() ||
        ($("#obTechLimit")?.value || "").trim(),
    ),
  };
  Object.entries(checks).forEach(([key, filled]) => {
    const badge = document.querySelector(`[data-badge-for="${key}"]`);
    if (!badge) return;
    badge.textContent = filled ? "✓ Đã điền" : "Tùy chọn";
    badge.classList.toggle("is-filled", filled);
  });
}

function syncFlipButtonLabel() {
  const btn = $("#btnObFlipCard");
  if (!btn) return;
  const isFlipped = Boolean($("#obIdCardMount .noc-id-card")?.classList.contains("is-flipped"));
  btn.textContent = isFlipped ? "↻ Lật mặt trước" : "↻ Lật mặt sau";
}

function syncLinkTierCards(value) {
  const input = $("#obLink");
  if (input && value) input.value = value;
  const activeVal = input?.value || "Standard";
  $("#obLinkCardsGrid")?.querySelectorAll("[data-link-val]").forEach((card) => {
    const active = card.dataset.linkVal === activeVal;
    card.classList.toggle("active", active);
    card.setAttribute("aria-checked", active ? "true" : "false");
  });
}

function insertTemplateText(inputSel, maxLen, template) {
  const el = $(inputSel);
  if (!el) return;
  const cur = el.value.trim();
  if (!cur) {
    el.value = template;
  } else if (!cur.includes(template.split("\n")[0].trim())) {
    el.value = `${el.value.replace(/\s+$/, "")}\n${template}`.slice(0, maxLen);
  }
  el.focus();
  syncCollapseBadges();
}

function syncBioMarkStatus(linkStatus, marks) {
  const box = $("#obBioMarkStatus");
  if (!box) return;
  const hasMark = Boolean(String(marks || "").trim());
  box.className = "biomark-status";
  if (linkStatus === "Unlinked") {
    box.classList.add("is-exempt");
    box.textContent = "Unlinked (Hiến chương 2118): Miễn quét sinh trắc — mặt sau Thẻ ID hiện [EXEMPT · CHARTER 2118].";
  } else if (linkStatus === "Modified") {
    box.classList.add("is-masked");
    box.textContent = "Neural Link Modified: Phần mềm bẻ khóa che sinh trắc — mặt sau Thẻ ID hiện [MASKED // ERR-404].";
  } else if (linkStatus === "Outdated") {
    box.classList.add("is-legacy");
    box.textContent = "Neural Link Outdated: Thiết bị đời cũ không quét đồng bộ — mặt sau Thẻ ID hiện [LEGACY · UNSCANNED].";
  } else if (hasMark) {
    box.classList.add("is-recorded");
    box.textContent = "✓ Neural Link Standard (tầm trung–cao): Đặc điểm này ĐANG ĐƯỢC GHI lên mặt sau Thẻ ID Công Dân.";
  } else {
    box.classList.add("is-none");
    box.textContent = "Neural Link Standard (tầm trung–cao): Nếu bạn điền đặc điểm nhận dạng, NSAT sẽ tự ghi lên mặt sau Thẻ ID.";
  }
}

function renderOnboardingIdPreview() {
  const mount = $("#obIdCardMount");
  if (!mount) return;
  const wasFlipped = Boolean(mount.querySelector(".noc-id-card.is-flipped"));
  const resDistrict = $("#obDistrict")?.value || "Midtown";
  const currentDistrict = appState.obSimDistrict === "home" ? resDistrict : appState.obSimDistrict;
  const linkStatus = $("#obLink")?.value || "Standard";
  const identifyingMarks = ($("#obIdentifyingMarks")?.value || "").trim();
  const mockLedger = {
    mc_profile: {
      mc_id: `MC-${($("#obName")?.value || "CITIZEN").trim().toUpperCase().slice(0, 8)}`,
      name: ($("#obName")?.value || "").trim() || "CÔNG DÂN MỚI",
      age: Number($("#obAge")?.value) || 25,
      gender_identity: $("#obGender")?.value || "Female",
      gender_custom_label: $("#obCustomGender")?.value || "",
      pronouns_public: $("#obPronounPublic")?.value || "tôi - cô",
      pronouns_intimate_pref: $("#obPronounIntimate")?.value || "auto",
      residence_district: resDistrict,
      occupation: ($("#obOccupation")?.value || "").trim() || "Cư dân tự do Nocturne",
      neural_link_status: linkStatus,
      identifying_marks: identifyingMarks,
      unresolved_link: {
        category: appState.obLinkCategory || "System",
        manifestation: ($("#obManifest")?.value || "").trim() || "Đôi khi thiết bị cũ cạnh bạn khựng lại đúng mốc 00:00:00.",
      },
    },
    world_state: {
      district: currentDistrict,
      location_id: DISTRICT_CARD_META[currentDistrict]?.defaultResidence?.split(" · ")[0] || "MID-06",
      credits: resDistrict === "Aurelia" ? 2800 : resDistrict === "Underline" ? 550 : 1200,
      neural_load: linkStatus === "Unlinked" ? "N/A (Unlinked)" : 1,
    },
    investigation_state: {
      heat_levels: { ardent: appState.obSimHeat, bdc: appState.obSimHeat, underworld: 0, fco: 0 },
    },
  };
  const data = buildCardDataFromLedger(mockLedger, appState.obAvatarDataUrl);
  mount.innerHTML = renderCitizenIdCardHtml(data, { compact: false });
  if (wasFlipped) {
    mount.querySelector(".noc-id-card")?.classList.add("is-flipped");
  }
  attachCitizenIdInteractions(mount);
  syncBioMarkStatus(linkStatus, identifyingMarks);
  syncFlipButtonLabel();
  $("#btnObAvatarClear")?.classList.toggle("hidden", !appState.obAvatarDataUrl);
  $("#obSimHeatVal").textContent = `${appState.obSimHeat}/5`;
}

function renderTypingIndicatorHtml(label = "Đang suy nghĩ") {
  return `<div class="typing-indicator" role="status" aria-label="${escapeHtml(label)}"><span></span><span></span><span></span></div>`;
}

function formatInlineMarkdown(escapedLine, { actionItalic = false, allowCodePill = true } = {}) {
  const codeTokens = [];
  let s = String(escapedLine || "").replace(/`([^`\n]+)`/g, (_, code) => {
    const idx = codeTokens.length;
    codeTokens.push(allowCodePill ? `<code>${code}</code>` : code);
    return `\u0000CODE_${idx}\u0000`;
  });
  const emOpen = actionItalic ? '<em class="action-line">' : "<em>";
  // Parse ***bold+italic*** first, then **bold** before single *italic*
  s = s.replace(/\*\*\*([^*\n]+?)\*\*\*/g, `<strong>${emOpen}$1</em></strong>`);
  s = s.replace(/\*\*((?:(?!\*\*).)+?)\*\*/g, "<strong>$1</strong>");
  s = s.replace(/(?<!\*)\*(?!\s)([^*\n]*?[^\s*])\*(?!\*)|(?<!\*)\*([^\s*\n])\*(?!\*)/g, (_, a, b) => `${emOpen}${a ?? b}</em>`);
  s = s.replace(/\u0000CODE_(\d+)\u0000/g, (_, idx) => codeTokens[Number(idx)] || "");
  return s;
}

function isPureActionLine(line) {
  if (!/^\*(?!\*)(?!\s)/.test(line) || !/(?<!\*)\*$/.test(line) || line.length < 3) {
    return false;
  }
  const core = line.slice(1, -1);
  const stripped = core
    .replace(/`[^`\n]+`/g, "")
    .replace(/\*\*(?:(?!\*\*).)+?\*\*/g, "");
  return !stripped.includes("*");
}

function formatMarkdownBlocks(text, { narrative = false } = {}) {
  const lines = String(text || "").split(/\r?\n/);
  const html = [];
  let listType = null;

  const closeList = () => {
    if (listType) {
      html.push(`</${listType}>`);
      listType = null;
    }
  };

  for (const raw of lines) {
    const line = raw.trim();
    if (!line) {
      closeList();
      continue;
    }
    if (/^[-*_]{3,}$/.test(line)) {
      closeList();
      html.push(narrative ? '<hr class="msg-hr" />' : "<hr />");
      continue;
    }
    const headingMatch = line.match(/^#{1,3}\s+(.+)$/);
    if (headingMatch) {
      closeList();
      const cls = narrative ? "msg-heading" : "adv-heading";
      html.push(`<p class="${cls}">${formatInlineMarkdown(escapeHtml(headingMatch[1].trim()), { actionItalic: narrative, allowCodePill: !narrative })}</p>`);
      continue;
    }
    const ulMatch = line.match(/^[-•*]\s+(.+)$/);
    if (ulMatch) {
      if (listType !== "ul") {
        closeList();
        html.push("<ul>");
        listType = "ul";
      }
      html.push(`<li>${formatInlineMarkdown(escapeHtml(ulMatch[1]), { actionItalic: narrative, allowCodePill: !narrative })}</li>`);
      continue;
    }
    const olMatch = line.match(/^\d+\.\s+(.+)$/);
    if (olMatch) {
      if (listType !== "ol") {
        closeList();
        html.push("<ol>");
        listType = "ol";
      }
      html.push(`<li>${formatInlineMarkdown(escapeHtml(olMatch[1]), { actionItalic: narrative, allowCodePill: !narrative })}</li>`);
      continue;
    }

    closeList();
    if (narrative) {
      if (line.startsWith('"') || line.startsWith("“") || /^[^:]{2,32}:\s*["“]/.test(line)) {
        html.push(`<p class="dialogue-line">${formatInlineMarkdown(escapeHtml(line), { actionItalic: true, allowCodePill: false })}</p>`);
      } else if (isPureActionLine(line)) {
        html.push(`<p class="action-line">${formatInlineMarkdown(escapeHtml(line.slice(1, -1)), { actionItalic: false, allowCodePill: false })}</p>`);
      } else {
        html.push(`<p>${formatInlineMarkdown(escapeHtml(line), { actionItalic: true, allowCodePill: false })}</p>`);
      }
    } else {
      html.push(`<p>${formatInlineMarkdown(escapeHtml(line), { actionItalic: false, allowCodePill: true })}</p>`);
    }
  }
  closeList();
  return html.join("");
}

function formatNarrativeHtml(text) {
  const cleaned = String(text || "").replace(/\s*\(\s*`?#[0-9A-Fa-f]{6}`?\s*\)/g, "");
  return formatMarkdownBlocks(cleaned, { narrative: true });
}

function formatAdvisorHtml(text) {
  return formatMarkdownBlocks(text, { narrative: false });
}

function isNearBottom(el, threshold = 72) {
  if (!el) return true;
  return el.scrollHeight - el.scrollTop - el.clientHeight <= threshold;
}

function createStreamDomUpdater(renderFn, minMs = 60) {
  let rafId = 0;
  let lastRunAt = 0;
  let dirty = false;

  const runNow = () => {
    rafId = 0;
    dirty = false;
    lastRunAt = performance.now();
    renderFn();
  };

  const schedule = () => {
    dirty = true;
    if (rafId) return;
    const elapsed = performance.now() - lastRunAt;
    const tick = () => {
      if (!dirty) {
        rafId = 0;
        return;
      }
      if (performance.now() - lastRunAt >= minMs) {
        runNow();
      } else {
        rafId = requestAnimationFrame(tick);
      }
    };
    if (elapsed >= minMs) {
      rafId = requestAnimationFrame(runNow);
    } else {
      rafId = requestAnimationFrame(tick);
    }
  };

  const flush = () => {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
    if (dirty) runNow();
  };

  return { schedule, flush };
}

function cleanupSlotMemory(slot) {
  if (!slot || !slot.ledger) return false;
  let changed = false;
  ensureMemoryLayers(slot.ledger);
  if (pruneOldLedgerSnapshots(slot, 20) > 0) changed = true;
  if (Array.isArray(slot.advisorMessages) && capAdvisorMessages(slot.advisorMessages, 60) > 0) {
    changed = true;
  }
  return changed;
}

let backgroundSummaryInFlight = false;
async function runBackgroundEpisodicSummary(slot) {
  if (backgroundSummaryInFlight || !slot || !vault.data.apiKey) return;
  if (vault.data.prefs?.autoEpisodicSummary === false) return;
  const ml = ensureMemoryLayers(slot.ledger);
  if (!ml || ml.turn_count < 16 || ml.turn_count - (ml.last_summary_turn || 0) < 16) return;
  const msgs = slot.messages || [];
  const endIdx = Math.max(0, msgs.length - 14);
  const startIdx = Math.max(0, endIdx - 12);
  const slice = msgs.slice(startIdx, endIdx).filter((m) => m?.text);
  if (slice.length < 4) return;

  const slotId = slot.id;
  backgroundSummaryInFlight = true;
  try {
    const transcript = slice
      .map((m) => `${m.role === "user" ? "MC" : "GM"}: ${String(m.text).replace(/\s+/g, " ").slice(0, 360)}`)
      .join("\n");
    const requestBody = {
      systemInstruction: {
        parts: [
          {
            text: "Bạn là thư ký tóm tắt cốt truyện nội bộ cho game nhập vai sci-fi noir. Hãy tóm tắt đoạn hội thoại sau thành 2-3 câu tiếng Việt ngắn gọn, khách quan, giữ lại tên nhân vật, địa điểm, lời hứa, manh mối và thay đổi quan hệ quan trọng. Không thêm bình luận.",
          },
        ],
      },
      contents: [{ role: "user", parts: [{ text: transcript }] }],
    };
    const model = pickAdvisorModel();
    let summaryText = "";
    await streamGemini({
      apiKey: vault.data.apiKey,
      model,
      requestBody,
      temperature: 0.3,
      maxOutputTokens: 1024,
      skipMigration: isLiveAvailableModel(model),
      onChunk: (chunk) => {
        summaryText += chunk;
      },
    });
    if (!vault.isUnlocked) return;
    const stillActiveSlot = (vault.data.slots || []).find((s) => s.id === slotId);
    if (!stillActiveSlot) return;
    const clean = summaryText.replace(/\s+/g, " ").trim().slice(0, 520);
    if (clean) {
      const targetMl = ensureMemoryLayers(stillActiveSlot.ledger);
      targetMl.episodic_summaries.push(`[Lượt ${targetMl.turn_count}] ${clean}`);
      if (targetMl.episodic_summaries.length > 12) {
        targetMl.episodic_summaries.splice(0, targetMl.episodic_summaries.length - 12);
      }
      targetMl.last_summary_turn = targetMl.turn_count;
      await vault.persist();
    }
  } catch {
    // Silent background failure — never interrupts active gameplay
  } finally {
    backgroundSummaryInFlight = false;
  }
}

function syncScrollBottomBtn() {
  const log = $("#chatLog");
  const btn = $("#btnScrollBottom");
  if (!log || !btn) return;
  const scrollable = log.scrollHeight > log.clientHeight + 40;
  const show = scrollable && !isNearBottom(log);
  btn.classList.toggle("hidden", !show);
}

function autoGrowTextarea(el, maxHeight = 180) {
  if (!el) return;
  el.style.height = "auto";
  const nextH = Math.min(el.scrollHeight, maxHeight);
  el.style.height = `${nextH}px`;
  el.style.overflowY = el.scrollHeight > maxHeight ? "auto" : "hidden";
}

function insertWrappedToken(inp, token) {
  if (!inp) return;
  const [open, close = open] = String(token || "").split("...");
  const val = inp.value || "";
  const start = inp.selectionStart ?? val.length;
  const end = inp.selectionEnd ?? val.length;
  const before = val.slice(0, start);
  const selected = val.slice(start, end);
  const after = val.slice(end);
  inp.value = `${before}${open}${selected}${close}${after}`;
  const selStart = start + open.length;
  const selEnd = end + open.length;
  inp.focus();
  if (typeof inp.setSelectionRange === "function") {
    inp.setSelectionRange(selStart, selEnd);
  }
  autoGrowTextarea(inp, 180);
}

function buildTurnDeltaSummary(beforeLedger, afterLedger) {
  const pills = [];
  if (!beforeLedger || !afterLedger) return pills;
  const bWs = beforeLedger.world_state || {};
  const aWs = afterLedger.world_state || {};

  // 1. Thời gian
  if (bWs.week !== aWs.week || bWs.day !== aWs.day || bWs.time_24h !== aWs.time_24h) {
    const label = bWs.week !== aWs.week || bWs.day !== aWs.day
      ? formatGameDate(aWs, { shortWeekday: true, includeTime: true })
      : `${bWs.time_24h} → ${aWs.time_24h}`;
    pills.push({ label, tone: "neutral" });
  }

  // 2. Địa điểm
  if (bWs.district !== aWs.district || bWs.location_id !== aWs.location_id) {
    const label = bWs.district !== aWs.district
      ? `${aWs.district} (${aWs.location_id})`
      : `${bWs.location_id} → ${aWs.location_id}`;
    pills.push({ label, tone: "accent" });
  }

  // 3. Credits
  const crDiff = (Number(aWs.credits) || 0) - (Number(bWs.credits) || 0);
  if (crDiff !== 0) {
    pills.push({
      label: `${crDiff > 0 ? "+" : ""}${crDiff.toLocaleString("en-US")} Cr`,
      tone: crDiff > 0 ? "pos" : "neg",
    });
  }

  // 4. Vật phẩm mới & Ghi chép mới (không lộ 5D, Heat, Load hay Butterfly Ripples)
  const getAdded = (beforeArr = [], afterArr = []) => {
    const set = new Set(beforeArr);
    return afterArr.filter((x) => !set.has(x));
  };
  const newItems = getAdded(bWs.inventory, aWs.inventory);
  if (newItems.length) {
    const first = String(newItems[0]).slice(0, 26);
    const more = newItems.length > 1 ? ` (+${newItems.length - 1})` : "";
    pills.push({ label: `+ ${first}${more}`, tone: "pos" });
  }
  const hasNewNote =
    getAdded(beforeLedger.epistemic_ledger?.verified_evidence, afterLedger.epistemic_ledger?.verified_evidence).length > 0 ||
    getAdded(beforeLedger.epistemic_ledger?.unverified_clues, afterLedger.epistemic_ledger?.unverified_clues).length > 0 ||
    (afterLedger.investigation_state?.active_cases?.length || 0) > (beforeLedger.investigation_state?.active_cases?.length || 0);
  if (hasNewNote) {
    pills.push({ label: "• Sổ tay cập nhật", tone: "neutral" });
  }

  return pills.slice(0, 4);
}

function hasHudNotification(beforeLedger, afterLedger) {
  if (!beforeLedger || !afterLedger) return false;
  const bWs = beforeLedger.world_state || {};
  const aWs = afterLedger.world_state || {};
  if (aWs.world_ticker && aWs.world_ticker !== bWs.world_ticker) return true;
  if ((aWs.inventory?.length || 0) > (bWs.inventory?.length || 0)) return true;
  if ((afterLedger.investigation_state?.active_cases?.length || 0) > (beforeLedger.investigation_state?.active_cases?.length || 0)) return true;
  if ((afterLedger.epistemic_ledger?.verified_evidence?.length || 0) > (beforeLedger.epistemic_ledger?.verified_evidence?.length || 0)) return true;
  if ((afterLedger.epistemic_ledger?.unverified_clues?.length || 0) > (beforeLedger.epistemic_ledger?.unverified_clues?.length || 0)) return true;

  const bMaxHeat = Math.max(0, ...Object.values(beforeLedger.investigation_state?.heat_levels || {}));
  const aMaxHeat = Math.max(0, ...Object.values(afterLedger.investigation_state?.heat_levels || {}));
  if (aMaxHeat > bMaxHeat) return true;

  for (const c of CORE_CAST) {
    const bRel = beforeLedger.relationships_5d?.[c.id];
    const aRel = afterLedger.relationships_5d?.[c.id];
    if (!aRel) continue;
    if (!bRel?.met_in_game && aRel.met_in_game) return true;
    const bUnlocked = Boolean(bRel?.intimate_archive_unlocked || (bRel?.anchors?.EC || 0) >= 2.5);
    const aUnlocked = Boolean(aRel.intimate_archive_unlocked || (aRel.anchors?.EC || 0) >= 2.5);
    if (!bUnlocked && aUnlocked) return true;
  }
  return false;
}

const NPC_IMPRESSION_BANK = {
  "NPC-CORE-ADRIAN-VOSS": [
    {
      tag: "Mối nguy hiểm cần để mắt",
      note: "Cứ thích đi vào chỗ rủi ro — đúng là khiến người khác không thể lơ là.",
    },
    {
      tag: "Đồ cứng đầu đáng lo",
      note: "Cứ tự làm khó mình như thế, chẳng hiểu sao lần nào tôi cũng phải để ý.",
    },
    {
      tag: "Ngoại lệ khó giải thích",
      note: "Miệng thì nhắc cậu tránh xa rắc rối, nhưng thực ra chỉ sợ cậu biến mất khỏi tầm mắt.",
    },
  ],
  "NPC-CORE-KAEL": [
    {
      tag: "Khách lạ khó chiều",
      note: "Lại thêm một kẻ tò mò lạc xuống tầng đáy — chắc trụ được vài hôm là chạy.",
    },
    {
      tag: "Đứa trẻ cứng đầu",
      note: "Trẻ con hết sức, vậy mà bảo đuổi đi lại chẳng đành.",
    },
    {
      tag: "Đồ phiền phức của riêng xưởng",
      note: "Phiền thật đấy, thế mà cứ hễ cậu không ghé là cái xưởng này im ắng đến khó chịu.",
    },
  ],
  "NPC-CORE-LUCIEN-ARDENT": [
    {
      tag: "Sai số đáng ngờ",
      note: "Thú vị hơn đám người hay gật đầu ngoài kia một chút — nhưng chưa chắc đã đủ khôn ngoan.",
    },
    {
      tag: "Đồ phiền phức đáng để tâm",
      note: "Cứng miệng đến nực cười, vậy mà lại là kẻ duy nhất khiến tôi muốn xem nước đi tiếp theo.",
    },
    {
      tag: "Quân cờ không chịu nghe lời",
      note: "Rõ ràng là mối nguy hiểm cho kế hoạch, nhưng tôi lại chẳng có ý định gạt bỏ.",
    },
  ],
  "NPC-CORE-VINCENT-HALE": [
    {
      tag: "Thỏ nhỏ thích đi đêm",
      note: "Lúc nào cũng tỏ ra mình ổn, trong khi mắt thì tố cáo hết cả rồi.",
    },
    {
      tag: "Kẻ giấu mệt vụng về",
      note: "Trách cậu không chịu chăm sóc bản thân, nhưng chính kiểu vụng về đó lại khiến người ta muốn chiều thêm một chút.",
    },
    {
      tag: "Bệnh nhân không thể từ chối",
      note: "Biết rõ lại gần cậu sẽ rắc rối hơn, vậy mà vẫn luôn pha sẵn thêm một tách trà ấm.",
    },
  ],
  "NPC-CORE-SOREN-VALE": [
    {
      tag: "Tín hiệu lạ khó đoán",
      note: "Cách cậu trả lời không giống bất kỳ mẫu dữ liệu nào — hơi khó hiểu, nhưng không khó chịu.",
    },
    {
      tag: "Biến số làm rối nhịp",
      note: "Cậu làm hỏng toàn bộ bảng thống kê của tôi, nhưng tôi lại không muốn xóa dòng nào cả.",
    },
    {
      tag: "Ký ức muốn giữ riêng",
      note: "Nói chuyện với cậu rất tốn dung lượng suy nghĩ, vậy mà chỉ cần im lặng một lát tôi đã muốn gọi tên.",
    },
  ],
};

function getNpcImpression(npcId, rel) {
  const pool = NPC_IMPRESSION_BANK[npcId] || [
    { tag: "Người khó đoán", note: "Chưa rõ nên dè chừng hay cứ mặc kệ để cậu lại gần thêm chút nữa." },
  ];
  const a = rel?.anchors || {};
  const depth = (Number(a.T) || 0) + (Number(a.EC) || 0) + (Number(a.UT) || 0);
  const fallback = depth >= 5.5 ? pool[2] || pool[0] : depth >= 2.5 ? pool[1] || pool[0] : pool[0];

  const raw = String(rel?.npc_hypothesis || "").trim();
  const looksTechnical =
    !raw ||
    /chưa từng chạm mặt|mẫu mở khóa|không phát hiện mối nguy|\bEC\b|\bUT\b|\b5D\b|\bACT_/i.test(raw);
  if (looksTechnical) return fallback;

  if (raw.includes("|")) {
    const [tagPart, ...rest] = raw.split("|");
    const tag = tagPart.trim();
    const note = rest.join("|").trim();
    if (tag && note) return { tag, note };
  }
  return { tag: fallback.tag, note: raw };
}

function computeHeatPercent(invOrHeatLevels) {
  if (invOrHeatLevels && typeof invOrHeatLevels === "object" && (invOrHeatLevels.heat_levels || invOrHeatLevels.heat_points)) {
    return computeHeatSummary(invOrHeatLevels).percent;
  }
  return computeHeatSummary({ heat_levels: invOrHeatLevels || {} }).percent;
}

function getCityTimeVibe(time24h) {
  const hour = Number(String(time24h || "19:30").split(":")[0]);
  if (!Number.isFinite(hour)) return "Nhịp phố ổn định";
  if (hour >= 0 && hour < 5) return "Khuya sâu · Vắng người";
  if (hour >= 5 && hour < 11) return "Sáng sớm · Đô thị mở ca";
  if (hour >= 11 && hour < 18) return "Ban ngày · Nhộn nhịp";
  if (hour >= 18 && hour < 22) return "Chập tối · Lên đèn";
  return "Đêm muộn · Cửa hàng thưa dần";
}

function getNeuralLoadFeeling(load) {
  const n = Number(load);
  if (!Number.isFinite(n) || n <= 1) return "Êm · Ổn định";
  if (n === 2) return "Nhẹ · Bình thường";
  if (n === 3) return "Hơi căng thái dương";
  if (n === 4) return "Nhiễu rõ · Nên nghỉ";
  return "Quá tải tín hiệu";
}

function setHudOpen(open) {
  const panel = $("#hudPanel");
  const backdrop = $("#hudBackdrop");
  if (!panel) return;
  panel.classList.toggle("closed", !open);
  if (backdrop) {
    backdrop.classList.toggle("hidden", !open);
  }
  if (open) {
    appState.hudUnread = false;
    $("#hudUnreadDot")?.classList.add("hidden");
  }
}

function markHudUnread() {
  const panel = $("#hudPanel");
  if (!panel || !panel.classList.contains("closed")) return;
  appState.hudUnread = true;
  $("#hudUnreadDot")?.classList.remove("hidden");
}

function markNewsUnread() {
  const modal = $("#newsModal");
  if (!modal || !modal.classList.contains("hidden")) return;
  appState.newsUnread = true;
  markHudUnread();
  $("#newsUnreadDot")?.classList.remove("hidden");
}

function openNewsModal() {
  const slot = getActiveSlot();
  const body = $("#newsModalBody");
  if (!body) return;
  const ws = slot?.ledger?.world_state || {};
  ensureWeatherState(ws);
  const calToday = getGameCalendar(ws, 0);
  const calNext = getGameCalendar(ws, 1);
  const wx = getWeatherDisplay(ws.district, ws);
  const weatherCardHtml = `
    <section class="news-weather-card" aria-label="Dự báo thời tiết tại đặc khu hiện tại">
      <div class="row-gap" style="justify-content:space-between;flex-wrap:wrap;">
        <span class="mono-dim" style="color:var(--accent-3,var(--champagne));">KHÍ TƯỢNG · ${escapeHtml((ws.district || "Midtown").toUpperCase())}</span>
        <span class="tag">${escapeHtml(calToday.seasonLabel)}</span>
      </div>
      <div class="news-weather-grid">
        <div class="news-weather-slot">
          <span class="mono-dim">Hôm nay · ${escapeHtml(calToday.weekdayShort)}, ${escapeHtml(calToday.dateStr)}</span>
          <strong>${escapeHtml(wx.label)}</strong>
        </div>
        <div class="news-weather-slot">
          <span class="mono-dim">Ngày mai · ${escapeHtml(calNext.weekdayShort)}, ${escapeHtml(calNext.dateStr)}</span>
          <strong>${escapeHtml(wx.forecastLabel)}</strong>
        </div>
      </div>
    </section>`;

  const archive = Array.isArray(slot?.tickerArchive) && slot.tickerArchive.length
    ? slot.tickerArchive
    : ws.world_ticker
      ? [{ time: formatGameDate(ws, { shortWeekday: true, includeTime: true }), text: ws.world_ticker }]
      : [];

  if (!archive.length) {
    body.innerHTML = `${weatherCardHtml}<div class="hud-empty-state">Đêm nay Nocturne chưa phát bản tin mới nào.</div>`;
  } else {
    const [latest, ...older] = archive;
    body.innerHTML = `
      ${weatherCardHtml}
      <article class="news-lead-card">
        <div class="row-gap" style="justify-content:space-between;">
          <span class="tag tag-accent">MỚI NHẤT</span>
          <span class="mono-dim">${escapeHtml(latest.time)}</span>
        </div>
        <p class="news-lead-text">${escapeHtml(latest.text)}</p>
      </article>
      ${
        older.length
          ? `<div class="news-archive-list">
               <div class="mono-dim">TIN ĐÃ PHÁT GẦN ĐÂY</div>
               ${older
                 .map(
                   (item) => `
                   <div class="news-archive-item">
                     <div class="mono-dim">${escapeHtml(item.time)}</div>
                     <div>${escapeHtml(item.text)}</div>
                   </div>`,
                 )
                 .join("")}
             </div>`
          : ""
      }`;
  }
  appState.newsUnread = false;
  $("#newsUnreadDot")?.classList.add("hidden");
  $("#newsModal")?.classList.remove("hidden");
  if (appState.activeHudTab === "home") renderHud();
}

function closeNewsModal() {
  $("#newsModal")?.classList.add("hidden");
}

function askPinModal(title, desc) {
  return new Promise((resolve) => {
    const modal = $("#pinModal");
    $("#pinModalTitle").textContent = title;
    $("#pinModalDesc").textContent = desc;
    const input = $("#pinModalInput");
    input.value = "";
    modal.classList.remove("hidden");
    input.focus();

    const cleanup = (val) => {
      modal.classList.add("hidden");
      $("#pinModalOk").onclick = null;
      $("#pinModalCancel").onclick = null;
      modal.querySelector("[data-close-pin]").onclick = null;
      input.onkeydown = null;
      resolve(val);
    };

    $("#pinModalOk").onclick = () => cleanup(input.value.trim());
    $("#pinModalCancel").onclick = () => cleanup(null);
    modal.querySelector("[data-close-pin]").onclick = () => cleanup(null);
    input.onkeydown = (e) => {
      if (e.key === "Enter") cleanup(input.value.trim());
      if (e.key === "Escape") cleanup(null);
    };
  });
}

async function ensureActPack(actMode = "ACT_1") {
  if (!appState.act1Pack) {
    appState.act1Pack = await loadActPack("ACT_1");
  }
  if (actMode === "ACT_1") {
    appState.currentPack = appState.act1Pack;
    return appState.currentPack;
  }
  appState.currentPack = await loadActPack(actMode);
  return appState.currentPack;
}

/* ==========================================================================
   1. BOOT & VAULT GATE
   ========================================================================== */
async function initGate() {
  if (location.protocol === "file:") {
    $("#fileProtocolBanner").classList.remove("hidden");
  }
  appState.vaultExists = await hasStoredVault();
  if (appState.vaultExists) {
    $("#gateTitle").textContent = "Mở khóa khoang dữ liệu";
    $("#gateSubtitle").innerHTML =
      "Nhập mã PIN cá nhân để giải mã đồng thời <strong>lịch sử trò chuyện</strong> và <strong>API Key BYOK</strong> ngay trên thiết bị.";
    $("#gateKeyWrap").classList.add("hidden");
    $("#gateSubmitBtn").textContent = "Mở khóa ▶";
  } else {
    $("#gateTitle").textContent = "Tạo khoang bảo mật cục bộ";
    $("#gateKeyWrap").classList.remove("hidden");
    $("#gateSubmitBtn").textContent = "Khởi tạo khoang & Tiếp tục";
  }
}

function openNewOnboarding() {
  setOnboardingStep(1);
  appState.obSimDistrict = "home";
  appState.obSimHeat = Number($("#obSimHeat")?.value || 0);
  syncLinkTierCards($("#obLink")?.value || "Standard");
  syncCollapseBadges();
  renderOnboardingIdPreview();
  showScreen("onboarding");
}

function isLiveAvailableModel(modelId) {
  const clean = String(modelId || "").trim().replace(/^models\//, "");
  return Boolean(
    clean &&
      Array.isArray(appState.availableModels) &&
      appState.availableModels.some((m) => m.id === clean),
  );
}

function populateModelSelects(modelsList, preferredModel) {
  const presets = new Map(DEFAULT_MODEL_OPTIONS.map((m) => [m.id, m]));
  const items = Array.isArray(modelsList) && modelsList.length
    ? modelsList.map((m) => {
        const preset = presets.get(m.id);
        return {
          id: m.id,
          shortLabel: preset ? preset.shortLabel : m.displayName || m.id,
          label: preset ? preset.label : `${m.id}${m.displayName && m.displayName !== m.id ? ` (${m.displayName})` : ""}`,
        };
      })
    : DEFAULT_MODEL_OPTIONS;

  const rawPref = String(preferredModel || vault.data.prefs?.defaultModel || DEFAULT_FAST_MODEL)
    .trim()
    .replace(/^models\//, "");
  const migratedPref = migrateModelId(rawPref);
  const selectedId = items.some((x) => x.id === rawPref)
    ? rawPref
    : items.some((x) => x.id === migratedPref)
      ? migratedPref
      : items[0].id;

  const mainSel = $("#modelSelect");
  if (mainSel) {
    mainSel.innerHTML = items
      .map((m) => `<option value="${escapeHtml(m.id)}">${escapeHtml(m.shortLabel)}</option>`)
      .join("");
    mainSel.value = selectedId;
  }
  const cfgSel = $("#cfgDefaultModel");
  if (cfgSel) {
    cfgSel.innerHTML = items
      .map((m) => `<option value="${escapeHtml(m.id)}">${escapeHtml(m.label)}</option>`)
      .join("");
    cfgSel.value = selectedId;
  }
  if (vault.data.prefs) {
    vault.data.prefs.defaultModel = selectedId;
  }
  syncComposerModelBadge();
  return selectedId;
}

function syncComposerModelBadge() {
  const badge = $("#composerModelBadge");
  const sel = $("#modelSelect");
  if (!badge || !sel) return;
  const opt = sel.options?.[sel.selectedIndex];
  const raw = (opt?.textContent || sel.value || "").trim();
  const shortText = raw.split("(")[0].trim() || sel.value || "Model";
  badge.textContent = shortText;
}

function pickAdvisorModel() {
  const selected = String($("#modelSelect")?.value || "").trim().replace(/^models\//, "");
  if (selected && /(hydrogen|helium|flash|lite)/i.test(selected) && !/(pro|carbon|neon|ultra|deep-think)/i.test(selected)) {
    return selected;
  }

  const fastPrefs = [
    "gemini-4-hydrogen",
    "gemini-3.5-flash-lite",
    "gemini-3.5-flash",
    "gemini-3-flash-preview",
    "gemini-2.5-flash-lite",
    "gemini-2.5-flash",
    "gemini-flash-latest",
    "gemini-2.0-flash",
    "gemini-helium",
  ];
  if (Array.isArray(appState.availableModels) && appState.availableModels.length) {
    const ids = new Set(appState.availableModels.map((m) => m.id));
    for (const id of fastPrefs) {
      if (ids.has(id)) return id;
    }
    const anyFast = appState.availableModels.find(
      (m) => /(flash|lite|hydrogen|helium)/i.test(m.id) && !/(pro|thinking)/i.test(m.id),
    );
    if (anyFast) return anyFast.id;
  }

  if (selected) {
    return isLiveAvailableModel(selected) ? selected : migrateModelId(selected);
  }
  if (Array.isArray(appState.availableModels) && appState.availableModels.length) {
    return appState.availableModels[0].id;
  }
  return migrateModelId(vault.data.prefs?.defaultModel || DEFAULT_FAST_MODEL);
}

function pickCallModel() {
  return pickAdvisorModel();
}

async function syncModelsFromApiKey(apiKey, { silent = false } = {}) {
  const statusEl = $("#cfgApiStatus");
  const cleanKey = String(apiKey || "").trim();
  if (!cleanKey) {
    if (!silent && statusEl) {
      statusEl.textContent = "Hãy nhập Gemini API Key trước khi kiểm tra.";
      statusEl.style.color = "#fecdd3";
      statusEl.classList.remove("hidden");
    }
    return [];
  }
  if (!silent && statusEl) {
    statusEl.textContent = "Đang kiểm tra kết nối và tải danh sách model từ Google...";
    statusEl.style.color = "";
    statusEl.classList.remove("hidden");
  }
  try {
    const models = await listAvailableModels(cleanKey, {
      onTtsModels: (ttsList) => {
        appState.availableTtsModels = Array.isArray(ttsList) ? ttsList : [];
      },
    });
    appState.availableModels = models;
    const picked = $("#cfgDefaultModel")?.value || vault.data.prefs?.defaultModel || DEFAULT_FAST_MODEL;
    populateModelSelects(models, picked);
    if (!silent && statusEl) {
      if (models.length) {
        statusEl.textContent = `✓ Kết nối thành công — đã tải ${models.length} model khả dụng (mặc định: ${vault.data.prefs.defaultModel}).`;
        statusEl.style.color = "#a7f3d0";
      } else {
        statusEl.textContent = "✓ Key hợp lệ nhưng không tìm thấy model chat text phù hợp.";
        statusEl.style.color = "#fde68a";
      }
      statusEl.classList.remove("hidden");
    }
    return models;
  } catch (err) {
    if (!silent && statusEl) {
      statusEl.textContent = `✕ ${err.message}`;
      statusEl.style.color = "#fecdd3";
      statusEl.classList.remove("hidden");
    }
    return [];
  }
}

async function resolveFallbackModelOn404(failedModel) {
  if (!vault.data.apiKey) return null;
  const models = await syncModelsFromApiKey(vault.data.apiKey, { silent: true });
  if (!Array.isArray(models) || !models.length) return null;
  const candidate =
    models.find((m) => m.id === vault.data.prefs?.defaultModel && m.id !== failedModel) ||
    models.find((m) => m.id !== failedModel);
  if (!candidate) return null;
  populateModelSelects(models, candidate.id);
  await vault.persist();
  return candidate.id;
}

async function afterVaultUnlocked() {
  setDistrictTheme("Midtown");
  const migrated = migrateModelId(vault.data.prefs?.defaultModel || DEFAULT_FAST_MODEL);
  if (vault.data.prefs) {
    vault.data.prefs.defaultModel = migrated;
  }
  populateModelSelects(appState.availableModels, migrated);
  if (vault.data.apiKey) {
    syncModelsFromApiKey(vault.data.apiKey, { silent: true });
  }
  let cleanedAny = false;
  for (const s of vault.data.slots || []) {
    if (cleanupSlotMemory(s)) cleanedAny = true;
  }
  if (cleanedAny && !vault.isEphemeral) {
    await vault.persist();
  }
  renderSlotList();
  try {
    await ensureActPack("ACT_1");
  } catch (err) {
    toast(err.message, "err");
  }

  if (vault.data.slots.length > 0) {
    showScreen("slots");
  } else {
    openNewOnboarding();
  }
}

async function handleGateSubmit(e) {
  e.preventDefault();
  const errEl = $("#gateError");
  errEl.classList.add("hidden");
  const pin = $("#gatePin").value.trim();
  if (!/^\d{4,6}$/.test(pin)) {
    errEl.textContent = "Mã PIN cần gồm 4 đến 6 chữ số.";
    errEl.classList.remove("hidden");
    return;
  }
  try {
    if (appState.vaultExists) {
      await vault.unlock(pin);
      vaultAudioHydrated = false;
      toast("Đã mở khóa kho dữ liệu AES-GCM.", "ok");
    } else {
      const apiKey = $("#gateApiKey").value.trim();
      await vault.initNew(pin, apiKey);
      vaultAudioHydrated = false;
      appState.vaultExists = true;
      toast("Đã khởi tạo kho mã hóa cục bộ thành công.", "ok");
    }
    $("#gatePin").value = "";
    $("#gateApiKey").value = "";
    await afterVaultUnlocked();
  } catch (err) {
    errEl.textContent = err.message;
    errEl.classList.remove("hidden");
  }
}

/* ==========================================================================
   3. MULTI-SLOT MANAGER
   ========================================================================== */
function renderSlotList() {
  const wrap = $("#slotList");
  const slots = vault.data.slots || [];
  if (!slots.length) {
    wrap.innerHTML = `
      <div class="glass-card corner-frame slot-card" style="grid-column: 1 / -1;">
        <h3>Chưa có hồ sơ công dân nào</h3>
        <p class="muted">Nhấn <strong>+ Tạo MC mới</strong> để tự thiết kế, hoặc <strong>Tạo nhanh hồ sơ xem trước</strong> để vào thẳng Workspace kiểm tra giao diện HUD 4 tab.</p>
      </div>`;
    return;
  }

  wrap.innerHTML = slots
    .map((s) => {
      const l = s.ledger;
      const ws = l.world_state;
      const mc = l.mc_profile;
      return `
        <article class="glass-card corner-frame slot-card">
          <div class="row-gap" style="justify-content:space-between;">
            <span class="tag tag-accent">${escapeHtml(ws.district)}</span>
            <span class="mono-dim">${escapeHtml(formatGameDate(ws, { shortWeekday: true, includeTime: true }))}</span>
          </div>
          <h3>${escapeHtml(mc.name)}</h3>
          <div class="muted">${escapeHtml(mc.gender_identity)} · ${escapeHtml(mc.age)}t · ${escapeHtml(mc.neural_link_status)}</div>
          <div class="mono-dim">${escapeHtml(ws.location_id)} · ${ws.credits.toLocaleString("en-US")} Cr · ${l.memory_layers.turn_count} lượt</div>
          <div class="row-gap" style="margin-top:0.3rem;">
            <button type="button" class="btn btn-primary btn-sm flex-1" data-open-slot="${s.id}">Tiếp tục ▶</button>
            <button type="button" class="btn btn-ghost btn-sm" data-export-slot="${s.id}">Xuất</button>
            <button type="button" class="btn btn-danger btn-sm" data-del-slot="${s.id}">Xóa</button>
          </div>
        </article>`;
    })
    .join("");

  wrap.querySelectorAll("[data-open-slot]").forEach((btn) => {
    btn.onclick = () => openSlotWorkspace(btn.dataset.openSlot);
  });
  wrap.querySelectorAll("[data-export-slot]").forEach((btn) => {
    btn.onclick = () => exportSlotById(btn.dataset.exportSlot);
  });
  wrap.querySelectorAll("[data-del-slot]").forEach((btn) => {
    btn.onclick = async () => {
      if (!confirm("Xóa vĩnh viễn hồ sơ này khỏi trình duyệt? (Nên xuất .nocsave trước)")) return;
      vault.data.slots = vault.data.slots.filter((s) => s.id !== btn.dataset.delSlot);
      if (appState.activeSlotId === btn.dataset.delSlot) appState.activeSlotId = null;
      await vault.persist();
      renderSlotList();
      toast("Đã xóa hồ sơ.", "info");
    };
  });
}

async function createQuickPreviewSlot() {
  const slot = createNewSlot({
    name: "Hải Phong (Mẫu xem trước)",
    age: 26,
    gender_identity: "Male",
    social_presentation: "Dáng cao gầy, áo khoác kỹ thuật viên sờn cổ tay, vương mùi nhựa thông hàn mạch.",
    pronouns_public: "tôi - cậu",
    pronouns_intimate_pref: "tôi - cậu",
    residence_district: "Midtown",
    neural_link_status: "Unlinked",
    occupation: "Thợ sửa thiết bị âm thanh analog tự do",
    link_category: "System",
    link_manifestation: "Màn hình đầu cuối cũ chớp dãy 00:00:00 khi đứng gần.",
    link_hypothesis: "Do từ trường chiếc đồng hồ cơ cũ của cha.",
  });
  slot.ledger.relationships_5d["NPC-CORE-ADRIAN-VOSS"].met_in_game = true;
  slot.ledger.relationships_5d["NPC-CORE-ADRIAN-VOSS"].anchors = { T: 1.5, R: 2.0, EC: 1.0, BC: 2.0, UT: 1.0 };
  slot.ledger.relationships_5d["NPC-CORE-ADRIAN-VOSS"].npc_hypothesis = "Đồ cứng đầu đáng lo | Cứ tự làm khó mình như thế, chẳng hiểu sao lần nào tôi cũng phải để ý.";
  slot.ledger.relationships_5d["NPC-CORE-KAEL"].met_in_game = true;
  slot.ledger.relationships_5d["NPC-CORE-KAEL"].anchors = { T: 2.0, R: 2.0, EC: 2.5, BC: 1.5, UT: 2.0 };
  slot.ledger.relationships_5d["NPC-CORE-KAEL"].intimate_archive_unlocked = true;
  slot.ledger.relationships_5d["NPC-CORE-KAEL"].npc_hypothesis = "Đứa trẻ cứng đầu | Trẻ con hết sức, vậy mà bảo đuổi đi lại chẳng đành.";
  slot.ledger.investigation_state.heat_levels = { ardent: 1, bdc: 2, underworld: 0, fco: 0 };
  slot.ledger.world_state.active_characters_in_scene = ["NPC-CORE-ADRIAN-VOSS"];
  slot.messages.push(
    {
      id: "PREV-1",
      role: "model",
      text:
        "*Ánh đèn vàng hổ phách hắt lên những cuộn băng từ xếp gọn trong The Silent Reel & Print (MID-05). Ngoài khung kính, tàu Metro Link lướt ngang màn mưa xanh cô-ban.*\n\n" +
        '"Ngoài vịnh gió lạnh. Cậu cứ cầm ly trà này đi—tôi quen uống thứ này nguội rồi."\n\n' +
        "*Đây là phiên xem trước giao diện (không tốn API Key). Bạn có thể bấm mở nút **Sổ tay** góc trái để xem 4 mục Người, Sổ, Map, MC, bấm **Bản tin** hoặc **Trợ lý** góc phải.*",
      ledgerSnapshot: deepClone(slot.ledger),
      deltaSummary: [
        { label: "MID-05 · 19:30", tone: "neutral" },
      ],
      parseWarning: null,
    },
  );
  vault.data.slots.unshift(slot);
  await vault.persist();
  renderSlotList();
  await openSlotWorkspace(slot.id);
}

async function exportSlotById(slotId) {
  const slot = vault.data.slots.find((s) => s.id === slotId);
  if (!slot) return;
  try {
    let envelope;
    if (vault.isEphemeral) {
      const pin = await askPinModal("Đặt PIN xuất .nocsave", "Phiên tạm RAM cần đặt mã PIN 4–6 số để mã hóa tệp sao lưu.");
      if (!pin) return;
      envelope = await vault.exportSlotWithPin(slot, pin);
    } else {
      envelope = await vault.exportSlot(slot);
    }
    const ml = ensureMemoryLayers(slot.ledger);
    if (ml) ml.last_export_turn = ml.turn_count;
    await vault.persist();
    const safeName = (slot.ledger.mc_profile.name || "mc").replace(/[^\w-]+/g, "_");
    triggerFileDownload(`nocturne_${safeName}_${slot.ledger.world_state.act_mode}.nocsave`, JSON.stringify(envelope, null, 2));
    toast("Đã xuất tệp .nocsave đã mã hóa AES-GCM.", "ok");
  } catch (err) {
    toast(err.message, "err");
  }
}

async function handleImportFile(file, openDirectly = false) {
  if (!file) return;
  const text = await file.text();
  const pin = await askPinModal("Giải mã tệp .nocsave", `Nhập mã PIN 4–6 chữ số đã dùng khi xuất "${file.name}".`);
  if (!pin) return;
  try {
    const slot = await importSlotNocsave(text, pin);
    cleanupSlotMemory(slot);
    if (!vault.isUnlocked) {
      await vault.startEphemeral("");
      vaultAudioHydrated = false;
    }
    const existingIdx = vault.data.slots.findIndex((s) => s.id === slot.id);
    if (existingIdx >= 0) vault.data.slots[existingIdx] = slot;
    else vault.data.slots.unshift(slot);
    await vault.persist();
    renderSlotList();
    toast(`Đã nhập hồ sơ "${slot.ledger.mc_profile.name}".`, "ok");
    if (openDirectly) await openSlotWorkspace(slot.id);
    else showScreen("slots");
  } catch (err) {
    toast(err.message, "err");
  }
}

/* ==========================================================================
   4. MC ONBOARDING STUDIO (4 BƯỚC · OPTION 1 + 2)
   ========================================================================== */
function setChipDrawerOpen(drawerId, open) {
  const drawer = document.getElementById(drawerId);
  if (!drawer) return;
  drawer.classList.toggle("hidden", !open);
  const toggleBtn = document.querySelector(`[data-toggle-drawer="${drawerId}"]`);
  if (toggleBtn) {
    toggleBtn.setAttribute("aria-expanded", open ? "true" : "false");
    toggleBtn.textContent = open ? "Ẩn gợi ý ▴" : "Gợi ý ▾";
  }
}

function initOnboardingControls() {
  $("#obJobChips").innerHTML = JOB_SUGGESTIONS.map(
    (j) => `<button type="button" class="chip-btn" data-job="${escapeHtml(j)}">${escapeHtml(j)}</button>`,
  ).join("");
  $("#obJobChips").querySelectorAll("[data-job]").forEach((btn) => {
    btn.onclick = () => {
      $("#obOccupation").value = btn.dataset.job;
      setChipDrawerOpen("obJobDrawer", false);
      renderOnboardingIdPreview();
    };
  });

  if ($("#obMarkChips")) {
    $("#obMarkChips").innerHTML = BIOMARK_SUGGESTIONS.map(
      (m) => `<button type="button" class="chip-btn" data-mark="${escapeHtml(m)}">${escapeHtml(m)}</button>`,
    ).join("");
    $("#obMarkChips").querySelectorAll("[data-mark]").forEach((btn) => {
      btn.onclick = () => {
        const input = $("#obIdentifyingMarks");
        if (!input) return;
        input.value = btn.dataset.mark;
        setChipDrawerOpen("obMarkDrawer", false);
        renderOnboardingIdPreview();
      };
    });
  }

  $$("[data-toggle-drawer]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const targetId = btn.dataset.toggleDrawer;
      const drawer = document.getElementById(targetId);
      if (!drawer) return;
      setChipDrawerOpen(targetId, drawer.classList.contains("hidden"));
    });
  });

  $("#obLinkCardsGrid")?.querySelectorAll("[data-link-val]").forEach((card) => {
    card.addEventListener("click", () => {
      syncLinkTierCards(card.dataset.linkVal);
      renderOnboardingIdPreview();
    });
  });
  syncLinkTierCards($("#obLink")?.value || "Standard");

  $$(".step-pill").forEach((pill) => {
    pill.onclick = () => {
      const target = Number(pill.dataset.step);
      if (target >= 1 && target <= 4) setOnboardingStep(target);
    };
  });

  $("#btnTplBackground")?.addEventListener("click", () =>
    insertTemplateText("#obBackground", 2000, BACKGROUND_TEMPLATE),
  );

  [
    "#obAppExtra",
    "#obPersCore",
    "#obPersHabits",
    "#obPersLimits",
    "#obBackground",
    "#obTechName",
    "#obTechDesc",
    "#obTechLimit",
  ].forEach((sel) => {
    const el = $(sel);
    if (!el) return;
    el.addEventListener("input", syncCollapseBadges);
  });
  syncCollapseBadges();

  $("#btnObFlipCard")?.addEventListener("click", () => {
    $("#obIdCardMount .noc-id-card")?.classList.toggle("is-flipped");
    syncFlipButtonLabel();
  });

  $("#obIdCardMount")?.addEventListener("click", () => {
    queueMicrotask(syncFlipButtonLabel);
  });
  $("#obIdCardMount")?.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") queueMicrotask(syncFlipButtonLabel);
  });

  $("#obLinkCards").innerHTML = UNRESOLVED_LINK_OPTIONS.map(
    (o) => `
      <div class="link-card ${o.id === appState.obLinkCategory ? "active" : ""}" data-link-cat="${o.id}">
        <strong>${escapeHtml(o.label)}</strong>
        <p class="muted" style="font-size:0.8rem">${escapeHtml(o.desc)}</p>
      </div>`,
  ).join("");
  $("#obLinkCards").querySelectorAll("[data-link-cat]").forEach((card) => {
    card.onclick = () => {
      appState.obLinkCategory = card.dataset.linkCat;
      $("#obLinkCards").querySelectorAll(".link-card").forEach((c) => c.classList.remove("active"));
      card.classList.add("active");
      renderOnboardingIdPreview();
    };
  });

  $("#obGender").addEventListener("change", () => {
    const g = $("#obGender").value;
    $("#obCustomGenderWrap").classList.toggle("hidden", g !== "Custom");
    if (g === "Female") $("#obPronounPublic").value = "tôi - cô";
    else if (g === "Male") $("#obPronounPublic").value = "tôi - cậu";
    else $("#obPronounPublic").value = "tôi - bạn";
    renderOnboardingIdPreview();
  });

  $("#obDistrict").addEventListener("change", () => {
    setDistrictTheme($("#obDistrict").value);
    renderOnboardingIdPreview();
  });

  [
    "#obName",
    "#obAge",
    "#obCustomGender",
    "#obPronounPublic",
    "#obPronounIntimate",
    "#obLink",
    "#obOccupation",
    "#obIdentifyingMarks",
    "#obManifest",
  ].forEach((sel) => {
    const el = $(sel);
    if (!el) return;
    el.addEventListener("input", renderOnboardingIdPreview);
    el.addEventListener("change", renderOnboardingIdPreview);
  });

  $("#btnObAvatar").onclick = () => $("#obAvatarInput").click();
  $("#obAvatarInput").onchange = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    try {
      appState.obAvatarDataUrl = await compressAvatarFile(file);
      renderOnboardingIdPreview();
      toast("Đã gắn ảnh chân dung lên thẻ công dân.", "ok");
    } catch (err) {
      toast(err.message, "err");
    }
  };
  $("#btnObAvatarClear").onclick = () => {
    appState.obAvatarDataUrl = null;
    renderOnboardingIdPreview();
  };

  $("#obSimDistrict").querySelectorAll("[data-sim-zone]").forEach((btn) => {
    btn.onclick = () => {
      appState.obSimDistrict = btn.dataset.simZone;
      $("#obSimDistrict").querySelectorAll("[data-sim-zone]").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      renderOnboardingIdPreview();
    };
  });
  $("#obSimHeat").oninput = (e) => {
    appState.obSimHeat = Number(e.target.value) || 0;
    renderOnboardingIdPreview();
  };

  renderOnboardingIdPreview();
}

function setOnboardingStep(step) {
  appState.obStep = step;
  $$(".ob-step").forEach((s) => s.classList.toggle("active", Number(s.dataset.step) === step));
  $$(".step-pill").forEach((p) => p.classList.toggle("active", Number(p.dataset.step) === step));
  $("#btnObPrev").classList.toggle("hidden", step === 1);
  $("#btnObNext").classList.toggle("hidden", step === 4);
  $("#btnObSubmit").classList.toggle("hidden", step !== 4);
}

function buildOpeningStoryMessage(slot, pack) {
  const ws = slot.ledger.world_state;
  const mc = slot.ledger.mc_profile;
  ensureWeatherState(ws);
  const wx = getWeatherDisplay(ws.district, ws);
  const dateLabel = formatGameDate(ws, { shortWeekday: false, includeTime: true });
  const locLabel = getLocationLabel(pack, ws.location_id);

  const districtWakeBeats = {
    Midtown:
      "*Rầm.*\n\n" +
      "Cửa chắn sắt ngoài hành lang Midtown sập xuống nửa nấc. Quạt thông gió khởi động lại, kéo theo tiếng ù đều của ca sáng.\n\n" +
      "Ánh sáng xám nhạt len qua khe rèm, vắt ngang mặt bàn trống trơn — chẳng còn vệt sẫm nào ở đó. Giấc mơ đứt gãy ở một chỗ không ai buồn vá.",
    Aurelia:
      "*Tách.*\n\n" +
      "Rèm kính cách âm tầng cao Aurelia tự trượt mở nửa nấc. Nhịp điều hòa êm ru kéo căn phòng trở lại đúng guồng ca sáng.\n\n" +
      "Thứ nắng sớm nhân tạo nhạt màu vắt ngang mặt bàn trống trơn — chẳng còn vệt sẫm nào ở đó. Giấc mơ đứt gãy ở một chỗ không ai buồn vá.",
    Underline:
      "*Rầm.*\n\n" +
      "Chuyến tàu hàng đầu ngày chạy qua trần thép tầng ngầm Underline làm khung cửa rung nhẹ một nhịp. Quạt hút ẩm khởi động lại, kéo theo tiếng ù đều của ca sáng.\n\n" +
      "Ánh đèn hành lang hắt qua khe cửa, vắt ngang mặt bàn trống trơn — chẳng còn vệt sẫm nào ở đó. Giấc mơ đứt gãy ở một chỗ không ai buồn vá.",
    "Zero District":
      "*Cạch.*\n\n" +
      "Gió biển ngoài rìa Zero District đập mạnh vào khung cửa không sóng. Mùi muối ẩm và tiếng sóng xa kéo căn phòng trở về thực tại ca sáng.\n\n" +
      "Ánh trời xám thật len qua khe rèm, vắt ngang mặt bàn trống trơn — chẳng còn vệt sẫm nào ở đó. Giấc mơ đứt gãy ở một chỗ không ai buồn vá.",
    "The Ether":
      "*Tít.*\n\n" +
      "Chuỗi khung sáng của The Ether tự đồng bộ lại theo chu kỳ đầu ngày. Dòng nhiễu nền lắng xuống, trả lại sự yên tĩnh phẳng lặng quen thuộc.\n\n" +
      "Vệt sáng mờ vắt ngang mặt bàn làm việc trống trơn — chẳng còn dấu vết nào ở đó. Giấc mơ đứt gãy ở một chỗ không ai buồn vá.",
  };
  const wakeBeat = districtWakeBeats[ws.district] || districtWakeBeats.Midtown;

  return (
    "*Ngắt mạch.*\n\n" +
    "*Không tiếng còi. Không tần số. Chỉ có dòng nước đặc quánh trườn dọc khung cửa kính lớn, như thể cả bầu trời đang đổ nghiêng vào một căn phòng không có lối thoát.*\n\n" +
    "Cuối dãy đèn đường mờ nhòe ngoài kia có ai đang đứng không.\n\n" +
    "Một bóng dáng mảnh, đứng lệch khỏi vệt sáng. Tóc ướt sẫm bết vào gáy, vai hơi rũ — giống tư thế của người đã đứng đợi quá lâu đến mức quên mất mình đang chờ ai.\n\n" +
    "*Tách.*\n\n" +
    "Một giọt chất lỏng màu gỉ rơi xuống mặt bàn kim loại ngay trước tầm mắt. Không phải mưa. Quá đặc, quá chậm, bốc lên mùi đồng oxy hóa lẫn trang giấy cũ ngấm ẩm nhiều năm.\n\n" +
    "Từ góc khuất sâu trong phòng, một cuộn băng từ rít lên rồi quay ngược chiều. Cứ như có ai đó vừa bẻ gãy một ký ức đúng nửa chừng chỉ để nghe tiếng rạn.\n\n" +
    "Một đầu ngón tay áp lên mặt kính từ phía bên kia.\n\n" +
    "Không ấm, cũng chẳng đủ lạnh để gọi là băng. Chỉ là một quầng mờ run rẩy, rồi xé thành những sợi nước mảnh chảy tuột xuống bệ cửa.\n\n" +
    "*Khựng.*\n\n" +
    "*00:00:00.*\n\n" +
    "Nhịp đếm hụt mất một nhịp ngắn — vừa đủ để nhận ra lồng ngực chưa kịp thở hết một hơi.\n\n" +
    "Rồi giọng nói ấy lướt sát mang tai. Mỏng, đứt quãng, nén chặt sự chịu đựng đến mức suýt vỡ — rồi bật ra một tiếng cười khẽ, khô như tờ giấy mỏng bị gió lùa qua khe cửa:\n\n" +
    '*\"Khi ánh sáng đầu tiên của ngày mới rọi xuống thành phố này, thứ ngủ quên trong bóng tối sẽ cựa mình tỉnh dậy.\"*\n\n' +
    `${wakeBeat}\n\n` +
    "Kim giây trên chiếc đồng hồ cũ chần chừ thêm một tích tắc, đủ lâu để thứ gì đó trong bóng tối nhận ra căn phòng vừa có người mở mắt.\n\n" +
    "---\n\n" +
    `**Ngày 1 · ${dateLabel}** · ${locLabel} (${ws.district}) · ${wx.label}\n\n` +
    `Buổi sáng của **${mc.name}** (${mc.occupation}) bắt đầu như thường lệ. Bạn muốn làm gì trước tiên trong hôm nay? *(Nhập hành động hoặc lời nói bên dưới; bấm **Trợ lý** góc phải bất cứ lúc nào cần hỏi về thế giới.)*`
  );
}

async function handleOnboardingSubmit(e) {
  e.preventDefault();
  const name = $("#obName").value.trim();
  const age = Number($("#obAge").value);
  if (!name) {
    setOnboardingStep(1);
    toast("Vui lòng nhập tên công dân.", "err");
    return;
  }
  if (!Number.isFinite(age) || age < 18 || age > 99) {
    setOnboardingStep(1);
    toast("Độ tuổi nhân vật phải từ 18 đến 99.", "err");
    $("#obAge")?.focus();
    return;
  }

  const slot = createNewSlot({
    name,
    age,
    gender_identity: $("#obGender").value,
    gender_custom_label: $("#obCustomGender").value,
    social_presentation: $("#obPresentation").value,
    appearance_notes: composeAppearanceNotes(),
    identifying_marks: $("#obIdentifyingMarks")?.value || "",
    personality_notes: composePersonalityNotes(),
    background_notes: $("#obBackground")?.value || "",
    custom_tech_name: $("#obTechName")?.value || "",
    custom_tech_desc: $("#obTechDesc")?.value || "",
    custom_tech_limit: $("#obTechLimit")?.value || "",
    pronouns_public: $("#obPronounPublic").value,
    pronouns_intimate_pref: $("#obPronounIntimate").value,
    residence_district: $("#obDistrict").value,
    neural_link_status: $("#obLink").value,
    occupation: $("#obOccupation").value,
    link_category: appState.obLinkCategory,
    link_manifestation: $("#obManifest").value,
    link_hypothesis: $("#obHypothesis").value,
    avatarDataUrl: appState.obAvatarDataUrl,
  });
  appState.obAvatarDataUrl = null;
  appState.obSimDistrict = "home";
  appState.obSimHeat = 0;

  const ws = slot.ledger.world_state;
  try {
    await ensureActPack("ACT_1");
  } catch {
    // Fallback cleanly to location_id if pack hasn't loaded yet
  }
  slot.messages.push({
    id: `MSG-${Date.now()}`,
    role: "model",
    text: buildOpeningStoryMessage(slot, appState.currentPack || appState.act1Pack),
    ledgerSnapshot: deepClone(slot.ledger),
    parseWarning: null,
  });

  vault.data.slots.unshift(slot);
  vault.data.prefs.lastDistrict = ws.district;
  await vault.persist();
  renderSlotList();
  await openSlotWorkspace(slot.id);
}

/* ==========================================================================
   5. MAIN WORKSPACE (HUD 4 TAB + REAL IMAGES + DUAL-TRACK + OOC)
   ========================================================================== */
async function openSlotWorkspace(slotId) {
  callEngine.forceTeardown({ restoreAudio: false });
  appState.activeSlotId = slotId;
  appState.activeHudTab = "home";
  appState.chatVisibleLimit = 40;
  const slot = getActiveSlot();
  if (!slot) return;
  const ws = slot.ledger.world_state;
  ensureWeatherState(ws);
  const wx = getWeatherDisplay(ws.district, ws);
  setDistrictTheme(ws.district, wx.mode);
  vault.data.prefs.lastDistrict = ws.district;
  try {
    await ensureActPack(ws.act_mode || "ACT_1");
  } catch (err) {
    toast(err.message, "err");
  }
  const fxPref = vault.data.prefs?.atmosphereFx;
  const prefersReduced = typeof window !== "undefined" &&
    window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fxEnabled = fxPref !== undefined ? fxPref : !prefersReduced;
  atmosphereEngine.setEnabled(fxEnabled, { manual: fxPref === true });
  const fxBtn = $("#btnToggleAtmosphere");
  if (fxBtn) {
    fxBtn.classList.toggle("active", fxEnabled);
    fxBtn.setAttribute("aria-pressed", fxEnabled ? "true" : "false");
  }
  const prefs = vault.data.prefs || {};
  if (!vaultAudioHydrated) {
    musicPlayer.loadSavedYouTubeTracks(prefs.youtubeTracks);
    vaultAudioHydrated = true;
  }
  if (typeof prefs.musicVolume === "number") musicPlayer.setVolume(prefs.musicVolume);
  if (typeof prefs.rainVolume === "number") ambientAudio.setVolume(prefs.rainVolume);
  if (typeof prefs.audioLoopOne === "boolean") musicPlayer.setLoopOne(prefs.audioLoopOne);
  renderAudioPanel();
  showScreen("play");
  renderTopBar();
  renderQuickActions();
  renderHud();
  const isOpeningOnly = (slot.messages?.length || 0) <= 1;
  renderChatLog({ forceScroll: !isOpeningOnly, scrollToTop: isOpeningOnly });
  renderAdvisorLog({ forceScroll: true });
  setHudOpen(false);
  appState.newsUnread = false;
  $("#newsUnreadDot")?.classList.add("hidden");
  syncComposerModelBadge();
}

function renderQuickActions() {
  const drawer = $("#quickActionsDrawer");
  const slot = getActiveSlot();
  if (!drawer || !slot) return;
  const ws = slot.ledger.world_state;
  const hasNpc = (ws.active_characters_in_scene || []).some((id) => CORE_CAST.some((c) => c.id === id));
  const suggestions = hasNpc
    ? [
        { label: "Hỏi nhẹ một câu", text: "*Tôi nhìn thẳng vào mắt đối phương rồi hỏi nhẹ một câu về chuyện vừa nhắc.*" },
        { label: "Đổi sang chuyện đời thường", text: "*Tôi tựa lưng thoải mái hơn, chuyển câu chuyện sang một điều bình dị thường ngày.*" },
        { label: "Im lặng quan sát", text: "*Tôi không vội nói gì, chỉ lặng lẽ quan sát biểu cảm và không khí xung quanh.*" },
        { label: "Chào rồi rời đi", text: "*Tôi khẽ gật đầu chào tạm biệt rồi đứng dậy bước ra ngoài.*" },
      ]
    : [
        { label: "Quan sát quanh đây", text: `*Tôi chậm rãi nhìn quanh ${ws.location_id}, để ý ánh đèn và những người đi ngang.*` },
        { label: "Ghé nghỉ chân", text: "*Tôi tìm một góc yên tĩnh gần đây, gọi thứ gì đó ấm áp để nghỉ một lát.*" },
        { label: "Nghe ngóng tin đồn", text: "*Tôi cố tình lắng nghe câu chuyện thoáng qua từ những người xung quanh.*" },
        { label: "Dạo bước sang khu khác", text: "*Tôi thu dọn đồ đạc rồi thong thả rảo bước rời khỏi đây.*" },
      ];

  drawer.innerHTML = suggestions
    .map((s) => `<button type="button" class="chip-btn" data-qa-text="${escapeHtml(s.text)}">${escapeHtml(s.label)}</button>`)
    .join("");
  drawer.querySelectorAll("[data-qa-text]").forEach((btn) => {
    btn.onclick = () => {
      const inp = $("#chatInput");
      inp.value = btn.dataset.qaText;
      autoGrowTextarea(inp, 180);
      inp.focus();
      drawer.classList.add("hidden");
      $("#btnQuickActions")?.setAttribute("aria-expanded", "false");
    };
  });
}

function renderTopBar() {
  const slot = getActiveSlot();
  if (!slot) return;
  const ws = slot.ledger.world_state;
  const mc = slot.ledger.mc_profile;
  const isUnlinked = mc.neural_link_status === "Unlinked";
  const toggleLbl = $("#hudToggleLabel");
  if (toggleLbl) toggleLbl.textContent = isUnlinked ? "Sổ tay" : "Thiết bị";
  const panel = $("#hudPanel");
  if (panel) panel.dataset.deviceMode = isUnlinked ? "analog" : "comm";
  const devTitle = $("#deviceTitle");
  if (devTitle) devTitle.textContent = isUnlinked ? "SỔ TAY ANALOG" : "COMM-LINK OS";
  const devTime = $("#deviceSubTime");
  if (devTime) devTime.textContent = ws.time_24h;

  $("#hudDistrictLabel").textContent = ws.district.toUpperCase();
  $("#hudLocationId").textContent = ws.location_id;
  if ($("#hudClock")) $("#hudClock").textContent = formatGameDate(ws, { shortWeekday: true, includeTime: true });
  if ($("#hudCredits")) $("#hudCredits").textContent = `${ws.credits.toLocaleString("en-US")} Cr`;
  const signalEl = $("#hudSignalAlert");
  if (signalEl) {
    const showSignal =
      !isUnlinked &&
      (ws.district === "Zero District" || (typeof ws.neural_load === "number" && ws.neural_load >= 4));
    signalEl.classList.toggle("hidden", !showSignal);
    signalEl.textContent = ws.district === "Zero District" ? "Mất sóng" : "Tín hiệu nhiễu";
  }
  ensureWeatherState(ws);
  const wx = getWeatherDisplay(ws.district, ws);
  setDistrictTheme(ws.district, wx.mode);
  renderQuickActions();
}

function renderHud() {
  const slot = getActiveSlot();
  if (!slot) return;
  const l = slot.ledger;
  const wrap = $("#hudContent");

  $$(".hud-tab").forEach((t) => t.classList.toggle("active", t.dataset.tab === appState.activeHudTab));

  if (appState.activeHudTab === "home") {
    const ws = l.world_state;
    ensureWeatherState(ws);
    const cal = getGameCalendar(ws, 0);
    const wx = getWeatherDisplay(ws.district, ws);
    const metCast = CORE_CAST.filter((c) => l.relationships_5d?.[c.id]?.met_in_game);
    const inv = l.investigation_state || { heat_levels: {}, active_cases: [] };
    const heatPct = computeHeatSummary(inv).percent;
    const visitedCount = Array.isArray(slot.visitedLocations) ? slot.visitedLocations.length : 1;
    const hasNewsUnread = Boolean(appState.newsUnread);
    const caseCount = inv.active_cases?.length || 0;

    wrap.innerHTML = `
      <div class="device-hero-card" style="background-image:url('${getDistrictImage(ws.district)}')">
        <div class="row-gap" style="justify-content:space-between;gap:0.4rem;">
          <span class="mono-dim" style="color:#f3e8d2;">${escapeHtml(ws.district.toUpperCase())}</span>
          <span class="mono-dim">${escapeHtml(formatGameDate(ws, { shortWeekday: false, includeTime: false }))}</span>
        </div>
        <div>
          <div class="device-hero-clock">${escapeHtml(ws.time_24h)}</div>
          <div class="device-hero-meta">
            <span class="muted" style="font-size:0.78rem;margin:0;">${escapeHtml(getCityTimeVibe(ws.time_24h))}</span>
            <strong class="mono" style="color:var(--accent-3,var(--champagne));font-size:0.84rem;">${ws.credits.toLocaleString("en-US")} Cr</strong>
          </div>
        </div>
      </div>

      <div class="device-weather-strip">
        <div class="device-weather-info">
          <span class="device-weather-label">${escapeHtml(wx.label)}</span>
          <span class="device-weather-sub">${escapeHtml(cal.seasonLabel)} · ${escapeHtml(ws.district)}</span>
        </div>
        <button type="button" class="chip-btn" data-open-news="true">Dự báo ngày mai</button>
      </div>

      <div class="device-app-grid">
        <button type="button" class="device-app-tile" data-go-tab="5d">
          <span class="device-app-icon">◈</span>
          <span class="device-app-name">Liên hệ</span>
          <span class="device-app-sub">${metCast.length ? `${metCast.length} người đã quen` : "Chưa chạm mặt ai"}</span>
          ${
            metCast.length
              ? `<span class="device-mini-avatars">${metCast
                  .slice(0, 4)
                  .map((c) => `<img src="${CHAR_IMAGES[c.id].portrait}" alt="" aria-hidden="true" />`)
                  .join("")}</span>`
              : ""
          }
        </button>

        <button type="button" class="device-app-tile" data-go-tab="cases">
          <span class="device-app-icon">✎</span>
          <span class="device-app-name">Sổ ghi chép</span>
          <span class="device-app-sub">${caseCount ? `${caseCount} sự vụ đang theo` : "Trang giấy trống"}</span>
          <span class="device-mini-thermo" aria-hidden="true"><span style="width:${heatPct}%"></span></span>
        </button>

        <button type="button" class="device-app-tile" data-open-news="true">
          <span class="device-app-icon">◉${hasNewsUnread ? ' <span class="hud-unread-dot" style="display:inline-block;vertical-align:middle;"></span>' : ""}</span>
          <span class="device-app-name">Bản tin đêm</span>
          <span class="device-app-sub">${hasNewsUnread ? "Có tin mới phát" : "Nocturne Pulse"}</span>
        </button>

        <button type="button" class="device-app-tile" data-go-tab="map">
          <span class="device-app-icon">◎</span>
          <span class="device-app-name">Bản đồ</span>
          <span class="device-app-sub">Đã ghé ${visitedCount} địa điểm</span>
        </button>

        <button type="button" class="device-app-tile is-wide" data-go-tab="mc">
          <div class="row-gap" style="justify-content:space-between;width:100%;">
            <span class="device-app-icon">▣</span>
            <span class="mono-dim">${escapeHtml(l.mc_profile.neural_link_status)}</span>
          </div>
          <span class="device-app-name">Ví &amp; Thẻ Công Dân</span>
          <span class="device-app-sub">${escapeHtml(l.mc_profile.name)} · ${(l.world_state.inventory || []).length} vật phẩm mang theo</span>
        </button>
      </div>`;

    wrap.querySelectorAll("[data-go-tab]").forEach((btn) => {
      btn.onclick = () => {
        appState.activeHudTab = btn.dataset.goTab;
        renderHud();
      };
    });
    wrap.querySelectorAll("[data-open-news]").forEach((btn) => {
      btn.addEventListener("click", openNewsModal);
    });
    return;
  }

  if (appState.activeHudTab === "5d") {
    const metCast = CORE_CAST.filter((c) => l.relationships_5d?.[c.id]?.met_in_game);
    if (!metCast.length) {
      wrap.innerHTML = `
        <div class="hud-empty-state">
          Chưa có gương mặt quen nào trong sổ tay.<br />
          Thành phố rộng lớn này sẽ tự đưa họ đi ngang qua đời bạn.
        </div>`;
      return;
    }

    wrap.innerHTML = metCast
      .map((c) => {
        const rel = l.relationships_5d[c.id];
        const a = rel.anchors || {};
        const imgs = CHAR_IMAGES[c.id];
        const unlocked04 = rel.intimate_archive_unlocked || (Number(a.EC) || 0) >= 2.5;
        const { tag, note } = getNpcImpression(c.id, rel);
        return `
          <div class="hud-box">
            <div class="hud-char-head">
              <img class="hud-char-avatar" src="${imgs.portrait}" alt="${escapeHtml(c.name)}" />
              <div style="min-width:0;flex:1;">
                <div class="row-gap" style="justify-content:space-between;flex-wrap:wrap;">
                  <strong style="color:${c.color}">${escapeHtml(c.name)}</strong>
                  <span class="tag">${escapeHtml(rel.active_pronoun_pair)}</span>
                </div>
                <div class="muted" style="font-size:0.76rem;margin-top:0.2rem;">${escapeHtml(c.role)}</div>
              </div>
            </div>
            <span class="hud-nickname">${escapeHtml(tag)}</span>
            <p class="hud-impression">“${escapeHtml(note)}”</p>
            ${(() => {
              const isZeroNoSignal = l.world_state?.district === "Zero District";
              return `<button type="button" class="hud-call-btn${isZeroNoSignal ? " is-no-signal" : ""}" data-call-npc="${c.id}">${isZeroNoSignal ? "📵 Mất sóng (Zero District)" : `📞 Gọi ${escapeHtml(c.name.split(" ")[0])}`}</button>`;
            })()}
            ${
              unlocked04
                ? `<button type="button" class="hud-polaroid-btn" data-open-intimate="${c.id}">
                     <img src="${imgs.intimate}" alt="" aria-hidden="true" />
                     <span>Khoảnh khắc lưu giữ<br /><span class="mono-dim">Chạm để xem</span></span>
                   </button>`
                : ""
            }
          </div>`;
      })
      .join("")
      + (() => {
        const logs = ensureCommLink(l);
        if (!logs.length) return "";
        const rows = logs
          .map((rec) => {
            const trHtml = (rec.transcript || []).length
              ? `<details class="hud-call-transcript-toggle"><summary>Xem lại đoạn thoại (${rec.transcript.length} câu)</summary><div class="hud-call-row-transcript">${rec.transcript
                  .map((t) => `<div><strong>${t.role === "user" ? "Bạn" : escapeHtml(rec.npc_name.split(" ")[0])}:</strong> ${escapeHtml(t.text)}</div>`)
                  .join("")}</div></details>`
              : "";
            const statusLbl = rec.status === "missed" ? "Nhỡ" : formatCallDuration(rec.duration_sec);
            return `<div class="hud-call-row">
              <div class="hud-call-row-head"><strong>${escapeHtml(rec.npc_name)}</strong><span class="mono-dim">${escapeHtml(rec.started_at)} · ${escapeHtml(statusLbl)}</span></div>
              ${rec.summary ? `<div class="muted" style="margin-top:0.16rem;">${escapeHtml(rec.summary)}</div>` : ""}
              ${trHtml}
            </div>`;
          })
          .join("");
        return `<details class="hud-box hud-call-history"><summary>Nhật ký cuộc gọi (${logs.length})</summary>${rows}</details>`;
      })();

    wrap.querySelectorAll("[data-call-npc]").forEach((btn) => {
      btn.onclick = () => initiateCommLinkCall(btn.dataset.callNpc);
    });
    wrap.querySelectorAll("[data-open-intimate]").forEach((btn) => {
      btn.onclick = () => {
        const id = btn.dataset.openIntimate;
        const c = CORE_CAST.find((x) => x.id === id);
        openLightbox(CHAR_IMAGES[id].intimate, `${c?.name || ""} — Khoảnh khắc lưu giữ`, true);
      };
    });
    return;
  }

  if (appState.activeHudTab === "cases") {
    const inv = l.investigation_state || {
      heat_points: { ardent: 0, bdc: 0, underworld: 0, fco: 0 },
      heat_levels: { ardent: 0, bdc: 0, underworld: 0, fco: 0 },
      active_cases: [],
    };
    const heatSummary = computeHeatSummary(inv);
    const heatPct = heatSummary.percent;
    const tension = heatSummary.tension;
    const verified = l.epistemic_ledger?.verified_evidence || [];
    const clues = l.epistemic_ledger?.unverified_clues || [];

    wrap.innerHTML = `
      <div class="hud-box heat-signal-box" data-tension="${tension}">
        <div class="heat-thermo-head">
          <h4>Nhiệt độ truy vết</h4>
          <span class="thermo-dot" aria-hidden="true"></span>
        </div>
        <div class="heat-thermo-track" role="progressbar" aria-label="Mức độ bị để mắt" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${heatPct}">
          <div class="heat-thermo-fill" style="width:${heatPct}%"></div>
        </div>
        <div class="heat-status-note">${escapeHtml(heatSummary.statusLine)}</div>
      </div>
      <div class="hud-box">
        <h4>Sự vụ đang theo</h4>
        ${
          inv.active_cases.length
            ? inv.active_cases
                .map(
                  (cs) => `
                  <div style="border-top:1px solid var(--border);padding-top:0.45rem;">
                    <div class="row-gap" style="justify-content:space-between;">
                      <strong style="font-size:0.84rem">${escapeHtml(cs.title)}</strong>
                      <span class="tag tag-accent">${escapeHtml(cs.status)}</span>
                    </div>
                    <div class="chip-row">${(cs.evidence_tags || []).map((t) => `<span class="tag">${escapeHtml(t)}</span>`).join("")}</div>
                    <p class="muted" style="font-size:0.78rem">${escapeHtml(cs.summary)}</p>
                  </div>`,
                )
                .join("")
            : '<div class="hud-empty-state">Chưa có sự vụ nào được ghim.</div>'
        }
      </div>
      <div class="hud-box">
        <h4>Ghi chép &amp; Manh mối</h4>
        ${
          verified.length || clues.length
            ? `${
                verified.length
                  ? `<div class="mono-dim">Đã kiểm chứng</div><ul class="list-tight">${verified.map((e) => `<li>${escapeHtml(e)}</li>`).join("")}</ul>`
                  : ""
              }${
                clues.length
                  ? `<div class="mono-dim" style="${verified.length ? "margin-top:0.4rem;" : ""}">Ghi nháp</div><ul class="list-tight">${clues.map((e) => `<li>${escapeHtml(e)}</li>`).join("")}</ul>`
                  : ""
              }`
            : '<span class="muted" style="font-size:0.8rem;">Trang giấy vẫn còn trắng.</span>'
        }
      </div>
      <div class="hud-box">
        <h4>Ký ức ghim (AI luôn nhớ · ${Math.min(5, (ensureMemoryLayers(l)?.pinned_notes || []).length)}/5)</h4>
        ${(() => {
          const notes = ensureMemoryLayers(l)?.pinned_notes || [];
          return notes.length
            ? `<ul class="pinned-notes-list">${notes
                .map(
                  (n, i) =>
                    `<li class="pinned-note-item"><span>${escapeHtml(n)}</span><button type="button" class="pinned-note-del" data-del-pin="${i}" aria-label="Xóa ghi nhớ">✕</button></li>`,
                )
                .join("")}</ul>`
            : '<p class="muted" style="font-size:0.78rem;margin:0 0 0.45rem;">Ghim lời hứa, biệt danh hoặc chi tiết riêng để AI không bao giờ quên.</p>';
        })()}
        <form id="pinnedNoteForm" class="pinned-note-form">
          <input id="pinnedNoteInput" type="text" maxlength="160" placeholder="VD: Đã hứa gặp Adrian lúc nửa đêm..." ${
            (ensureMemoryLayers(l)?.pinned_notes || []).length >= 5 ? "disabled" : ""
          } />
          <button type="submit" class="chip-btn" ${
            (ensureMemoryLayers(l)?.pinned_notes || []).length >= 5 ? "disabled" : ""
          }>Ghim</button>
        </form>
      </div>`;

    wrap.querySelectorAll("[data-del-pin]").forEach((btn) => {
      btn.onclick = async () => {
        const ml = ensureMemoryLayers(l);
        if (!ml) return;
        const idx = Number(btn.dataset.delPin);
        if (idx >= 0 && idx < ml.pinned_notes.length) {
          ml.pinned_notes.splice(idx, 1);
          await vault.persist();
          renderHud();
        }
      };
    });
    const pinForm = wrap.querySelector("#pinnedNoteForm");
    if (pinForm) {
      pinForm.onsubmit = async (e) => {
        e.preventDefault();
        const ml = ensureMemoryLayers(l);
        const inp = wrap.querySelector("#pinnedNoteInput");
        const val = String(inp?.value || "").trim().slice(0, 160);
        if (!ml || !val) return;
        if (ml.pinned_notes.length >= 5) {
          toast("Tối đa 5 ký ức ghim mỗi hồ sơ.", "info");
          return;
        }
        ml.pinned_notes.push(val);
        await vault.persist();
        renderHud();
        toast("Đã ghim ký ức cho AI.", "ok");
      };
    }
    return;
  }

  if (appState.activeHudTab === "map") {
    const allLocs = parseAtlasLocations(appState.currentPack);
    const locs = allLocs.filter((x) => isLocationVisibleOnMap(x.id, l, slot));
    const hiddenCount = Math.max(0, allLocs.length - locs.length);
    const filtered =
      appState.mapDistrictFilter === "ALL"
        ? locs
        : locs.filter((x) => x.district === appState.mapDistrictFilter);
    const visited = new Set(Array.isArray(slot.visitedLocations) ? slot.visitedLocations : [l.world_state.location_id]);
    const timeVibe = getCityTimeVibe(l.world_state.time_24h);

    wrap.innerHTML = `
      <div class="hud-box">
        <h4>Nocturne Hidden Atlas 2189</h4>
        <img id="hudAtlasThumb" class="hud-map-thumb" src="./assets/images/maps/nocturne_atlas_map.webp" alt="Nocturne Hidden Atlas" />
        <div class="mono-dim">Bấm vào bản đồ để phóng to toàn màn hình.</div>
      </div>
      <div class="hud-box">
        <h4>Nhịp thành phố</h4>
        <span class="map-time-pill">${escapeHtml(l.world_state.time_24h)} · ${escapeHtml(timeVibe)}</span>
        <div class="map-district-strip">
          <button type="button" class="map-district-card is-all ${appState.mapDistrictFilter === "ALL" ? "active" : ""}" data-filter-district="ALL">
            <span>Tất cả đặc khu (${locs.length} điểm)</span>
          </button>
          ${DISTRICT_SHOWCASE.map(
            (d) => `
            <button type="button" class="map-district-card ${appState.mapDistrictFilter === d.id ? "active" : ""}" data-filter-district="${escapeHtml(d.id)}" style="background-image:url('${d.image}')">
              <span>${escapeHtml(d.id)}</span>
            </button>`,
          ).join("")}
        </div>
        <div class="mono-dim">Hiện tại: ${escapeHtml(getLocationLabel(appState.currentPack, l.world_state.location_id))}</div>
      </div>
      <div class="hud-box">
        <h4>Địa điểm</h4>
        ${filtered
          .slice(0, 14)
          .map((loc) => {
            const isVisited = visited.has(loc.id);
            const acc = evaluateLocationAccess(loc.id, l, slot);
            const badgeTone =
              acc.status === "blocked_link" || acc.status === "blocked_zone" || acc.status === "blocked_clearance" || acc.status === "locked"
                ? "is-blocked"
                : acc.status === "restricted" || acc.status === "hidden"
                  ? "is-restricted"
                  : acc.status === "pass_required" || acc.status === "requires_booth"
                    ? "is-pass"
                    : "is-granted";
            return `
              <div style="border-top:1px solid var(--border);padding-top:0.42rem;">
                <div class="row-gap" style="justify-content:space-between;align-items:flex-start;">
                  <strong style="font-size:0.8rem">${escapeHtml(loc.id)} · ${escapeHtml(loc.name)}${isVisited ? '<span class="loc-visited-badge">Đã ghé</span>' : ""}${acc.badge ? `<span class="loc-access-badge ${badgeTone}">${escapeHtml(acc.badge)}</span>` : ""}</strong>
                  <button type="button" class="chip-btn" data-travel-loc="${escapeHtml(loc.id)}" data-travel-name="${escapeHtml(loc.name)}" data-travel-prompt="${escapeHtml(acc.travelPrompt)}">${escapeHtml(acc.buttonLabel)}</button>
                </div>
                <div class="muted" style="font-size:0.75rem">${escapeHtml(loc.role_hours)}</div>
                ${acc.reason ? `<div class="loc-access-hint">${escapeHtml(acc.reason)}</div>` : ""}
              </div>`;
          })
          .join("")}
        ${hiddenCount > 0 ? `<div class="map-fog-note">Còn ${hiddenCount} khu vực ẩn/hạn chế chưa lộ diện trên bản đồ dân sự.</div>` : ""}
      </div>`;

    $("#hudAtlasThumb").onclick = () =>
      openLightbox(
        "./assets/images/maps/nocturne_atlas_map.webp",
        "Nocturne Hidden Atlas 2189 — Toàn cảnh quần đảo 5 đặc khu",
        false,
      );
    wrap.querySelectorAll("[data-filter-district]").forEach((btn) => {
      btn.onclick = () => {
        appState.mapDistrictFilter = btn.dataset.filterDistrict;
        renderHud();
      };
    });
    wrap.querySelectorAll("[data-travel-loc]").forEach((btn) => {
      btn.onclick = () => {
        const inp = $("#chatInput");
        const promptText =
          btn.dataset.travelPrompt ||
          `*Mình di chuyển tới ${btn.dataset.travelName} (${btn.dataset.travelLoc}).*`;
        inp.value = promptText.includes(btn.dataset.travelName || "")
          ? promptText
          : promptText.replace(
              btn.dataset.travelLoc,
              `${btn.dataset.travelName} (${btn.dataset.travelLoc})`,
            );
        autoGrowTextarea(inp, 180);
        inp.focus();
        if (window.innerWidth <= 960) setHudOpen(false);
      };
    });
    return;
  }

  const mc = l.mc_profile;
  const mcCardData = buildCardDataFromLedger(l, slot.mcAvatar || null);
  const isUnlinked = mc.neural_link_status === "Unlinked";
  const inventory = Array.isArray(l.world_state.inventory) ? l.world_state.inventory : [];

  wrap.innerHTML = `
    <div id="hudMcIdMount">${renderCitizenIdCardHtml(mcCardData, { compact: true })}</div>
    <div class="row-gap" style="margin-top:-0.25rem;">
      <button type="button" id="btnHudZoomId" class="btn btn-secondary btn-sm flex-1">Phóng to thẻ ID</button>
      <button type="button" id="btnHudChangeAvatar" class="btn btn-ghost btn-sm flex-1">Đổi ảnh thẻ</button>
      <input id="hudMcAvatarInput" type="file" accept="image/*" class="hidden" />
    </div>
    <div class="wallet-balance-card">
      <div>
        <div class="mono-dim">${isUnlinked ? "TIỀN MẶT / THẺ VẬT LÝ" : "VÍ CREDITS LIÊN KẾT"}</div>
        <div class="wallet-balance-val">${l.world_state.credits.toLocaleString("en-US")} Cr</div>
      </div>
      <span class="tag">${escapeHtml(l.world_state.district)}</span>
    </div>
    <div class="hud-box">
      <h4>Hồ sơ công dân</h4>
      <div><strong>${escapeHtml(mc.name)}</strong> · ${mc.age}t</div>
      <div class="mono-dim">${escapeHtml(mc.gender_identity)} · Xưng hô: ${escapeHtml(mc.pronouns_public)}</div>
      <div class="muted" style="font-size:0.8rem">${escapeHtml(mc.occupation)}</div>
      <div class="mono-dim">Link: ${escapeHtml(mc.neural_link_status)}${!isUnlinked ? ` · ${escapeHtml(getNeuralLoadFeeling(l.world_state.neural_load))}` : ""}</div>
      ${
        mc.identifying_marks
          ? `<div style="margin-top:0.32rem;font-size:0.78rem;"><strong>BIO-MARK:</strong> ${escapeHtml(mc.identifying_marks)} <span class="mono-dim">${mc.neural_link_status === "Standard" ? "(Mặt sau thẻ)" : "(Không ghi trên thẻ)"}</span></div>`
          : ""
      }
      ${
        mc.appearance_notes
          ? `<details class="hud-details"><summary>Ngoại hình chi tiết</summary><p class="hud-preline">${escapeHtml(mc.appearance_notes)}</p></details>`
          : ""
      }
      ${
        mc.personality_notes
          ? `<details class="hud-details"><summary>Tính cách &amp; thói quen</summary><p class="hud-preline">${escapeHtml(mc.personality_notes)}</p></details>`
          : ""
      }
      ${
        mc.custom_tech?.name || mc.custom_tech?.description
          ? `<details class="hud-details"><summary>Trang bị tự chế: ${escapeHtml(mc.custom_tech.name || "Tự chế")}</summary><p class="hud-preline">${escapeHtml(mc.custom_tech.description || "")}${mc.custom_tech.limitation ? `\nGiới hạn: ${escapeHtml(mc.custom_tech.limitation)}` : "\nGiới hạn: (Chưa rõ)"}</p></details>`
          : ""
      }
    </div>
    <div class="hud-box">
      <h4>Vật phẩm mang theo</h4>
      ${
        inventory.length
          ? `<div class="inventory-list">${inventory
              .map((i) => `<button type="button" class="inventory-chip" data-use-item="${escapeHtml(i)}" title="Bấm để lấy ra xem xét">${escapeHtml(i)}</button>`)
              .join("")}</div>`
          : '<span class="muted" style="font-size:0.8rem;">Không mang theo vật phẩm nào.</span>'
      }
    </div>`;

  attachCitizenIdInteractions($("#hudMcIdMount"));
  $("#btnHudZoomId").onclick = () =>
    openIdCardModal(mcCardData, { title: `Thẻ Công Dân — ${mc.name}`, sandbox: false });
  $("#btnHudChangeAvatar").onclick = () => $("#hudMcAvatarInput").click();
  $("#hudMcAvatarInput").onchange = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    try {
      slot.mcAvatar = await compressAvatarFile(file);
      await vault.persist();
      renderHud();
      toast("Đã cập nhật ảnh thẻ công dân.", "ok");
    } catch (err) {
      toast(err.message, "err");
    }
  };
  wrap.querySelectorAll("[data-use-item]").forEach((btn) => {
    btn.onclick = () => {
      const inp = $("#chatInput");
      inp.value = `*Mình lấy ${btn.dataset.useItem} ra xem xét.*`;
      autoGrowTextarea(inp, 180);
      inp.focus();
      if (window.innerWidth <= 960) setHudOpen(false);
    };
  });
}

function renderSingleMessageHtml(slot, m, idx) {
  const isUser = m.role === "user";
  const label = isUser ? escapeHtml(slot.ledger.mc_profile.name) : "NOCTURNE GM";
  const warn = m.parseWarning ? `<div class="msg-warning">⚠ ${escapeHtml(m.parseWarning)}</div>` : "";
  const isPending = !isUser && !m.text && (m.pending || (appState.isStreaming && idx === slot.messages.length - 1));
  const bodyHtml = isPending
    ? renderTypingIndicatorHtml("Nocturne GM đang viết")
    : formatNarrativeHtml(m.text);
  const deltasHtml = !isUser && Array.isArray(m.deltaSummary) && m.deltaSummary.length
    ? `<div class="msg-deltas">${m.deltaSummary
        .map((p) => `<span class="delta-pill ${escapeHtml(p.tone || "neutral")}">${escapeHtml(p.label)}</span>`)
        .join("")}</div>`
    : "";
  const actions = [];
  if (!isPending && m.text) {
    actions.push(`<button type="button" class="chip-btn" data-copy-msg="${idx}">⧉ Sao chép</button>`);
  }
  if (isUser && m.ledgerSnapshot) {
    actions.push(`<button type="button" class="chip-btn" data-edit-msg="${idx}">✎ Sửa &amp; chạy lại</button>`);
    actions.push(`<button type="button" class="chip-btn" data-rewind-msg="${idx}">⏪ Quay lui về trước lượt này</button>`);
  } else if (!isUser && idx > 0 && idx === slot.messages.length - 1 && !m.pending) {
    actions.push(`<button type="button" class="chip-btn" data-reroll-last="true">↻ Tạo lại (Reroll)</button>`);
  }
  const dividerHtml = m.sceneBreak
    ? `<div class="scene-divider" role="separator">
         <span class="scene-divider-line" aria-hidden="true"></span>
         <span class="scene-divider-pill">
           <span class="scene-divider-loc">${escapeHtml(m.sceneBreak.district)} · ${escapeHtml(m.sceneBreak.locationLabel)}</span>
           <span class="scene-divider-time">${escapeHtml(m.sceneBreak.time)}</span>
         </span>
         <span class="scene-divider-line" aria-hidden="true"></span>
       </div>`
    : "";
  return `${dividerHtml}
    <article class="msg ${isUser ? "msg-user" : "msg-model"}" data-msg-idx="${idx}">
      <div class="msg-meta"><span>${label}</span><span>#${idx + 1}</span></div>
      <div class="msg-body">${bodyHtml}</div>
      ${deltasHtml}
      ${warn}
      ${actions.length ? `<div class="msg-actions">${actions.join("")}</div>` : ""}
    </article>`;
}

function bindMessageRowEvents(rootEl, slot) {
  if (!rootEl) return;
  rootEl.querySelectorAll("[data-copy-msg]").forEach((btn) => {
    if (btn.dataset.bound === "1") return;
    btn.dataset.bound = "1";
    btn.onclick = async () => {
      const m = slot.messages[Number(btn.dataset.copyMsg)];
      if (!m?.text) return;
      try {
        await navigator.clipboard.writeText(m.text);
        toast("Đã sao chép nội dung tin nhắn.", "ok");
      } catch {
        toast("Không truy cập được clipboard.", "err");
      }
    };
  });
  rootEl.querySelectorAll("[data-edit-msg]").forEach((btn) => {
    if (btn.dataset.bound === "1") return;
    btn.dataset.bound = "1";
    btn.onclick = () => handleEditAndReplay(Number(btn.dataset.editMsg));
  });
  rootEl.querySelectorAll("[data-rewind-msg]").forEach((btn) => {
    if (btn.dataset.bound === "1") return;
    btn.dataset.bound = "1";
    btn.onclick = () => handleRewind(Number(btn.dataset.rewindMsg));
  });
  const rerollBtn = rootEl.querySelector("[data-reroll-last]");
  if (rerollBtn && rerollBtn.dataset.bound !== "1") {
    rerollBtn.dataset.bound = "1";
    rerollBtn.onclick = handleRerollLast;
  }
}

function renderChatLog({ forceScroll = false, scrollToTop = false } = {}) {
  const slot = getActiveSlot();
  if (!slot) return;
  const log = $("#chatLog");
  const shouldStick = forceScroll || isNearBottom(log);
  const total = slot.messages.length;
  const visibleLimit = Math.max(20, appState.chatVisibleLimit || 40);
  const startIdx = Math.max(0, total - visibleLimit);

  const loadMoreHtml = startIdx > 0
    ? `<div class="chat-load-more-wrap"><button id="btnLoadMoreMsgs" type="button" class="chat-load-more-btn">↑ Xem thêm ${Math.min(40, startIdx)} tin cũ hơn (còn ${startIdx} tin)</button></div>`
    : "";

  const rowsHtml = slot.messages
    .slice(startIdx)
    .map((m, relIdx) => renderSingleMessageHtml(slot, m, startIdx + relIdx))
    .join("");

  log.innerHTML = loadMoreHtml + rowsHtml;

  const loadMoreBtn = log.querySelector("#btnLoadMoreMsgs");
  if (loadMoreBtn) {
    loadMoreBtn.onclick = () => {
      const prevScrollH = log.scrollHeight;
      const prevScrollTop = log.scrollTop;
      appState.chatVisibleLimit = visibleLimit + 40;
      renderChatLog({ forceScroll: false });
      const nextScrollH = log.scrollHeight;
      log.scrollTop = prevScrollTop + Math.max(0, nextScrollH - prevScrollH);
    };
  }

  bindMessageRowEvents(log, slot);

  if (scrollToTop) {
    log.scrollTop = 0;
  } else if (shouldStick) {
    log.scrollTop = log.scrollHeight;
  }
  syncScrollBottomBtn();
}

function mergeFallbackDelta(finDelta, userText, proseText, prevLedger) {
  const merged = finDelta && typeof finDelta === "object" ? deepClone(finDelta) : {};
  const wp = merged.world_patch && typeof merged.world_patch === "object" ? { ...merged.world_patch } : {};
  const rps = merged.relationship_patches && typeof merged.relationship_patches === "object"
    ? { ...merged.relationship_patches }
    : {};
  let changed = false;

  const userStr = String(userText || "");
  const proseStr = String(proseText || "");
  const proseLower = proseStr.toLowerCase();

  // 1. Đồng bộ mã địa điểm / đặc khu nếu người chơi gửi lệnh di chuyển rõ ràng mà model quên delta
  const locMatch = userStr.match(/\b((?:SUB-)?(?:AUR|MID|UND|ZRO|ETH)-\d{2})\b/i);
  if (!wp.location_id && locMatch) {
    const code = locMatch[1].toUpperCase();
    const targetDist = inferDistrictFromLocationId(code);
    if (
      targetDist &&
      (proseStr.toUpperCase().includes(code) || proseLower.includes(targetDist.toLowerCase()))
    ) {
      wp.location_id = code;
      if (!wp.district) wp.district = targetDist;
      changed = true;
    }
  }
  if (!wp.district && wp.location_id) {
    const inferred = inferDistrictFromLocationId(wp.location_id);
    if (inferred) {
      wp.district = inferred;
      changed = true;
    }
  } else if (!wp.district) {
    const userLower = userStr.toLowerCase();
    const candidates = ["Aurelia", "Midtown", "Underline", "Zero District", "The Ether"];
    const moveCue = /(di chuyển|đi tới|đến|sang|xuống|lên|ghé|bước vào|rời sang)/.test(userLower);
    if (moveCue) {
      for (const d of candidates) {
        const dl = d.toLowerCase();
        if (userLower.includes(dl) && proseLower.includes(dl) && d !== prevLedger?.world_state?.district) {
          wp.district = d;
          changed = true;
          break;
        }
      }
    }
  }

  // 2. Đồng bộ thời tiết nếu văn xuôi khẳng định rõ ràng trời mưa/tạnh (bỏ qua câu phủ định)
  if (!wp.weather && proseStr) {
    const hasNegatedRain = /(không|chẳng|chưa|hết|tạnh|dứt)\s+(?:còn\s+|có\s+)?mưa/.test(proseLower);
    const hasDryCue = /(mưa đã tạnh|trời tạnh|dứt mưa|tạnh hẳn|trời quang đãng|không khí khô ráo|đêm quang)/.test(proseLower);
    const hasRainCue = /(mưa axit|cơn mưa|trời đổ mưa|mưa rả rích|mưa nặng hạt|hạt mưa rơi|màn mưa|làn mưa|trời mưa)/.test(proseLower);
    if (hasDryCue) {
      wp.weather = "dry";
      changed = true;
    } else if (hasRainCue && !hasNegatedRain) {
      wp.weather = "rain";
      changed = true;
    }
  }

  // 3. Nếu model hoàn toàn bỏ sót khối delta, tự nhận diện nam chính xuất hiện trực tiếp trong cảnh
  if (!finDelta) {
    const seen = [];
    for (const c of CORE_CAST) {
      const shortName = c.name.split(" ")[0];
      const nameRe = new RegExp(`\\b${shortName}\\b`, "i");
      if (nameRe.test(proseStr)) {
        seen.push(c.id);
        if (!prevLedger?.relationships_5d?.[c.id]?.met_in_game && !rps[c.id]) {
          rps[c.id] = { met_in_game: true };
          changed = true;
        }
      }
    }
    if (seen.length && !Array.isArray(wp.active_characters_in_scene)) {
      wp.active_characters_in_scene = seen.slice(0, 2);
      changed = true;
    }
  }

  if (Object.keys(wp).length) merged.world_patch = wp;
  if (Object.keys(rps).length) merged.relationship_patches = rps;
  if (!finDelta && !changed) return null;
  return merged;
}

async function sendNarrativeTurn(userText, options = {}) {
  const slot = getActiveSlot();
  if (!slot || appState.isStreaming) return;
  if (callEngine.isActive()) {
    toast("Hãy cúp cuộc gọi Comm-Link trước khi tiếp tục khung truyện chính.", "info");
    return;
  }
  const trimmed = String(userText || "").trim();
  if (!trimmed) return;

  if (!vault.data.apiKey) {
    toast("Bạn chưa nhập Gemini API Key (BYOK). Mở nút ⚙ Cài đặt để thêm khóa cá nhân trước khi trò chuyện.", "err");
    $("#settingsModal").classList.remove("hidden");
    return;
  }

  if (options.clearInput) {
    const inp = $("#chatInput");
    inp.value = "";
    autoGrowTextarea(inp, 180);
  }

  const rawSelectedModel = $("#modelSelect").value || vault.data.prefs.defaultModel || DEFAULT_FAST_MODEL;
  const model = isLiveAvailableModel(rawSelectedModel) ? rawSelectedModel : migrateModelId(rawSelectedModel);
  const snapshotBefore = deepClone(slot.ledger);

  const logEl = $("#chatLog");
  const hadMessages = Boolean(logEl && logEl.querySelector(".msg"));
  let pushedUserIdx = -1;
  if (!options.skipPushUser) {
    slot.messages.push({
      id: `USR-${Date.now()}`,
      role: "user",
      text: trimmed,
      ledgerSnapshot: snapshotBefore,
    });
    pushedUserIdx = slot.messages.length - 1;
  }

  const aiMsg = {
    id: `GM-${Date.now()}`,
    role: "model",
    text: "",
    pending: true,
    ledgerSnapshot: snapshotBefore,
    parseWarning: null,
  };
  slot.messages.push(aiMsg);
  const aiIdx = slot.messages.length - 1;

  if (hadMessages && logEl) {
    let appendHtml = "";
    if (pushedUserIdx >= 0) {
      appendHtml += renderSingleMessageHtml(slot, slot.messages[pushedUserIdx], pushedUserIdx);
    }
    appendHtml += renderSingleMessageHtml(slot, aiMsg, aiIdx);
    logEl.insertAdjacentHTML("beforeend", appendHtml);
    bindMessageRowEvents(logEl, slot);
    logEl.scrollTop = logEl.scrollHeight;
    syncScrollBottomBtn();
  } else {
    renderChatLog({ forceScroll: true });
  }

  const lastBodyEl = logEl.querySelector(".msg:last-child .msg-body");
  let filter = createDeltaStreamFilter();
  let activeModel = model;
  appState.isStreaming = true;
  appState.abortCtrl = new AbortController();
  $("#btnSend").classList.add("hidden");
  $("#btnStopStream").classList.remove("hidden");
  $("#activeModelStatus").textContent = `Đang viết (${activeModel})...`;

  try {
    const pack = await ensureActPack(slot.ledger.world_state.act_mode || "ACT_1");
    const contextSlot = { ...slot, messages: slot.messages.slice(0, -2) };
    const requestBody = compileGmRequest(pack, contextSlot, trimmed, options);
    let visibleSoFar = "";
    const streamUpdater = createStreamDomUpdater(() => {
      if (!lastBodyEl) return;
      const shouldStick = isNearBottom(logEl);
      lastBodyEl.innerHTML = formatNarrativeHtml(visibleSoFar);
      if (shouldStick) {
        logEl.scrollTop = logEl.scrollHeight;
      }
      syncScrollBottomBtn();
    }, 60);

    let streamFinishReason = null;
    for (let attempt = 0; attempt < 2; attempt += 1) {
      filter = createDeltaStreamFilter();
      visibleSoFar = "";
      streamFinishReason = null;
      aiMsg.text = "";
      aiMsg.pending = true;
      $("#activeModelStatus").textContent = `Đang viết (${activeModel})...`;

      try {
        const res = await streamGemini({
          apiKey: vault.data.apiKey,
          model: activeModel,
          requestBody,
          signal: appState.abortCtrl.signal,
          maxOutputTokens: 8192,
          thinkingBudget: 1024,
          skipMigration: isLiveAvailableModel(activeModel),
          onChunk: (chunk) => {
            const clean = filter.push(chunk);
            if (clean) {
              visibleSoFar += clean;
              aiMsg.text = visibleSoFar;
              aiMsg.pending = false;
              streamUpdater.schedule();
            }
          },
        });
        streamFinishReason = res?.finishReason || null;
        streamUpdater.flush();
        break;
      } catch (streamErr) {
        if (streamErr?.status === 404 && attempt === 0) {
          const fallbackModel = await resolveFallbackModelOn404(activeModel);
          if (fallbackModel) {
            activeModel = fallbackModel;
            if (lastBodyEl) lastBodyEl.innerHTML = renderTypingIndicatorHtml("Đang chuyển model khả dụng");
            toast(`Model trước không khả dụng với Key này — tự động chuyển sang ${fallbackModel}.`, "info");
            continue;
          }
        }
        throw streamErr;
      }
    }

    const fin = filter.finalize();
    aiMsg.text = fin.prose || visibleSoFar;
    aiMsg.pending = false;
    aiMsg.parseWarning = fin.parseWarning;
    if (!aiMsg.parseWarning) {
      if (streamFinishReason === "MAX_TOKENS") {
        aiMsg.parseWarning = 'Phản hồi chạm trần độ dài (MAX_TOKENS) nên bị ngắt giữa chừng — hãy bấm "Tạo lại (Reroll)" để AI viết trọn vẹn.';
      } else if (["SAFETY", "RECITATION", "PROHIBITED_CONTENT"].includes(streamFinishReason)) {
        aiMsg.parseWarning = `Phản hồi bị bộ lọc Gemini dừng giữa chừng (${streamFinishReason}) — bạn có thể bấm "Tạo lại (Reroll)".`;
      }
    }

    const effectiveDelta = mergeFallbackDelta(fin.delta, trimmed, aiMsg.text, snapshotBefore);
    const updatedLedger = applyLedgerDelta(snapshotBefore, effectiveDelta, { userText: trimmed });
    slot.ledger = updatedLedger;
    aiMsg.ledgerSnapshot = deepClone(updatedLedger);
    aiMsg.deltaSummary = buildTurnDeltaSummary(snapshotBefore, updatedLedger);

    const bWs = snapshotBefore.world_state || {};
    const aWs = updatedLedger.world_state || {};
    if (
      bWs.district !== aWs.district ||
      bWs.location_id !== aWs.location_id ||
      bWs.week !== aWs.week ||
      bWs.day !== aWs.day
    ) {
      aiMsg.sceneBreak = {
        district: aWs.district,
        locationLabel: getLocationLabel(appState.currentPack, aWs.location_id),
        time: formatGameDate(aWs, { shortWeekday: true, includeTime: true }),
      };
    }

    // Ghi nhận địa điểm đã ghé & lưu kho tin đô thị
    slot.visitedLocations = Array.isArray(slot.visitedLocations) ? slot.visitedLocations : [];
    const locId = updatedLedger.world_state.location_id;
    if (locId && !slot.visitedLocations.includes(locId)) {
      slot.visitedLocations.push(locId);
    }
    const newTicker = (updatedLedger.world_state.world_ticker || "").trim();
    if (newTicker) {
      slot.tickerArchive = Array.isArray(slot.tickerArchive) ? slot.tickerArchive : [];
      if (slot.tickerArchive[0]?.text !== newTicker) {
        const wsNow = updatedLedger.world_state;
        slot.tickerArchive.unshift({
          time: formatGameDate(wsNow, { shortWeekday: true, includeTime: true }),
          text: newTicker,
        });
        if (slot.tickerArchive.length > 8) {
          slot.tickerArchive.length = 8;
        }
        markNewsUnread();
      }
    }

    if (hasHudNotification(snapshotBefore, updatedLedger)) {
      markHudUnread();
    }

    autoCompressRollingSummary(slot);
    pruneOldLedgerSnapshots(slot, 20);

    const mlNow = ensureMemoryLayers(slot.ledger);
    if (mlNow && mlNow.turn_count >= 30 && mlNow.turn_count - (mlNow.last_export_turn || 0) >= 30 && mlNow.turn_count % 30 === 0) {
      toast("Bạn đã chơi thêm 30 lượt — nên mở ⚙ Cài đặt xuất tệp .nocsave để sao lưu an toàn.", "info");
    }

    const ACT_RANK = { ACT_1: 1, ACT_2: 2, ACT_3: 3 };
    const suggestedAct = suggestActMode(updatedLedger);
    const currentAct = updatedLedger.world_state.act_mode || "ACT_1";
    if ((ACT_RANK[suggestedAct] || 1) > (ACT_RANK[currentAct] || 1)) {
      slot.lastUpgradedAct = suggestedAct;
      slot.actUpgradePrompted = true;
      slot.ledger.world_state.act_mode = suggestedAct;
      await ensureActPack(suggestedAct);
    }
    await vault.persist();
    runBackgroundEpisodicSummary(slot);
  } catch (err) {
    if (err.name === "AbortError") {
      aiMsg.pending = false;
      aiMsg.text = aiMsg.text || "*[Đã dừng phản hồi]*";
      aiMsg.parseWarning = "Lượt bị dừng giữa chừng — trạng thái giữ nguyên trước lượt này.";
    } else {
      slot.messages.pop();
      if (!options.skipPushUser) slot.messages.pop();
      toast(err.message, "err");
      if (err.code === "SAFETY_BLOCK") {
        if (confirm(`${err.message}\n\nThử gửi lại với văn phong ẩn dụ điện ảnh tiết chế?`)) {
          appState.isStreaming = false;
          $("#btnSend").classList.remove("hidden");
          $("#btnStopStream").classList.add("hidden");
          $("#activeModelStatus").textContent = "";
          return sendNarrativeTurn(trimmed, { ...options, softenTone: true, clearInput: false });
        }
      }
      if (options.restoreOnFail) {
        slot.messages.push(options.restoreOnFail.prevGm);
        slot.ledger = options.restoreOnFail.prevLedger;
        await vault.persist();
      } else if (!options.skipPushUser && !$("#chatInput").value.trim()) {
        $("#chatInput").value = trimmed;
      }
    }
  } finally {
    aiMsg.pending = false;
    appState.isStreaming = false;
    appState.abortCtrl = null;
    $("#btnSend").classList.remove("hidden");
    $("#btnStopStream").classList.add("hidden");
    $("#activeModelStatus").textContent = "";
    renderTopBar();
    renderHud();
    renderChatLog();
  }
}

async function handleRerollLast() {
  const slot = getActiveSlot();
  if (!slot || appState.isStreaming || slot.messages.length < 2) return;
  if (callEngine.isActive()) {
    toast("Hãy cúp cuộc gọi Comm-Link trước khi tạo lại lượt.", "info");
    return;
  }
  if (!vault.data.apiKey) {
    toast("Bạn chưa nhập Gemini API Key (BYOK). Mở nút ⚙ Cài đặt để thêm khóa cá nhân trước khi tạo lại.", "err");
    $("#settingsModal").classList.remove("hidden");
    return;
  }
  const lastGm = slot.messages[slot.messages.length - 1];
  const lastUser = slot.messages[slot.messages.length - 2];
  if (lastGm.role !== "user" && lastUser.role === "user" && lastGm.role === "model") {
    const prevLedger = deepClone(slot.ledger);
    const prevGm = lastGm;
    slot.ledger = deepClone(lastUser.ledgerSnapshot || slot.ledger);
    slot.messages.pop();
    await vault.persist();
    await sendNarrativeTurn(lastUser.text, {
      skipPushUser: true,
      restoreOnFail: { prevGm, prevLedger },
    });
  }
}

async function handleRewind(msgIdx) {
  const slot = getActiveSlot();
  if (!slot || appState.isStreaming) return;
  if (callEngine.isActive()) {
    toast("Hãy cúp cuộc gọi Comm-Link trước khi quay lui.", "info");
    return;
  }
  const target = slot.messages[msgIdx];
  if (!target) return;
  if (!confirm(`Quay lui về trước lượt #${msgIdx + 1}? Toàn bộ Credits, 5D, Heat và hội thoại từ đó trở đi sẽ hoàn tác sạch.`)) return;
  if (target.ledgerSnapshot) slot.ledger = deepClone(target.ledgerSnapshot);
  slot.messages = slot.messages.slice(0, msgIdx);
  await vault.persist();
  renderTopBar();
  renderHud();
  renderChatLog({ forceScroll: true });
  toast("Đã quay lui trạng thái về đúng checkpoint.", "ok");
}

async function handleEditAndReplay(msgIdx) {
  const slot = getActiveSlot();
  if (!slot || appState.isStreaming) return;
  if (callEngine.isActive()) {
    toast("Hãy cúp cuộc gọi Comm-Link trước khi sửa lượt.", "info");
    return;
  }
  const target = slot.messages[msgIdx];
  if (!target) return;
  const droppedCount = slot.messages.length - 1 - msgIdx;
  if (droppedCount > 0) {
    const ok = confirm(
      `Sửa lượt #${msgIdx + 1} sẽ hoàn tác ${droppedCount} tin nhắn cùng toàn bộ Credits, 5D và Heat phía sau lượt này. Bạn có chắc muốn tiếp tục?`,
    );
    if (!ok) return;
  }
  const edited = target.text;
  if (target.ledgerSnapshot) slot.ledger = deepClone(target.ledgerSnapshot);
  slot.messages = slot.messages.slice(0, msgIdx);
  const inp = $("#chatInput");
  inp.value = edited;
  autoGrowTextarea(inp, 180);
  inp.focus();
  await vault.persist();
  renderTopBar();
  renderHud();
  renderChatLog({ forceScroll: true });
  toast("Đã đưa nội dung về ô nhập để bạn sửa và gửi lại.", "info");
}

/* ==========================================================================
   6. OOC WORLD ADVISOR
   ========================================================================== */
function getAdvisorMessages() {
  const slot = getActiveSlot();
  if (slot) {
    slot.advisorMessages = slot.advisorMessages || [];
    return slot.advisorMessages;
  }
  return appState.globalAdvisorMessages;
}

function renderAdvisorLog({ forceScroll = false } = {}) {
  const log = $("#advisorLog");
  const list = getAdvisorMessages();
  const shouldStick = forceScroll || isNearBottom(log);
  if (!list.length) {
    log.innerHTML = `<div class="adv-msg model"><p>Chào bạn, mình là <strong>Trợ lý</strong> đồng hành cùng bạn trong Nocturne. Cứ thoải mái hỏi về thành phố, gợi ý xây dựng nhân vật hay kiểm tra ý tưởng bạn đang nghĩ nhé — mình luôn giữ kín bí mật cốt truyện để bạn tự khám phá.</p></div>`;
    return;
  }
  log.innerHTML = list
    .map((m) => {
      if (m.role === "user") {
        return `<div class="adv-msg user">${escapeHtml(m.text)}</div>`;
      }
      const body = m.pending && !m.text
        ? renderTypingIndicatorHtml("Trợ lý đang trả lời")
        : formatAdvisorHtml(m.text);
      return `<div class="adv-msg model">${body}</div>`;
    })
    .join("");
  if (shouldStick) {
    log.scrollTop = log.scrollHeight;
  }
}

async function sendAdvisorQuestion(question, options = {}) {
  const q = String(question || "").trim();
  if (!q || appState.advisorStreaming) return;
  if (!vault.data.apiKey) {
    toast("Thêm Gemini API Key trong Cài đặt để trò chuyện với Trợ lý.", "err");
    $("#settingsModal").classList.remove("hidden");
    return;
  }
  if (options.clearInput) {
    const inp = $("#advisorInput");
    inp.value = "";
    autoGrowTextarea(inp, 112);
  }
  const sendBtn = $("#btnAdvisorSend");
  const stopBtn = $("#btnAdvisorStop");
  if (sendBtn) {
    sendBtn.disabled = true;
    sendBtn.classList.add("hidden");
  }
  if (stopBtn) stopBtn.classList.remove("hidden");

  const list = getAdvisorMessages();
  const prevHistory = list.slice();
  list.push({ role: "user", text: q });
  const reply = { role: "model", text: "", pending: true };
  list.push(reply);
  renderAdvisorLog({ forceScroll: true });

  const logEl = $("#advisorLog");
  const lastBubbleEl = logEl.querySelector(".adv-msg:last-child");

  appState.advisorStreaming = true;
  appState.advisorAbortCtrl = new AbortController();
  try {
    const act1 = await ensureActPack("ACT_1");
    const slot = getActiveSlot();
    const requestBody = compileAdvisorRequest(act1, slot ? slot.ledger : null, prevHistory, q);
    let advisorModel = pickAdvisorModel();
    let acc = "";
    const advisorUpdater = createStreamDomUpdater(() => {
      if (!lastBubbleEl) return;
      const shouldStick = isNearBottom(logEl);
      lastBubbleEl.innerHTML = formatAdvisorHtml(acc);
      if (shouldStick) {
        logEl.scrollTop = logEl.scrollHeight;
      }
    }, 60);

    for (let attempt = 0; attempt < 2; attempt += 1) {
      acc = "";
      reply.text = "";
      reply.pending = true;
      try {
        await streamGemini({
          apiKey: vault.data.apiKey,
          model: advisorModel,
          requestBody,
          signal: appState.advisorAbortCtrl.signal,
          temperature: 0.65,
          maxOutputTokens: 2048,
          skipMigration: isLiveAvailableModel(advisorModel),
          onChunk: (chunk) => {
            acc += chunk;
            reply.text = acc;
            reply.pending = false;
            advisorUpdater.schedule();
          },
        });
        advisorUpdater.flush();
        break;
      } catch (streamErr) {
        if (streamErr?.status === 404 && attempt === 0) {
          const fallbackModel = await resolveFallbackModelOn404(advisorModel);
          if (fallbackModel) {
            advisorModel = fallbackModel;
            if (lastBubbleEl) {
              lastBubbleEl.innerHTML = renderTypingIndicatorHtml("Đang chuyển model khả dụng");
            }
            toast(`Model Trợ lý không khả dụng với Key này — tự động chuyển sang ${fallbackModel}.`, "info");
            continue;
          }
        }
        throw streamErr;
      }
    }
    if (!acc) reply.text = "Mình chưa nhận được phản hồi — thử hỏi lại ngắn gọn hơn nhé.";
    capAdvisorMessages(list, 60);
    await vault.persist();
  } catch (err) {
    if (err.name === "AbortError") {
      reply.text = reply.text || "*[Đã dừng phản hồi]*";
      await vault.persist();
    } else {
      reply.text = `Lỗi: ${err.message}`;
    }
  } finally {
    reply.pending = false;
    appState.advisorStreaming = false;
    appState.advisorAbortCtrl = null;
    if (sendBtn) {
      sendBtn.disabled = false;
      sendBtn.classList.remove("hidden");
    }
    if (stopBtn) stopBtn.classList.add("hidden");
    autoGrowTextarea($("#advisorInput"), 112);
    renderAdvisorLog();
  }
}

function openAdvisorOverlay() {
  const panel = $("#advisorPanel");
  if (panel.parentElement !== document.body) {
    document.body.appendChild(panel);
  }
  panel.removeAttribute("style");
  panel.classList.remove("closed");
  renderAdvisorLog();
  $("#advisorInput")?.focus();
}

function wireEvents() {
  $("#gateForm").addEventListener("submit", handleGateSubmit);
  $("#btnEphemeral").onclick = async () => {
    const key = $("#gateApiKey").value.trim();
    vault.startEphemeral(key);
    vaultAudioHydrated = false;
    toast("Đang chạy Phiên tạm RAM (không ghi xuống trình duyệt).", "info");
    await afterVaultUnlocked();
  };
  $("#btnGateImport").onclick = () => $("#gateImportFile").click();
  $("#gateImportFile").onchange = (e) => {
    handleImportFile(e.target.files?.[0], false);
    e.target.value = "";
  };

  // Slots (Trang giới thiệu đã tách riêng tại ./guide/index.html)
  const openWorldGuide = () => {
    window.location.href = "./guide/index.html";
  };
  if ($("#btnSlotsWelcome")) $("#btnSlotsWelcome").onclick = openWorldGuide;
  if ($("#btnSlotsDemo")) $("#btnSlotsDemo").onclick = createQuickPreviewSlot;
  if ($("#btnSlotsNew")) $("#btnSlotsNew").onclick = openNewOnboarding;
  if ($("#btnSlotsImport")) {
    $("#btnSlotsImport").onclick = () => {
      $("#settingsModal")?.classList.add("hidden");
      $("#slotsImportFile")?.click();
    };
  }
  if ($("#slotsImportFile")) {
    $("#slotsImportFile").onchange = (e) => {
      handleImportFile(e.target.files?.[0], false);
      e.target.value = "";
    };
  }
  if ($("#btnSlotsSettings")) $("#btnSlotsSettings").onclick = openSettingsModal;

  // Onboarding
  $("#btnObCancel").onclick = () => {
    renderSlotList();
    showScreen("slots");
  };
  $("#btnObOoc").onclick = () => {
    if ($("#advisorPanel").classList.contains("closed")) openAdvisorOverlay();
    else $("#advisorPanel").classList.add("closed");
  };
  $("#btnObPrev").onclick = () => setOnboardingStep(Math.max(1, appState.obStep - 1));
  $("#btnObNext").onclick = () => {
    if (appState.obStep === 1) {
      if (!$("#obName").value.trim()) {
        toast("Hãy nhập tên công dân trước khi qua bước tiếp theo.", "err");
        return;
      }
      const age = Number($("#obAge").value);
      if (!(Number.isFinite(age) && age >= 18 && age <= 99)) {
        toast("Độ tuổi nhân vật phải từ 18 đến 99.", "err");
        $("#obAge")?.focus();
        return;
      }
    }
    setOnboardingStep(Math.min(4, appState.obStep + 1));
  };
  $("#obForm").addEventListener("submit", handleOnboardingSubmit);

  // Workspace
  $("#btnToggleHud").onclick = () => setHudOpen($("#hudPanel").classList.contains("closed"));
  $("#btnCloseHud")?.addEventListener("click", () => setHudOpen(false));
  $("#hudBackdrop")?.addEventListener("click", () => setHudOpen(false));
  $("#btnToggleAtmosphere")?.addEventListener("click", async () => {
    const next = !appState.atmosphereOn;
    atmosphereEngine.setEnabled(next, { manual: true });
    const btn = $("#btnToggleAtmosphere");
    btn.classList.toggle("active", next);
    btn.setAttribute("aria-pressed", next ? "true" : "false");
    if (vault.data.prefs) {
      vault.data.prefs.atmosphereFx = next;
      await vault.persist();
    }
    toast(next ? "Đã bật hiệu ứng thời tiết." : "Đã tắt hiệu ứng thời tiết.", "info");
  });
  musicPlayer.setOnTracksChange((savedYtTracks) => {
    if (vault.isUnlocked && vault.data.prefs) {
      vault.data.prefs.youtubeTracks = savedYtTracks;
      vault.persist().catch(() => {});
    }
  });
  const toggleAudioPopover = (open) => {
    const pop = $("#audioPopover");
    const btn = $("#btnToggleAudio");
    if (!pop) return;
    const shouldOpen = open !== undefined ? Boolean(open) : pop.classList.contains("hidden");
    pop.classList.toggle("hidden", !shouldOpen);
    pop.setAttribute("aria-hidden", shouldOpen ? "false" : "true");
    btn?.setAttribute("aria-expanded", shouldOpen ? "true" : "false");
    if (shouldOpen) renderAudioPanel();
  };
  $("#btnToggleAudio")?.addEventListener("click", (e) => {
    e.stopPropagation();
    toggleAudioPopover();
  });
  $("#btnCloseAudio")?.addEventListener("click", () => toggleAudioPopover(false));
  document.addEventListener("click", (e) => {
    const pop = $("#audioPopover");
    if (!pop || pop.classList.contains("hidden")) return;
    if (pop.contains(e.target) || $("#btnToggleAudio")?.contains(e.target)) return;
    toggleAudioPopover(false);
  });
  $("#btnAudioPlay")?.addEventListener("click", () => musicPlayer.togglePlay());
  $("#btnAudioPrev")?.addEventListener("click", () => musicPlayer.prev());
  $("#btnAudioNext")?.addEventListener("click", () => musicPlayer.next());
  $("#btnAudioLoop")?.addEventListener("click", () => {
    const loopOne = musicPlayer.toggleLoopOne();
    if (vault.data.prefs) {
      vault.data.prefs.audioLoopOne = loopOne;
      vault.persist().catch(() => {});
    }
  });
  $("#btnMuteMusic")?.addEventListener("click", () => {
    musicPlayer.toggleMute();
    if (vault.data.prefs) {
      vault.data.prefs.musicVolume = musicPlayer.getVolume();
      vault.persist().catch(() => {});
    }
  });
  $("#musicVolumeRange")?.addEventListener("input", (e) => {
    const v = (Number(e.target.value) || 0) / 100;
    musicPlayer.setVolume(v);
    if (vault.data.prefs) {
      vault.data.prefs.musicVolume = v;
      vault.persist().catch(() => {});
    }
  });
  $("#btnToggleRainBed")?.addEventListener("click", () => {
    const next = !ambientAudio.isOn();
    ambientAudio.setEnabled(next);
    renderAudioPanel();
    toast(next ? "Đã bật tiếng mưa nhẹ tí tách." : "Đã tắt tiếng mưa nền.", "info");
  });
  $("#rainVolumeRange")?.addEventListener("input", (e) => {
    const v = (Number(e.target.value) || 0) / 100;
    ambientAudio.setVolume(v);
    if (v > 0 && !ambientAudio.isOn()) {
      ambientAudio.setEnabled(true);
    }
    renderAudioPanel();
    if (vault.data.prefs) {
      vault.data.prefs.rainVolume = v;
      vault.persist().catch(() => {});
    }
  });
  $("#audioYtForm")?.addEventListener("submit", (e) => {
    e.preventDefault();
    const input = $("#audioYtInput");
    if (!input) return;
    const res = musicPlayer.addYouTubeUrl(input.value);
    if (!res.ok) {
      toast(res.error, "err");
      return;
    }
    input.value = "";
    if (res.duplicate) {
      toast("Link này đã có trong danh sách — đang phát ngay.", "info");
    } else if (res.track.kind === "yt-playlist") {
      toast("Đã thêm playlist YouTube vào danh sách.", "ok");
    } else {
      toast("Đã thêm bài hát YouTube vào danh sách.", "ok");
    }
  });
  $("#btnImportAudio")?.addEventListener("click", () => $("#audioFileInput")?.click());
  $("#audioFileInput")?.addEventListener("change", (e) => {
    const added = musicPlayer.addFiles(e.target.files);
    e.target.value = "";
    if (added > 0) {
      toast(`Đã thêm ${added} bản nhạc vào playlist.`, "ok");
    } else {
      toast("Không tìm thấy tệp âm thanh hợp lệ (.mp3, .ogg, .wav...).", "info");
    }
  });
  $("#btnQuickActions")?.addEventListener("click", () => {
    const drawer = $("#quickActionsDrawer");
    if (!drawer) return;
    renderQuickActions();
    const open = drawer.classList.toggle("hidden") === false;
    $("#btnQuickActions").setAttribute("aria-expanded", open ? "true" : "false");
  });
  $("#chatLog")?.addEventListener("scroll", syncScrollBottomBtn);
  $("#btnScrollBottom")?.addEventListener("click", () => {
    const log = $("#chatLog");
    if (log) log.scrollTo({ top: log.scrollHeight, behavior: "smooth" });
  });
  $("#btnToggleAdvisor").onclick = () => {
    if ($("#advisorPanel").classList.contains("closed")) openAdvisorOverlay();
    else $("#advisorPanel").classList.add("closed");
  };
  $("#btnCloseAdvisor").onclick = () => $("#advisorPanel").classList.add("closed");
  $("#btnPlaySlots")?.addEventListener("click", () => {
    $("#settingsModal")?.classList.add("hidden");
    $("#advisorPanel").classList.add("closed");
    renderSlotList();
    showScreen("slots");
  });
  $("#btnPlaySettings").onclick = openSettingsModal;
  $("#btnToggleComposerTools")?.addEventListener("click", () => {
    const panel = $("#composerToolsPanel");
    const btn = $("#btnToggleComposerTools");
    if (!panel || !btn) return;
    const isOpen = panel.classList.toggle("hidden") === false;
    btn.setAttribute("aria-expanded", isOpen ? "true" : "false");
    if (!isOpen) {
      $("#quickActionsDrawer")?.classList.add("hidden");
      $("#btnQuickActions")?.setAttribute("aria-expanded", "false");
    }
  });

  $$(".hud-tab").forEach((tab) => {
    tab.onclick = () => {
      appState.activeHudTab = tab.dataset.tab;
      renderHud();
    };
  });

  // News modal (detached from chat column)
  $("#btnOpenNews")?.addEventListener("click", openNewsModal);
  $("#btnCloseNews")?.addEventListener("click", closeNewsModal);
  $("#newsModal")?.querySelector("[data-close-news]")?.addEventListener("click", closeNewsModal);

  // Composer
  $$("[data-insert]").forEach((btn) => {
    btn.onclick = () => insertWrappedToken($("#chatInput"), btn.dataset.insert);
  });
  $("#chatInput").addEventListener("input", () => autoGrowTextarea($("#chatInput"), 180));
  $("#chatInput").addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.shiftKey && !e.isComposing && e.keyCode !== 229) {
      e.preventDefault();
      if (!appState.isStreaming) {
        $("#chatForm").requestSubmit();
      }
    }
  });
  $("#chatForm").addEventListener("submit", (e) => {
    e.preventDefault();
    sendNarrativeTurn($("#chatInput").value, { clearInput: true });
  });
  $("#btnStopStream").onclick = () => {
    if (appState.abortCtrl) appState.abortCtrl.abort();
  };
  $("#modelSelect").onchange = async () => {
    vault.data.prefs.defaultModel = $("#modelSelect").value;
    syncComposerModelBadge();
    await vault.persist();
  };

  // Advisor
  $$("[data-ooc]").forEach((btn) => {
    btn.onclick = () => sendAdvisorQuestion(btn.dataset.ooc);
  });
  $("#advisorInput").addEventListener("input", () => autoGrowTextarea($("#advisorInput"), 112));
  $("#advisorInput").addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.shiftKey && !e.isComposing && e.keyCode !== 229) {
      e.preventDefault();
      if (!appState.advisorStreaming) {
        $("#advisorForm").requestSubmit();
      }
    }
  });
  $("#btnAdvisorStop")?.addEventListener("click", () => {
    appState.advisorAbortCtrl?.abort();
  });
  $("#btnClearAdvisor")?.addEventListener("click", async () => {
    if (appState.advisorStreaming) {
      toast("Hãy dừng phản hồi hiện tại trước khi xóa lịch sử Trợ lý.", "info");
      return;
    }
    const list = getAdvisorMessages();
    if (!list.length) return;
    if (!confirm("Xóa toàn bộ lịch sử trò chuyện với Trợ lý?")) return;
    list.length = 0;
    await vault.persist();
    renderAdvisorLog({ forceScroll: true });
    toast("Đã xóa lịch sử trò chuyện với Trợ lý.", "ok");
  });
  $("#advisorForm").addEventListener("submit", (e) => {
    e.preventDefault();
    sendAdvisorQuestion($("#advisorInput").value, { clearInput: true });
  });

  // Lightbox & Digital ID Card Modal
  $("#btnCloseLightbox").onclick = closeLightbox;
  $("#lightboxModal").querySelector("[data-close-lightbox]").onclick = closeLightbox;
  $("#btnCloseIdModal").onclick = closeIdCardModal;
  $("#idCardModal").querySelector("[data-close-id-modal]").onclick = closeIdCardModal;
  $("#sbLinkRow").querySelectorAll("[data-sb-link]").forEach((btn) => {
    btn.onclick = () => {
      appState.sandboxIdState.linkStatus = btn.dataset.sbLink;
      renderSandboxIdModal();
    };
  });
  $("#sbZoneRow").querySelectorAll("[data-sb-zone]").forEach((btn) => {
    btn.onclick = () => {
      appState.sandboxIdState.currentDistrict = btn.dataset.sbZone;
      renderSandboxIdModal();
    };
  });
  $("#sbHeatSlider").oninput = (e) => {
    appState.sandboxIdState.heat = Number(e.target.value) || 0;
    renderSandboxIdModal();
  };
  $("#btnSbAvatar").onclick = () => $("#sbAvatarInput").click();
  $("#sbAvatarInput").onchange = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    try {
      appState.sandboxIdState.avatarUrl = await compressAvatarFile(file);
      renderSandboxIdModal();
      toast("Đã thử gắn ảnh lên thẻ mẫu.", "ok");
    } catch (err) {
      toast(err.message, "err");
    }
  };
  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      closeLightbox();
      closeNewsModal();
      closeIdCardModal();
      const audioPop = $("#audioPopover");
      if (audioPop) {
        audioPop.classList.add("hidden");
        audioPop.setAttribute("aria-hidden", "true");
      }
      $("#btnToggleAudio")?.setAttribute("aria-expanded", "false");
      $("#settingsModal")?.classList.add("hidden");
      callTts.stop();
      $("#advisorPanel")?.classList.add("closed");
      if (callEngine.getStatus() === "ended") {
        callEngine.closeOverlay();
      }
      if (window.innerWidth <= 960) {
        setHudOpen(false);
      }
    }
  });

  // Settings
  const closeSettingsModal = () => {
    callTts.stop();
    $("#settingsModal").classList.add("hidden");
  };
  $("#btnCloseSettings").onclick = closeSettingsModal;
  $("#settingsModal").querySelector("[data-close-modal]").onclick = closeSettingsModal;
  $("#btnTestApiKey")?.addEventListener("click", async () => {
    const btn = $("#btnTestApiKey");
    const key = $("#cfgApiKey").value.trim();
    btn.disabled = true;
    try {
      await syncModelsFromApiKey(key, { silent: false });
    } finally {
      btn.disabled = false;
    }
  });
  $("#btnSaveSettings").onclick = async () => {
    vault.data.apiKey = $("#cfgApiKey").value.trim();
    vault.data.prefs.defaultModel = migrateModelId($("#cfgDefaultModel").value);
    if ($("#cfgAutoSummary")) {
      vault.data.prefs.autoEpisodicSummary = Boolean($("#cfgAutoSummary").checked);
    }
    const modeSel = $("#cfgCallVoiceMode");
    const telFxEl = $("#cfgCallTelFx");
    const voiceOverrides = {};
    $$("#cfgNpcVoiceList [data-npc-voice]").forEach((sel) => {
      const npcId = sel.dataset.npcVoice;
      const picked = String(sel.value || "").trim();
      const baseVoice = getNpcVoiceProfile(npcId, null).voiceName;
      if (npcId && picked && picked !== baseVoice) {
        voiceOverrides[npcId] = picked;
      }
    });
    vault.data.prefs.callVoice = {
      mode: modeSel?.value || "gemini",
      telephoneFx: Boolean(telFxEl?.checked),
      voices: voiceOverrides,
    };
    populateModelSelects(appState.availableModels, vault.data.prefs.defaultModel);
    await vault.persist();
    if (vault.data.apiKey) {
      syncModelsFromApiKey(vault.data.apiKey, { silent: true });
    }
    closeSettingsModal();
    toast("Đã lưu cài đặt BYOK.", "ok");
  };
  $("#btnExportActive").onclick = () => {
    if (!appState.activeSlotId) {
      toast("Hãy mở một hồ sơ nhân vật trước khi xuất.", "info");
      return;
    }
    exportSlotById(appState.activeSlotId);
  };
  $("#btnCopyDiag").onclick = async () => {
    const slot = getActiveSlot();
    if (!slot) {
      toast("Chưa có hồ sơ đang mở.", "info");
      return;
    }
    const diag = JSON.stringify(buildAnonymizedDiagnostic(slot.ledger), null, 2);
    try {
      await navigator.clipboard.writeText(diag);
      toast("Đã sao chép mã chẩn đoán ẩn danh (không gồm nội dung chat).", "ok");
    } catch {
      toast("Không truy cập được clipboard.", "err");
    }
  };
  $("#btnOpenWelcomeFromCfg").onclick = () => {
    $("#settingsModal").classList.add("hidden");
    window.location.href = "./guide/index.html";
  };
  // Comm-Link Call controls
  $("#btnCallMute")?.addEventListener("click", () => {
    const nextMuted = !callAudio.isMuted();
    callAudio.setMuted(nextMuted);
    callTts.setMuted(nextMuted);
    renderCallOverlay(callEngine.getState());
  });
  $("#btnCallHangup")?.addEventListener("click", () => callEngine.hangUp());
  $("#btnCallRetry")?.addEventListener("click", () => {
    const targetNpc = lastCallNpcId;
    callEngine.closeOverlay();
    if (targetNpc) initiateCommLinkCall(targetNpc);
  });
  $("#btnCallDismiss")?.addEventListener("click", () => callEngine.closeOverlay());
  $("#btnCallClose")?.addEventListener("click", () => callEngine.closeOverlay());
  $("#callInput")?.addEventListener("input", () => {
    autoGrowTextarea($("#callInput"), 92);
    callEngine.notifyUserTyping();
  });
  $("#callInput")?.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.shiftKey && !e.isComposing && e.keyCode !== 229) {
      e.preventDefault();
      $("#callForm")?.requestSubmit();
    }
  });
  $("#callForm")?.addEventListener("submit", (e) => {
    e.preventDefault();
    const inp = $("#callInput");
    const val = String(inp?.value || "").trim();
    if (!val) return;
    inp.value = "";
    autoGrowTextarea(inp, 92);
    callEngine.sendUtterance(val);
  });
  window.addEventListener("pagehide", () => {
    callEngine.forceTeardown({ restoreAudio: false });
  });

  $("#btnLockVault").onclick = () => {
    callEngine.forceTeardown({ restoreAudio: false });
    callTts.stop();
    callTts.clearCache();
    $("#settingsModal").classList.add("hidden");
    $("#advisorPanel").classList.add("closed");
    const audioPop = $("#audioPopover");
    if (audioPop) {
      audioPop.classList.add("hidden");
      audioPop.setAttribute("aria-hidden", "true");
    }
    $("#btnToggleAudio")?.setAttribute("aria-expanded", "false");
    musicPlayer.resetCustomTracks();
    ambientAudio.setEnabled(false);
    vaultAudioHydrated = false;
    vault.lock();
    appState.activeSlotId = null;
    initGate();
    showScreen("gate");
    toast("Đã khóa kho dữ liệu khỏi RAM.", "info");
  };
}

function renderSettingsNpcVoiceList() {
  const listEl = $("#cfgNpcVoiceList");
  if (!listEl) return;
  const prefs = getCallVoicePrefs();
  listEl.innerHTML = CORE_CAST.map((c) => {
    const profile = getNpcVoiceProfile(c.id, prefs);
    const opts = GEMINI_VOICE_OPTIONS.map(
      (v) =>
        `<option value="${escapeHtml(v.id)}"${v.id === profile.voiceName ? " selected" : ""}>${escapeHtml(v.label)}</option>`,
    ).join("");
    return `<div class="cfg-voice-row">
      <strong style="color:${c.color}">${escapeHtml(c.name)}</strong>
      <select data-npc-voice="${c.id}" aria-label="Giọng nói cho ${escapeHtml(c.name)}">${opts}</select>
      <button type="button" class="chip-btn" data-test-voice="${c.id}">▶ Thử</button>
    </div>`;
  }).join("");

  listEl.querySelectorAll("[data-test-voice]").forEach((btn) => {
    btn.onclick = async () => {
      const npcId = btn.dataset.testVoice;
      const sel = listEl.querySelector(`[data-npc-voice="${npcId}"]`);
      const overrideVoiceName = sel?.value || null;
      const overrideMode = $("#cfgCallVoiceMode")?.value || "gemini";
      const overrideTelephoneFx = Boolean($("#cfgCallTelFx")?.checked);
      const profile = getNpcVoiceProfile(npcId, getCallVoicePrefs());
      if (overrideMode === "off") {
        toast("Hãy chọn chế độ Giọng AI hoặc Giọng trình duyệt để nghe thử.", "info");
        return;
      }
      callTts.unlock();
      callTts.resetCallNotices();
      btn.disabled = true;
      const prevTxt = btn.textContent;
      btn.textContent = "Đang đọc...";
      try {
        await callTts.speak({
          text: profile.preview,
          npcId,
          overrideVoiceName,
          overrideMode,
          overrideTelephoneFx,
        });
      } finally {
        btn.disabled = false;
        btn.textContent = prevTxt;
      }
    };
  });
}

function openSettingsModal() {
  $("#cfgApiKey").value = vault.data.apiKey || "";
  const migrated = migrateModelId(vault.data.prefs.defaultModel || DEFAULT_FAST_MODEL);
  populateModelSelects(appState.availableModels, migrated);
  if ($("#cfgAutoSummary")) {
    $("#cfgAutoSummary").checked = vault.data.prefs?.autoEpisodicSummary !== false;
  }
  const voicePrefs = getCallVoicePrefs();
  if ($("#cfgCallVoiceMode")) {
    $("#cfgCallVoiceMode").value = voicePrefs.mode;
  }
  if ($("#cfgCallTelFx")) {
    $("#cfgCallTelFx").checked = Boolean(voicePrefs.telephoneFx);
  }
  renderSettingsNpcVoiceList();
  const statusEl = $("#cfgApiStatus");
  if (statusEl) {
    statusEl.textContent = "";
    statusEl.classList.add("hidden");
  }
  $("#settingsModal").classList.remove("hidden");
}

// Boot
initOnboardingControls();
wireEvents();
initGate();

/**
 * NOCTURNE (2189) — Chill Ambient Electronic Score + Gentle Rain Web Audio Engine
 * - Default muted until user clicks toggle button (respects browser autoplay policy).
 * - Replaces harsh static/storm noise with:
 *     1. Soft distant drizzle through frosted glass (HPF 240Hz -> LPF 720Hz, gentle level).
 *     2. Warm analog ambient pad (Dm9 -> Bbmaj7 -> Gm9 -> Am7 @ ~68 BPM, breathing LPF).
 *     3. Velvety deep sub-bass gliding on chord roots.
 *     4. Sparse midnight glass Rhodes / bell pentatonic melody routed through stereo ping-pong delay.
 * - Zero District crossfades cleanly to calm deep hollow wind (tiny whisper static).
 * - 00:00:00 anomaly ducks music + rain cleanly with subtle cinematic flatline & power-up swell.
 * - Optional drop-in ../assets/audio/rain_loop.mp3 still supported if user adds a real rain recording.
 */

const CHORDS = [
  { root: 73.42, notes: [146.83, 220.0, 261.63, 329.63] },  // Dm9
  { root: 58.27, notes: [116.54, 174.61, 220.0, 293.66] }, // Bbmaj7
  { root: 98.0, notes: [196.0, 233.08, 293.66, 349.23] },  // Gm9
  { root: 55.0, notes: [110.0, 164.81, 196.0, 261.63] },   // Am7
];

const MELODY_POOL = [293.66, 329.63, 349.23, 440.0, 523.25, 587.33, 659.25];

export function createAudioEngine() {
  let ctx = null;
  let masterGain = null;
  let cityGain = null;
  let musicGain = null;
  let rainGain = null;
  let delaySend = null;
  let zeroGain = null;
  let glitchGain = null;
  let flatlineOsc = null;
  let rainNoiseBuffer = null;
  let rainBufferSource = null;

  let padOscs = [];
  let subOsc = null;
  let chordIdx = 0;
  let chordTimer = 0;
  let melodyTimer = 0;

  let enabled = false;
  let initialized = false;
  let isZeroZone = false;
  let anomalyPhase = "normal";
  let lastSplashAt = 0;
  let crackleTimer = 0;
  let realRainLoaded = false;

  const MASTER_TARGET = 0.65;
  const CITY_TARGET = 0.55;
  const ZERO_TARGET = 0.18;

  function makeNoiseBuffer(audioCtx, durationSec = 2.6, type = "pink") {
    const length = Math.floor(audioCtx.sampleRate * durationSec);
    const buffer = audioCtx.createBuffer(2, length, audioCtx.sampleRate);

    for (let ch = 0; ch < 2; ch += 1) {
      const out = buffer.getChannelData(ch);
      if (type === "white") {
        for (let i = 0; i < length; i += 1) {
          out[i] = Math.random() * 2 - 1;
        }
      } else {
        // Silky pink/brown hybrid noise for gentle rain against thick glass
        let b0 = 0;
        let b1 = 0;
        let b2 = 0;
        let b3 = 0;
        let last = 0;
        for (let i = 0; i < length; i += 1) {
          const white = Math.random() * 2 - 1;
          b0 = 0.997 * b0 + white * 0.029;
          b1 = 0.985 * b1 + white * 0.032;
          b2 = 0.95 * b2 + white * 0.048;
          b3 = 0.7 * b3 + white * 0.16;
          const pink = (b0 + b1 + b2 + b3 + white * 0.08) * 0.44;
          last = (last + 0.025 * white) / 1.025;
          out[i] = Math.max(-1, Math.min(1, pink * 0.74 + last * 0.55));
        }
      }
    }
    return buffer;
  }

  function tryLoadRealRainFile() {
    if (!ctx || realRainLoaded || typeof fetch !== "function") return;
    fetch("../assets/audio/rain_loop.mp3")
      .then((res) => (res.ok ? res.arrayBuffer() : null))
      .then((arr) => (arr && ctx ? ctx.decodeAudioData(arr) : null))
      .then((decoded) => {
        if (!decoded || !ctx || !rainGain) return;
        realRainLoaded = true;
        if (rainBufferSource) {
          try {
            rainBufferSource.stop();
          } catch {
            // ignore
          }
        }
        const src = ctx.createBufferSource();
        src.buffer = decoded;
        src.loop = true;
        const lpf = ctx.createBiquadFilter();
        lpf.type = "lowpass";
        lpf.frequency.value = 1200;
        src.connect(lpf);
        lpf.connect(rainGain);
        src.start();
        rainBufferSource = src;
      })
      .catch(() => {
        // Optional file absent — gentle synthesized rain stays active.
      });
  }

  function applyChord(idx, glideSec = 0.45) {
    if (!ctx || !padOscs.length || !subOsc) return;
    const chord = CHORDS[idx % CHORDS.length];
    const now = ctx.currentTime;
    subOsc.frequency.cancelScheduledValues(now);
    subOsc.frequency.setTargetAtTime(chord.root, now, glideSec);

    padOscs.forEach((pair, voiceIdx) => {
      const targetFreq = chord.notes[voiceIdx % chord.notes.length];
      pair.tri.frequency.cancelScheduledValues(now);
      pair.sin.frequency.cancelScheduledValues(now);
      pair.tri.frequency.setTargetAtTime(targetFreq, now, glideSec);
      pair.sin.frequency.setTargetAtTime(targetFreq * 1.003, now, glideSec);
    });
  }

  function playGlassNote() {
    if (!ctx || !musicGain || !delaySend || !enabled) return;
    if (document.hidden || isZeroZone) return;
    if (anomalyPhase === "freeze" || anomalyPhase === "glitch") return;
    // Leave natural breathing rests (~45% silence)
    if (Math.random() > 0.55) return;

    const now = ctx.currentTime;
    const chord = CHORDS[chordIdx % CHORDS.length];
    // Blend chord tones (higher chance) with pentatonic melody pool for dreamy harmony
    const useChordTone = Math.random() < 0.52;
    const freq = useChordTone
      ? chord.notes[Math.floor(Math.random() * chord.notes.length)] * (Math.random() < 0.65 ? 2 : 1)
      : MELODY_POOL[Math.floor(Math.random() * MELODY_POOL.length)];

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.048 + Math.random() * 0.022, now + 0.024);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 1.48);

    const osc1 = ctx.createOscillator();
    osc1.type = "sine";
    osc1.frequency.setValueAtTime(freq, now);

    const osc2 = ctx.createOscillator();
    osc2.type = "triangle";
    osc2.frequency.setValueAtTime(freq * 2, now);
    const overtoneGain = ctx.createGain();
    overtoneGain.gain.value = 0.14;

    const noteFilter = ctx.createBiquadFilter();
    noteFilter.type = "lowpass";
    noteFilter.frequency.value = 2200;

    osc1.connect(noteFilter);
    osc2.connect(overtoneGain);
    overtoneGain.connect(noteFilter);
    noteFilter.connect(env);

    if (typeof ctx.createStereoPanner === "function") {
      const pan = ctx.createStereoPanner();
      pan.pan.value = (Math.random() - 0.5) * 0.7;
      env.connect(pan);
      pan.connect(musicGain);
      pan.connect(delaySend);
    } else {
      env.connect(musicGain);
      env.connect(delaySend);
    }

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + 1.56);
    osc2.stop(now + 1.56);
  }

  function startMusicSchedulers() {
    if (!chordTimer) {
      chordTimer = setInterval(() => {
        if (!ctx || !enabled || document.hidden) return;
        chordIdx = (chordIdx + 1) % CHORDS.length;
        applyChord(chordIdx, 0.55);
      }, 7000);
    }
    if (!melodyTimer) {
      melodyTimer = setInterval(() => {
        playGlassNote();
      }, 880);
    }
  }

  function stopMusicSchedulers() {
    if (chordTimer) {
      clearInterval(chordTimer);
      chordTimer = 0;
    }
    if (melodyTimer) {
      clearInterval(melodyTimer);
      melodyTimer = 0;
    }
  }

  function initGraph() {
    if (initialized) return true;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return false;

    try {
      ctx = new AudioCtx();
    } catch {
      return false;
    }

    masterGain = ctx.createGain();
    masterGain.gain.value = 0;
    masterGain.connect(ctx.destination);

    cityGain = ctx.createGain();
    cityGain.gain.value = isZeroZone ? 0.0001 : CITY_TARGET;
    cityGain.connect(masterGain);

    musicGain = ctx.createGain();
    musicGain.gain.value = 0.88;
    musicGain.connect(cityGain);

    rainGain = ctx.createGain();
    rainGain.gain.value = 0.085; // Gentle calm drizzle only — NO storm roar!
    rainGain.connect(cityGain);

    zeroGain = ctx.createGain();
    zeroGain.gain.value = isZeroZone ? ZERO_TARGET : 0.0001;
    zeroGain.connect(masterGain);

    glitchGain = ctx.createGain();
    glitchGain.gain.value = 0.0001;
    glitchGain.connect(masterGain);

    rainNoiseBuffer = makeNoiseBuffer(ctx, 2.6, "pink");

    // Layer 0: Silky distant rain drizzle (HPF 240Hz -> LPF 720Hz)
    const rainSrc = ctx.createBufferSource();
    rainSrc.buffer = rainNoiseBuffer;
    rainSrc.loop = true;

    const rainHpf = ctx.createBiquadFilter();
    rainHpf.type = "highpass";
    rainHpf.frequency.value = 240;
    rainHpf.Q.value = 0.5;

    const rainLpf = ctx.createBiquadFilter();
    rainLpf.type = "lowpass";
    rainLpf.frequency.value = 720;
    rainLpf.Q.value = 0.5;

    rainSrc.connect(rainHpf);
    rainHpf.connect(rainLpf);
    rainLpf.connect(rainGain);
    rainSrc.start();
    rainBufferSource = rainSrc;

    // Warm Stereo Ambient Delay / Reverb Send Bus
    delaySend = ctx.createGain();
    delaySend.gain.value = 0.45;

    const delayL = ctx.createDelay(1.0);
    delayL.delayTime.value = 0.38;
    const delayR = ctx.createDelay(1.0);
    delayR.delayTime.value = 0.52;

    const fbFilterL = ctx.createBiquadFilter();
    fbFilterL.type = "lowpass";
    fbFilterL.frequency.value = 1500;
    const fbFilterR = ctx.createBiquadFilter();
    fbFilterR.type = "lowpass";
    fbFilterR.frequency.value = 1500;

    const fbL = ctx.createGain();
    fbL.gain.value = 0.32;
    const fbR = ctx.createGain();
    fbR.gain.value = 0.32;

    delaySend.connect(delayL);
    delaySend.connect(delayR);

    delayL.connect(fbFilterL);
    fbFilterL.connect(fbL);
    fbL.connect(delayR); // cross-feedback

    delayR.connect(fbFilterR);
    fbFilterR.connect(fbR);
    fbR.connect(delayL); // cross-feedback

    if (typeof ctx.createStereoPanner === "function") {
      const panL = ctx.createStereoPanner();
      panL.pan.value = -0.58;
      const panR = ctx.createStereoPanner();
      panR.pan.value = 0.58;
      fbFilterL.connect(panL);
      fbFilterR.connect(panR);
      panL.connect(musicGain);
      panR.connect(musicGain);
    } else {
      fbFilterL.connect(musicGain);
      fbFilterR.connect(musicGain);
    }

    // Layer 1: Warm Analog Synth Pad (4 detuned voices + breathing lowpass LFO)
    const padFilter = ctx.createBiquadFilter();
    padFilter.type = "lowpass";
    padFilter.frequency.value = 670;
    padFilter.Q.value = 0.7;

    const padLfo = ctx.createOscillator();
    padLfo.type = "sine";
    padLfo.frequency.value = 0.09;
    const padLfoGain = ctx.createGain();
    padLfoGain.gain.value = 210; // sweeps 460Hz <-> 880Hz gently
    padLfo.connect(padLfoGain);
    padLfoGain.connect(padFilter.frequency);
    padLfo.start();

    const padMaster = ctx.createGain();
    padMaster.gain.value = 0.14;
    padFilter.connect(padMaster);
    padMaster.connect(musicGain);
    padMaster.connect(delaySend);

    const startChord = CHORDS[0];
    padOscs = startChord.notes.map((freq, idx) => {
      const tri = ctx.createOscillator();
      tri.type = "triangle";
      tri.frequency.value = freq;

      const sin = ctx.createOscillator();
      sin.type = "sine";
      sin.frequency.value = freq * 1.003;

      const gTri = ctx.createGain();
      gTri.gain.value = 0.16;
      const gSin = ctx.createGain();
      gSin.gain.value = 0.24;

      if (typeof ctx.createStereoPanner === "function") {
        const pan = ctx.createStereoPanner();
        pan.pan.value = idx % 2 === 0 ? -0.35 : 0.35;
        tri.connect(gTri);
        sin.connect(gSin);
        gTri.connect(pan);
        gSin.connect(pan);
        pan.connect(padFilter);
      } else {
        tri.connect(gTri);
        sin.connect(gSin);
        gTri.connect(padFilter);
        gSin.connect(padFilter);
      }

      tri.start();
      sin.start();
      return { tri, sin };
    });

    // Layer 2: Soft Deep Velvety Sub-Bass on chord roots
    subOsc = ctx.createOscillator();
    subOsc.type = "sine";
    subOsc.frequency.value = startChord.root;
    const subGain = ctx.createGain();
    subGain.gain.value = 0.09;
    subOsc.connect(subGain);
    subGain.connect(musicGain);
    subOsc.start();

    // Zero District Bus: calm deep hollow wind + whisper-soft static (no harsh buzz)
    const windSrc = ctx.createBufferSource();
    windSrc.buffer = rainNoiseBuffer;
    windSrc.loop = true;
    const windBpf = ctx.createBiquadFilter();
    windBpf.type = "bandpass";
    windBpf.frequency.value = 230;
    windBpf.Q.value = 1.4;
    const windLfo = ctx.createOscillator();
    windLfo.frequency.value = 0.11;
    const windLfoGain = ctx.createGain();
    windLfoGain.gain.value = 70;
    windLfo.connect(windLfoGain);
    windLfoGain.connect(windBpf.frequency);
    windSrc.connect(windBpf);
    windBpf.connect(zeroGain);
    windSrc.start();
    windLfo.start();

    const staticSrc = ctx.createBufferSource();
    staticSrc.buffer = makeNoiseBuffer(ctx, 1.4, "white");
    staticSrc.loop = true;
    const staticHpf = ctx.createBiquadFilter();
    staticHpf.type = "highpass";
    staticHpf.frequency.value = 2800;
    const staticGain = ctx.createGain();
    staticGain.gain.value = 0.004; // ultra-soft whisper
    staticSrc.connect(staticHpf);
    staticHpf.connect(staticGain);
    staticGain.connect(zeroGain);
    staticSrc.start();

    initialized = true;
    tryLoadRealRainFile();
    return true;
  }

  function updateAmbientMix(rampSec = 0.4) {
    if (!ctx || !cityGain || !zeroGain) return;
    const now = ctx.currentTime;
    const ducked = anomalyPhase === "freeze" || anomalyPhase === "glitch";

    const cityLevel = !enabled || isZeroZone ? 0.0001 : ducked ? 0.008 : CITY_TARGET;
    const zeroLevel = !enabled || !isZeroZone ? 0.0001 : ducked ? 0.02 : ZERO_TARGET;

    cityGain.gain.cancelScheduledValues(now);
    cityGain.gain.setTargetAtTime(cityLevel, now, rampSec);

    zeroGain.gain.cancelScheduledValues(now);
    zeroGain.gain.setTargetAtTime(zeroLevel, now, rampSec);
  }

  function stopGlitchNodes() {
    clearInterval(crackleTimer);
    crackleTimer = 0;
    if (flatlineOsc) {
      try {
        flatlineOsc.stop();
        flatlineOsc.disconnect();
      } catch {
        // ignore
      }
      flatlineOsc = null;
    }
    if (ctx && glitchGain) {
      glitchGain.gain.cancelScheduledValues(ctx.currentTime);
      glitchGain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.06);
    }
  }

  function playSubThump() {
    if (!ctx || !masterGain || !enabled) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(84, now);
    osc.frequency.exponentialRampToValueAtTime(34, now + 0.26);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.11, now + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.3);
    osc.connect(g);
    g.connect(masterGain);
    osc.start(now);
    osc.stop(now + 0.32);
  }

  function playPowerUpSwell() {
    if (!ctx || !masterGain || !enabled) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const lpf = ctx.createBiquadFilter();
    const g = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(73.42, now);
    osc.frequency.exponentialRampToValueAtTime(146.83, now + 0.38);
    lpf.type = "lowpass";
    lpf.frequency.value = 440;
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.075, now + 0.12);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.45);
    osc.connect(lpf);
    lpf.connect(g);
    g.connect(masterGain);
    osc.start(now);
    osc.stop(now + 0.48);
  }

  function playStaticBurst() {
    if (!ctx || !masterGain || !enabled || !rainNoiseBuffer) return;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = rainNoiseBuffer;
    const bpf = ctx.createBiquadFilter();
    bpf.type = "bandpass";
    bpf.frequency.value = 980 + Math.random() * 520;
    bpf.Q.value = 1.8;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.022, now + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);
    src.connect(bpf);
    bpf.connect(g);
    g.connect(masterGain);
    src.start(now, Math.random() * 1.2, 0.13);
  }

  if (typeof document !== "undefined") {
    document.addEventListener("visibilitychange", () => {
      if (!ctx || !enabled) return;
      if (document.hidden) {
        ctx.suspend().catch(() => {});
      } else {
        ctx.resume().catch(() => {});
      }
    });
  }

  return {
    toggle() {
      if (!enabled) {
        if (!initGraph()) return false;
        enabled = true;
        if (ctx.state === "suspended") {
          ctx.resume().catch(() => {});
        }
        const now = ctx.currentTime;
        masterGain.gain.cancelScheduledValues(now);
        masterGain.gain.setTargetAtTime(MASTER_TARGET, now, 0.25);
        updateAmbientMix(0.32);
        startMusicSchedulers();
        // Immediate gentle opening bell note so user feels the chill track right away
        setTimeout(() => playGlassNote(), 220);
        return true;
      }

      enabled = false;
      stopMusicSchedulers();
      stopGlitchNodes();
      if (ctx && masterGain) {
        const now = ctx.currentTime;
        masterGain.gain.cancelScheduledValues(now);
        masterGain.gain.setTargetAtTime(0.0001, now, 0.18);
      }
      return false;
    },

    isEnabled() {
      return enabled;
    },

    setZeroZone(nextZero) {
      const flag = Boolean(nextZero);
      if (flag === isZeroZone) return;
      isZeroZone = flag;
      if (initialized) updateAmbientMix(0.5);
    },

    setAnomalyPhase(phase) {
      if (phase === anomalyPhase) return;
      anomalyPhase = phase;
      if (!ctx || !enabled) return;

      if (phase === "freeze") {
        stopGlitchNodes();
        updateAmbientMix(0.06);
        playSubThump();
      } else if (phase === "glitch") {
        updateAmbientMix(0.06);
        if (!flatlineOsc) {
          flatlineOsc = ctx.createOscillator();
          flatlineOsc.type = "sine";
          flatlineOsc.frequency.value = 404;
          flatlineOsc.connect(glitchGain);
          flatlineOsc.start();
          glitchGain.gain.cancelScheduledValues(ctx.currentTime);
          glitchGain.gain.setTargetAtTime(0.014, ctx.currentTime, 0.05);
        }
        playStaticBurst();
        clearInterval(crackleTimer);
        crackleTimer = setInterval(() => {
          if (enabled && anomalyPhase === "glitch") playStaticBurst();
        }, 480);
      } else if (phase === "release") {
        stopGlitchNodes();
        playPowerUpSwell();
        updateAmbientMix(0.28);
      } else {
        stopGlitchNodes();
        updateAmbientMix(0.35);
      }
    },

    playCountdownTick() {
      if (!ctx || !masterGain || !enabled) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = 784;
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.028, now + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.036);
      osc.connect(g);
      g.connect(masterGain);
      osc.start(now);
      osc.stop(now + 0.042);
    },

    playSplashDrop(intensity = 0.5) {
      if (!ctx || !masterGain || !enabled || isZeroZone) return;
      if (anomalyPhase === "freeze" || anomalyPhase === "glitch") return;
      const ms = performance.now();
      if (ms - lastSplashAt < 280) return;
      lastSplashAt = ms;

      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      const baseF = 980 + Math.random() * 440;
      osc.type = "sine";
      osc.frequency.setValueAtTime(baseF, now);
      osc.frequency.exponentialRampToValueAtTime(baseF * 1.48, now + 0.044);

      const peak = 0.007 + Math.min(1, Math.max(0.1, intensity)) * 0.01;
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(peak, now + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.064);

      osc.connect(g);
      if (typeof ctx.createStereoPanner === "function") {
        const pan = ctx.createStereoPanner();
        pan.pan.value = (Math.random() - 0.5) * 0.8;
        g.connect(pan);
        pan.connect(masterGain);
      } else {
        g.connect(masterGain);
      }
      osc.start(now);
      osc.stop(now + 0.07);
    },

    playElevatorSwoosh() {
      if (!ctx || !masterGain || !enabled || !rainNoiseBuffer) return;
      const now = ctx.currentTime;
      const src = ctx.createBufferSource();
      src.buffer = rainNoiseBuffer;
      const bpf = ctx.createBiquadFilter();
      bpf.type = "bandpass";
      bpf.frequency.setValueAtTime(540, now);
      bpf.frequency.exponentialRampToValueAtTime(190, now + 0.34);
      bpf.Q.value = 1.2;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.04, now + 0.07);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.36);
      src.connect(bpf);
      bpf.connect(g);
      g.connect(masterGain);
      src.start(now, Math.random() * 0.6, 0.38);
    },

    playPageTurn() {
      if (!ctx || !masterGain || !enabled || !rainNoiseBuffer) return;
      const now = ctx.currentTime;
      const src = ctx.createBufferSource();
      src.buffer = rainNoiseBuffer;
      const hpf = ctx.createBiquadFilter();
      hpf.type = "highpass";
      hpf.frequency.value = 1350;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.03, now + 0.024);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.13);
      src.connect(hpf);
      hpf.connect(g);
      g.connect(masterGain);
      src.start(now, Math.random() * 0.8, 0.15);
    },

    playCardFlip() {
      if (!ctx || !masterGain || !enabled) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(1120, now);
      osc.frequency.exponentialRampToValueAtTime(460, now + 0.032);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.036, now + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.038);
      osc.connect(g);
      g.connect(masterGain);
      osc.start(now);
      osc.stop(now + 0.044);
    },
  };
}

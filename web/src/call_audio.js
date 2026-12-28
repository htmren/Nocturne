/**
 * NOCTURNE (2189) — Pure Web Audio Comm-Link Phone SFX
 * - 100% procedural Web Audio API (0 external audio files, 0 fetch requests).
 * - Digital synth ringtone for COMM-LINK OS; warm mechanical double-ring for Analog/Unlinked.
 * - Safe on iOS/Safari (unlock() should be called inside user click gesture).
 */

export function createCallAudio() {
  let ctx = null;
  let muted = false;
  let ringTimer = 0;
  let activeNodes = new Set();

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

  function trackNode(node) {
    activeNodes.add(node);
    const cleanup = () => activeNodes.delete(node);
    if ("onended" in node) {
      node.onended = cleanup;
    }
    return cleanup;
  }

  function playTone({
    freq = 440,
    endFreq = null,
    type = "sine",
    duration = 0.14,
    gainPeak = 0.06,
    delay = 0,
  } = {}) {
    if (muted) return;
    const ac = ensureContext();
    if (!ac || ac.state === "closed") return;
    const now = ac.currentTime + Math.max(0, delay);

    try {
      const osc = ac.createOscillator();
      const g = ac.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (endFreq !== null) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
      }

      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(gainPeak, now + Math.min(0.015, duration * 0.25));
      g.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      osc.connect(g);
      g.connect(ac.destination);
      trackNode(osc);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    } catch {
      // Ignore transient Web Audio scheduling errors
    }
  }

  function stopActiveNodes() {
    for (const node of activeNodes) {
      try {
        node.stop();
      } catch {
        // already stopped
      }
      try {
        node.disconnect();
      } catch {
        // ignore
      }
    }
    activeNodes.clear();
  }

  function emitRingBurst(analog) {
    if (muted) return;
    if (analog) {
      // Warm double-pulse mechanical chime for Unlinked / Analog mode
      playTone({ freq: 520, type: "triangle", duration: 0.22, gainPeak: 0.055, delay: 0 });
      playTone({ freq: 660, type: "triangle", duration: 0.22, gainPeak: 0.045, delay: 0 });
      playTone({ freq: 520, type: "triangle", duration: 0.22, gainPeak: 0.055, delay: 0.3 });
      playTone({ freq: 660, type: "triangle", duration: 0.22, gainPeak: 0.045, delay: 0.3 });
    } else {
      // Subtle cyber-noir 2-note Comm-Link pulse
      playTone({ freq: 440, type: "sine", duration: 0.34, gainPeak: 0.05, delay: 0 });
      playTone({ freq: 554.37, type: "sine", duration: 0.34, gainPeak: 0.032, delay: 0 });
      playTone({ freq: 440, type: "sine", duration: 0.24, gainPeak: 0.038, delay: 0.42 });
      playTone({ freq: 659.25, type: "sine", duration: 0.24, gainPeak: 0.024, delay: 0.42 });
    }
  }

  return {
    unlock() {
      const ac = ensureContext();
      if (ac && ac.state === "suspended") {
        ac.resume().catch(() => {});
      }
      return Boolean(ac);
    },
    setMuted(flag) {
      muted = Boolean(flag);
      if (muted) {
        stopActiveNodes();
      }
    },
    isMuted() {
      return muted;
    },
    startRingtone({ analog = false } = {}) {
      this.stopRingtone();
      emitRingBurst(Boolean(analog));
      ringTimer = setInterval(() => {
        emitRingBurst(Boolean(analog));
      }, 2400);
    },
    stopRingtone() {
      if (ringTimer) {
        clearInterval(ringTimer);
        ringTimer = 0;
      }
      stopActiveNodes();
    },
    playConnect() {
      this.stopRingtone();
      playTone({ freq: 523.25, type: "sine", duration: 0.09, gainPeak: 0.055, delay: 0 });
      playTone({ freq: 783.99, type: "sine", duration: 0.14, gainPeak: 0.055, delay: 0.09 });
    },
    playHangup() {
      this.stopRingtone();
      playTone({ freq: 480, endFreq: 240, type: "sine", duration: 0.22, gainPeak: 0.055, delay: 0 });
    },
    playBusyTone() {
      this.stopRingtone();
      playTone({ freq: 480, type: "triangle", duration: 0.16, gainPeak: 0.05, delay: 0 });
      playTone({ freq: 480, type: "triangle", duration: 0.16, gainPeak: 0.05, delay: 0.26 });
      playTone({ freq: 480, type: "triangle", duration: 0.16, gainPeak: 0.05, delay: 0.52 });
    },
    playMessagePop() {
      playTone({ freq: 660, endFreq: 880, type: "sine", duration: 0.065, gainPeak: 0.028, delay: 0 });
    },
    stopAll() {
      this.stopRingtone();
    },
  };
}

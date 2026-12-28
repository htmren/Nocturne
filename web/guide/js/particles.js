/**
 * NOCTURNE (2189) — Cyberpunk Hero Particle Typography (Monumental Syne 800)
 *                   + Organic Variable-Density Micro-Sand + Rim & Halo Dust
 *                   + 18s Simulated Clock & 00:00:00 Anomaly
 *                   + Theme-Reactive Ambient Dust (off in Zero District)
 */

const REDUCE_MOTION =
  typeof window !== "undefined" &&
  window.matchMedia &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const CYCLE_MS = 18000;
const ANOMALY_START_MS = 10000; // 23:59:50 + 10s = 00:00:00
const ANOMALY_DURATION_MS = 2600;
const ANOMALY_END_MS = ANOMALY_START_MS + ANOMALY_DURATION_MS;
const ANOMALY_FREEZE_MS = 550;
const ANOMALY_RELEASE_MS = 2250;

function getHardwareTier(w) {
  const cores = (typeof navigator !== "undefined" && Number(navigator.hardwareConcurrency)) || 4;
  const mem = (typeof navigator !== "undefined" && Number(navigator.deviceMemory)) || 0;
  if (w < 520 || cores <= 2 || (mem > 0 && mem <= 2) || (cores <= 4 && mem > 0 && mem <= 4)) {
    return { name: "low", targetTotal: 3200, shimmer: false };
  }
  if (cores < 8 || (mem > 0 && mem < 8)) {
    return { name: "mid", targetTotal: 5500, shimmer: false };
  }
  return { name: "high", targetTotal: 8500, shimmer: true };
}

function formatSimClock(cycleMs) {
  if (cycleMs < ANOMALY_START_MS) {
    const sec = 50 + Math.floor(cycleMs / 1000);
    return `23:59:${String(Math.min(59, sec)).padStart(2, "0")}`;
  }
  if (cycleMs < ANOMALY_END_MS) {
    return "00:00:00";
  }
  const afterSec = 1 + Math.floor((cycleMs - ANOMALY_END_MS) / 1000);
  return `00:00:${String(Math.min(5, afterSec)).padStart(2, "0")}`;
}

export function initHeroParticles(canvas, fallbackTitleEl, clockEls = {}, audioCallbacks = {}) {
  if (!canvas) return () => {};
  const ctx = canvas.getContext("2d");
  if (!ctx) return () => {};

  const { clockBtn, clockTimeEl, clockStateEl, anomalyLogEl } = clockEls;
  const heroSection = canvas.closest(".hero-section") || document.getElementById("sec-hero");

  if (REDUCE_MOTION) {
    if (fallbackTitleEl) fallbackTitleEl.classList.add("is-visible");
    canvas.style.display = "none";
    if (clockTimeEl) clockTimeEl.textContent = "00:00:00";
    if (clockStateEl) clockStateEl.textContent = "SYNC PAUSED";
    return { setPaused: () => {}, destroy: () => {} };
  }

  let rafId = 0;
  let paused = false;
  let lastFrameAt = 0;
  let hwTier = getHardwareTier(window.innerWidth || 1280);
  let width = 0;
  let height = 0;
  let dpr = 1;
  let particles = [];
  let buckets = [[], [], [], [], []];
  let rain = [];
  let bands = [];
  let skylineLitCanvas = null;
  let skylineDarkCanvas = null;
  let skylineCanvasH = 0;
  let waterStartY = 0;
  let skylineBeacons = [];
  let reflections = [];
  let lightCurtains = [];
  let monolithFacets = [];
  let bokehSprites = [];
  let bokehOrbs = [];
  let glassDrops = [];
  let glassBeads = [];
  let waterImpacts = [];
  let horizonY = 0;
  let lastRippleTime = 0;
  let lastImpactAt = 0;
  let lastAudioPhase = "normal";
  let lastTickSec = "";
  let inView = true;
  let ready = false;
  let pointer = { x: -9999, y: -9999, sx: -9999, sy: -9999, alpha: 0, active: false };
  let resizeTimer = 0;

  let cycleStartAt = performance.now();
  let lastClockStr = "";
  let wasAnomaly = false;
  let wasReleased = false;
  let microGlitchUntil = 0;
  let microGlitchBand = { y: 0, h: 4, dx: 0 };

  const BUCKET_STYLES = [
    "rgba(255, 255, 255, 1)",    // 0: solid key-lit pure white
    "rgba(244, 248, 255, 0.9)",  // 1: smooth key-to-shadow transition
    "rgba(216, 228, 246, 0.56)", // 2: airy core shadow micro-sand (readable)
    "rgba(236, 244, 255, 0.84)", // 3: delicate shadowed-side rim & bottom bounce glint
    "rgba(196, 214, 242, 0.28)", // 4: whisper halo mist
  ];

  function buildRain(w, h) {
    const count = Math.min(82, Math.max(26, Math.floor(w / 18)));
    rain = Array.from({ length: count }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      len: 12 + Math.random() * 24,
      speed: 4.0 + Math.random() * 5.2,
      alpha: 0.08 + Math.random() * 0.16,
      tint: Math.random() < 0.2 ? "255, 46, 147" : Math.random() < 0.55 ? "0, 229, 255" : "205, 232, 255",
    }));
  }

  function buildBokehSprites() {
    // Pure optical jewel tones (NO muddy orange/brown)
    const palette = [
      "37, 99, 235",   // Deep Sapphire
      "0, 229, 255",   // Electric Cyan
      "240, 248, 255", // Optical Pearl White
      "255, 59, 154",  // Prism Rose
    ];
    bokehSprites = palette.map((rgb) => {
      const c = document.createElement("canvas");
      c.width = 128;
      c.height = 128;
      const g = c.getContext("2d");
      const grad = g.createRadialGradient(64, 64, 4, 64, 64, 62);
      grad.addColorStop(0, `rgba(${rgb}, 0.85)`);
      grad.addColorStop(0.45, `rgba(${rgb}, 0.42)`);
      grad.addColorStop(0.78, `rgba(${rgb}, 0.14)`);
      grad.addColorStop(1, `rgba(${rgb}, 0)`);
      g.fillStyle = grad;
      g.fillRect(0, 0, 128, 128);
      return c;
    });
  }

  function buildLightCurtains(w, h) {
    const isMobile = w < 520;
    const count = isMobile ? 5 : 8;
    const palette = [
      "37, 99, 235",   // Deep Sapphire
      "0, 229, 255",   // Electric Cyan
      "235, 246, 255", // Pearl White
      "255, 59, 154",  // Prism Rose
    ];
    lightCurtains = Array.from({ length: count }, (_, i) => {
      const frac = count > 1 ? i / (count - 1) : 0.5;
      const color =
        i % 5 === 0
          ? palette[3]
          : i % 3 === 0
            ? palette[2]
            : i % 2 === 0
              ? palette[0]
              : palette[1];
      const cw = Math.ceil((isMobile ? 10 : 14) + Math.random() * (isMobile ? 18 : 28));
      const ch = Math.ceil(h * (0.58 + Math.random() * 0.16));
      const sprite = document.createElement("canvas");
      sprite.width = cw;
      sprite.height = ch;
      const sg = sprite.getContext("2d");
      if (sg) {
        const vGrad = sg.createLinearGradient(0, 0, 0, ch);
        vGrad.addColorStop(0, `rgba(${color}, 0)`);
        vGrad.addColorStop(0.28, `rgba(${color}, 0.78)`);
        vGrad.addColorStop(0.62, `rgba(${color}, 1)`);
        vGrad.addColorStop(1, `rgba(${color}, 0)`);
        sg.fillStyle = vGrad;
        sg.fillRect(0, 0, cw, ch);

        const hGrad = sg.createLinearGradient(0, 0, cw, 0);
        hGrad.addColorStop(0, `rgba(${color}, 0)`);
        hGrad.addColorStop(0.5, `rgba(${color}, 0.85)`);
        hGrad.addColorStop(1, `rgba(${color}, 0)`);
        sg.fillStyle = hGrad;
        sg.fillRect(cw * 0.5 - 1.5, ch * 0.12, 3, ch * 0.66);
      }
      return {
        x: w * (0.04 + frac * 0.92) + (Math.random() - 0.5) * (w * 0.05),
        w: cw,
        h: ch,
        sprite,
        color,
        alpha: 0.036 + Math.random() * 0.052,
        phase: Math.random() * Math.PI * 2,
        speed: 0.28 + Math.random() * 0.42,
        drift: 8 + Math.random() * 14,
      };
    });
  }

  function drawLightCurtains(now, isFrozen, isGlitching) {
    if (!lightCurtains.length) return;
    const t = now * 0.0005;
    const dimMult = isFrozen ? 0.08 : isGlitching ? 0.18 : 1;
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (let i = 0; i < lightCurtains.length; i += 1) {
      const c = lightCurtains[i];
      const cx = c.x + Math.sin(t * c.speed + c.phase) * c.drift;
      const breathe = 0.72 + 0.28 * Math.sin(t * 1.4 + c.phase * 1.7);
      const a = c.alpha * breathe * dimMult;
      if (a < 0.004) continue;
      ctx.globalAlpha = a;
      ctx.drawImage(c.sprite, cx - c.w * 0.5, 0, c.w, c.h);
    }
    ctx.restore();
  }

  function drawCursorSpotlight(isAnomaly) {
    const targetAlpha = !isAnomaly && pointer.active ? 1 : 0;
    pointer.alpha += (targetAlpha - pointer.alpha) * 0.1;
    if (pointer.active) {
      if (pointer.sx < -5000) {
        pointer.sx = pointer.x;
        pointer.sy = pointer.y;
      } else {
        pointer.sx += (pointer.x - pointer.sx) * 0.14;
        pointer.sy += (pointer.y - pointer.sy) * 0.14;
      }
    }
    if (pointer.alpha < 0.015) return;

    const r = width < 520 ? 120 : 210;
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    const sg = ctx.createRadialGradient(pointer.sx, pointer.sy, 2, pointer.sx, pointer.sy, r);
    sg.addColorStop(0, `rgba(240, 248, 255, ${(0.11 * pointer.alpha).toFixed(4)})`);
    sg.addColorStop(0.28, `rgba(0, 229, 255, ${(0.08 * pointer.alpha).toFixed(4)})`);
    sg.addColorStop(0.62, `rgba(37, 99, 235, ${(0.04 * pointer.alpha).toFixed(4)})`);
    sg.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.arc(pointer.sx, pointer.sy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function buildBokehAndGlass(w, h) {
    if (!bokehSprites.length) buildBokehSprites();
    const isMobile = w < 520;
    const orbCount = isMobile ? 12 : 18;
    bokehOrbs = Array.from({ length: orbCount }, (_, i) => {
      const spriteIdx = i % bokehSprites.length;
      const zoneRoll = Math.random();
      let x;
      let y;
      let alpha;
      let radius;
      if (zoneRoll < 0.35) {
        // Left flank
        x = Math.random() * w * 0.24;
        y = h * (0.14 + Math.random() * 0.6);
        alpha = 0.055 + Math.random() * 0.075;
        radius = (isMobile ? 28 : 42) + Math.random() * (isMobile ? 42 : 68);
      } else if (zoneRoll < 0.7) {
        // Right flank
        x = w * (0.76 + Math.random() * 0.24);
        y = h * (0.14 + Math.random() * 0.6);
        alpha = 0.055 + Math.random() * 0.075;
        radius = (isMobile ? 28 : 42) + Math.random() * (isMobile ? 42 : 68);
      } else if (zoneRoll < 0.88) {
        // Lower skyline band across full width
        x = w * (0.08 + Math.random() * 0.84);
        y = h * (0.54 + Math.random() * 0.21);
        alpha = 0.05 + Math.random() * 0.075;
        radius = (isMobile ? 24 : 36) + Math.random() * (isMobile ? 36 : 56);
      } else {
        // Ultra-dim distant halo orbs near outer margins of wordmark (keeps center pitch black)
        x = Math.random() < 0.5 ? w * (0.18 + Math.random() * 0.14) : w * (0.68 + Math.random() * 0.14);
        y = h * (0.16 + Math.random() * 0.32);
        alpha = 0.03 + Math.random() * 0.022;
        radius = (isMobile ? 36 : 54) + Math.random() * 48;
      }

      return {
        x,
        y,
        r: radius,
        vx: (Math.random() - 0.5) * 0.14,
        vy: (Math.random() - 0.5) * 0.08,
        alpha,
        spriteIdx,
        phase: Math.random() * Math.PI * 2,
        flickerCandidate: i < 4,
      };
    });

    // 3-tier crystal-clear glass droplets along left & right margins (clean unobstructed center)
    const pickGlassX = () => {
      const sideRoll = Math.random();
      if (sideRoll < 0.46) return w * (0.01 + Math.random() * 0.22);
      if (sideRoll < 0.92) return w * (0.77 + Math.random() * 0.22);
      return w * (0.23 + Math.random() * 0.54);
    };
    const pickTier = (i) => {
      if (isMobile) return i < 6 ? "micro" : i < 11 ? "medium" : "heavy";
      return i < 12 ? "micro" : i < 21 ? "medium" : "heavy";
    };
    const dropCount = isMobile ? 14 : 26;
    const makeDrop = (tier, startRandomY) => {
      const x = pickGlassX();
      const y = startRandomY ? Math.random() * h : -14 - Math.random() * 64;
      const r =
        tier === "micro"
          ? 0.8 + Math.random() * 0.6
          : tier === "medium"
            ? 1.8 + Math.random() * 1.2
            : 3.6 + Math.random() * 1.8;
      const baseSpeed =
        tier === "micro"
          ? 0.02 + Math.random() * 0.06
          : tier === "medium"
            ? 0.22 + Math.random() * 0.36
            : 0.72 + Math.random() * 0.75;
      return {
        tier,
        x,
        y,
        r,
        baseSpeed,
        speed: baseSpeed,
        pauseUntil: 0,
        surgeUntil: 0,
        wobblePhase: Math.random() * Math.PI * 2,
        wobbleAmp: tier === "heavy" ? 0.36 : tier === "medium" ? 0.2 : 0.05,
        widthPhase: Math.random() * Math.PI * 2,
        trail: [],
        maxTrail: tier === "heavy" ? 32 + Math.floor(Math.random() * 20) : tier === "medium" ? 18 + Math.floor(Math.random() * 12) : 0,
      };
    };
    glassDrops = Array.from({ length: dropCount }, (_, i) => makeDrop(pickTier(i), true));
    glassBeads = [];
    waterImpacts = [];
  }

  function drawBokeh(now, isFrozen, isGlitching, isReleasing, dtScale = 1) {
    if (!bokehOrbs.length || !bokehSprites.length) return;
    const t = now * 0.0009;
    ctx.save();
    ctx.globalCompositeOperation = "lighter";

    for (let i = 0; i < bokehOrbs.length; i += 1) {
      const orb = bokehOrbs[i];
      if (!isFrozen && !isGlitching) {
        orb.x += orb.vx * dtScale;
        orb.y += orb.vy * dtScale;
        if (orb.x < -orb.r) orb.x = width + orb.r;
        if (orb.x > width + orb.r) orb.x = -orb.r;
        if (orb.y < -orb.r) orb.y = height * 0.76;
        if (orb.y > height * 0.82) orb.y = -orb.r;
      }

      const breathe = 0.78 + 0.22 * Math.sin(t * 1.6 + orb.phase);
      let a = orb.alpha * breathe;

      if (isFrozen) {
        a = orb.alpha * 0.06;
      } else if (isGlitching) {
        if (orb.flickerCandidate) {
          a = Math.random() < 0.45 ? 0.02 : orb.alpha * (1.1 + Math.random() * 0.8);
        } else {
          a = orb.alpha * 0.05;
        }
      } else if (isReleasing) {
        a = orb.alpha * 1.4;
      }

      if (a <= 0.004) continue;
      ctx.globalAlpha = Math.min(0.24, a);
      const sprite = bokehSprites[orb.spriteIdx];
      const d = orb.r * 2;
      ctx.drawImage(sprite, orb.x - orb.r, orb.y - orb.r, d, d);
    }

    ctx.restore();
  }

  function spawnWaterImpact(x, y, tintRgb) {
    if (waterImpacts.length >= 22) waterImpacts.shift();
    const dropCount = 2 + Math.floor(Math.random() * 3);
    const splashDrops = Array.from({ length: dropCount }, () => ({
      dx: (Math.random() - 0.5) * 3,
      dy: 0,
      vx: (Math.random() - 0.5) * 1.8,
      vy: -(1.1 + Math.random() * 1.35),
      r: 0.6 + Math.random() * 0.6,
    }));
    waterImpacts.push({
      x,
      y,
      age: 0,
      maxAge: 32 + Math.floor(Math.random() * 14),
      maxRx: 12 + Math.random() * 8,
      tint: tintRgb || (x < width * 0.5 ? "0, 229, 255" : "255, 46, 147"),
      splashDrops,
    });
    if (audioCallbacks && typeof audioCallbacks.onSplash === "function") {
      audioCallbacks.onSplash(0.35 + Math.random() * 0.55);
    }
  }

  function drawWaterImpacts(isAnomaly) {
    for (let i = waterImpacts.length - 1; i >= 0; i -= 1) {
      const imp = waterImpacts[i];
      const frac = imp.age / imp.maxAge;
      const fade = Math.max(0, 1 - frac);

      // Perspective elliptical water ripple
      const rx = 2 + frac * imp.maxRx;
      const ry = 0.7 + frac * (imp.maxRx * 0.25);
      ctx.strokeStyle = `rgba(${imp.tint}, ${(fade * 0.4).toFixed(3)})`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(imp.x, imp.y, rx, ry, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Tiny upward parabolic crown splash droplets
      ctx.fillStyle = `rgba(218, 242, 255, ${(fade * 0.65).toFixed(3)})`;
      for (let di = 0; di < imp.splashDrops.length; di += 1) {
        const sp = imp.splashDrops[di];
        if (sp.dy <= 1.5) {
          ctx.beginPath();
          ctx.arc(imp.x + sp.dx, imp.y + sp.dy, sp.r, 0, Math.PI * 2);
          ctx.fill();
        }
        if (!isAnomaly) {
          sp.dx += sp.vx;
          sp.dy += sp.vy;
          sp.vy += 0.16;
        }
      }

      if (!isAnomaly) {
        imp.age += 1;
        if (imp.age >= imp.maxAge) {
          waterImpacts.splice(i, 1);
        }
      }
    }
  }

  function traceTeardropPath(targetCtx, x, y, rx, ry) {
    // Realistic plump lower belly tapering gently to a teardrop apex above
    targetCtx.beginPath();
    targetCtx.moveTo(x, y - ry * 1.15);
    targetCtx.bezierCurveTo(
      x + rx * 0.42,
      y - ry * 0.42,
      x + rx * 1.12,
      y + ry * 0.08,
      x + rx * 0.96,
      y + ry * 0.62
    );
    targetCtx.bezierCurveTo(
      x + rx * 0.82,
      y + ry * 1.14,
      x - rx * 0.82,
      y + ry * 1.14,
      x - rx * 0.96,
      y + ry * 0.62
    );
    targetCtx.bezierCurveTo(
      x - rx * 1.12,
      y + ry * 0.08,
      x - rx * 0.42,
      y - ry * 0.42,
      x,
      y - ry * 1.15
    );
    targetCtx.closePath();
  }

  function drawGlassDrops(now, isAnomaly) {
    if (!glassDrops.length) return;

    // Step 1: Update sparkling crystal raindrop positions (zero muddy photo wipe!)
    for (let i = 0; i < glassDrops.length; i += 1) {
      const drop = glassDrops[i];
      if (!isAnomaly) {
        if (drop.tier !== "micro") {
          if (now < drop.pauseUntil) {
            drop.speed = drop.baseSpeed * 0.08;
          } else if (now < drop.surgeUntil) {
            drop.speed = drop.baseSpeed * (drop.tier === "heavy" ? 2.1 : 1.85);
          } else {
            drop.speed = drop.baseSpeed;
            if (Math.random() < (drop.tier === "heavy" ? 0.007 : 0.009)) {
              drop.pauseUntil = now + 380 + Math.random() * 820;
            } else if (Math.random() < 0.011) {
              drop.surgeUntil = now + 240 + Math.random() * 440;
            }
          }
        }

        drop.y += drop.speed;
        drop.x += Math.sin(drop.y * 0.042 + drop.wobblePhase) * drop.wobbleAmp;

        if (drop.maxTrail > 0) {
          const wMod = 0.72 + 0.28 * Math.sin(drop.y * 0.09 + drop.widthPhase);
          const last = drop.trail[drop.trail.length - 1];
          if (!last || Math.abs(drop.y - last.y) >= 2.8) {
            drop.trail.push({ x: drop.x, y: drop.y, wMod });
            if (drop.trail.length > drop.maxTrail) drop.trail.shift();

            // Occasional tiny sparkling crystal bead left behind by heavy drops
            if (drop.tier === "heavy" && Math.random() < 0.12 && glassBeads.length < 36) {
              glassBeads.push({
                x: drop.x + (Math.random() - 0.5) * drop.r * 0.9,
                y: drop.y - drop.r * 1.4,
                r: 0.65 + Math.random() * 0.75,
                alpha: 0.82,
              });
            }
          }
        }

        if (drop.y > height + 36) {
          drop.y = -16 - Math.random() * 46;
          drop.trail.length = 0;
          const sideRoll = Math.random();
          if (sideRoll < 0.46) drop.x = width * (0.01 + Math.random() * 0.22);
          else if (sideRoll < 0.92) drop.x = width * (0.77 + Math.random() * 0.22);
          else drop.x = width * (0.23 + Math.random() * 0.54);
        }
      }
    }

    // Step 2: Sparkling translucent micro-beads along outer wet glass
    for (let bi = glassBeads.length - 1; bi >= 0; bi -= 1) {
      const b = glassBeads[bi];
      const tint = b.x < width * 0.5 ? "0, 229, 255" : "255, 59, 154";
      ctx.fillStyle = `rgba(${tint}, ${(b.alpha * 0.28).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = `rgba(255, 255, 255, ${(b.alpha * 0.72).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(b.x - b.r * 0.26, b.y - b.r * 0.26, Math.max(0.35, b.r * 0.36), 0, Math.PI * 2);
      ctx.fill();
      if (!isAnomaly) {
        b.alpha -= 0.0024;
        if (b.alpha <= 0.02) glassBeads.splice(bi, 1);
      }
    }

    // Step 3: Clean thin wet trails + crystal-clear optical refraction teardrops
    for (let i = 0; i < glassDrops.length; i += 1) {
      const drop = glassDrops[i];
      const localTint = drop.x < width * 0.5 ? "0, 229, 255" : "255, 59, 154";

      if (drop.trail.length > 1) {
        const len = drop.trail.length;
        for (let ti = 1; ti < len; ti += 1) {
          const prev = drop.trail[ti - 1];
          const curr = drop.trail[ti];
          const frac = ti / (len - 1);
          const segW = Math.max(0.3, drop.r * 0.4 * Math.pow(frac, 1.4) * (curr.wMod || 1));
          const segA = (0.015 + frac * 0.11) * (drop.tier === "heavy" ? 1.1 : 0.8);
          ctx.strokeStyle = `rgba(232, 246, 255, ${segA.toFixed(3)})`;
          ctx.lineWidth = segW;
          ctx.beginPath();
          ctx.moveTo(prev.x, prev.y);
          ctx.lineTo(curr.x, curr.y);
          ctx.stroke();
        }
      }

      if (drop.tier === "micro") {
        ctx.fillStyle = "rgba(230, 246, 255, 0.18)";
        ctx.beginPath();
        ctx.arc(drop.x, drop.y, drop.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = `rgba(255, 255, 255, ${isAnomaly ? "0.24" : "0.74"})`;
        ctx.beginPath();
        ctx.arc(drop.x - drop.r * 0.28, drop.y - drop.r * 0.28, Math.max(0.35, drop.r * 0.36), 0, Math.PI * 2);
        ctx.fill();
        continue;
      }

      // 4-Layer Crystal-Clear Optical Teardrop (crisp specular, zero muddy fill)
      const surgeStretch = drop.speed > drop.baseSpeed * 1.3 ? 1.18 : 1.0;
      const rx = drop.r * (drop.tier === "heavy" ? 0.92 : 0.84);
      const ry = drop.r * (drop.tier === "heavy" ? 1.38 : 1.22) * surgeStretch;

      // Layer 1: Tight subtle shadow lifting crystal bead off glass
      ctx.save();
      traceTeardropPath(ctx, drop.x + 1.0, drop.y + 1.6, rx, ry);
      ctx.fillStyle = "rgba(0, 0, 0, 0.36)";
      ctx.fill();
      ctx.restore();

      // Layer 2: Crystal translucent refraction body (ice-white bottom lens + whisper tint)
      traceTeardropPath(ctx, drop.x, drop.y, rx, ry);
      const grad = ctx.createRadialGradient(
        drop.x,
        drop.y + ry * 0.36,
        Math.max(0.2, rx * 0.08),
        drop.x,
        drop.y + ry * 0.1,
        ry * 1.15
      );
      if (isAnomaly) {
        grad.addColorStop(0, "rgba(220, 232, 248, 0.26)");
        grad.addColorStop(0.5, "rgba(255, 23, 68, 0.12)");
        grad.addColorStop(1, "rgba(2, 4, 12, 0.24)");
      } else {
        grad.addColorStop(0, "rgba(255, 255, 255, 0.62)");
        grad.addColorStop(0.32, `rgba(${localTint}, 0.28)`);
        grad.addColorStop(0.75, "rgba(220, 238, 255, 0.09)");
        grad.addColorStop(1, "rgba(180, 212, 255, 0.18)");
      }
      ctx.fillStyle = grad;
      ctx.fill();

      // Layer 3: Razor-thin liquid-crystal meniscus rim
      ctx.strokeStyle = isAnomaly ? "rgba(200, 214, 232, 0.2)" : "rgba(235, 248, 255, 0.42)";
      ctx.lineWidth = 0.65;
      ctx.stroke();

      // Layer 4: Pure white upper-left specular pinpoint + bright bottom caustic arc
      ctx.fillStyle = isAnomaly ? "rgba(255, 255, 255, 0.52)" : "rgba(255, 255, 255, 0.96)";
      ctx.beginPath();
      ctx.ellipse(
        drop.x - rx * 0.32,
        drop.y - ry * 0.2,
        Math.max(0.5, rx * 0.22),
        Math.max(0.65, ry * 0.26),
        -0.35,
        0,
        Math.PI * 2
      );
      ctx.fill();

      ctx.strokeStyle = isAnomaly ? "rgba(255, 23, 68, 0.26)" : `rgba(${localTint}, 0.85)`;
      ctx.lineWidth = Math.max(0.75, rx * 0.22);
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.arc(drop.x, drop.y + ry * 0.24, Math.max(0.8, rx * 0.64), 0.2 * Math.PI, 0.8 * Math.PI);
      ctx.stroke();
    }
  }

  function buildHorizon(w, h) {
    const isMobile = w < 520;
    const vpX = w * 0.5;
    const vpY = Math.round(h * 0.58);
    horizonY = vpY;
    waterStartY = Math.round(h * 0.68);
    skylineCanvasH = Math.round(h);

    const focal = Math.min(w, h) * (isMobile ? 0.72 : 0.85);
    const camHeight = 2.45;
    const proj = (X, Y, Z) => {
      const invZ = focal / Math.max(0.45, Z);
      return {
        x: vpX + X * invZ,
        y: vpY + (camHeight - Y) * invZ,
      };
    };

    // Deterministic pseudo-random generator for composed slender cyberpunk skyline
    let seed = 2189;
    const rand = () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    };

    // Warm architectural sodium/ivory window palette (no chunky neon-block confetti)
    const ambientWinPalette = [
      "rgba(255, 214, 138, 0.52)",
      "rgba(255, 238, 198, 0.46)",
      "rgba(190, 232, 255, 0.4)",
      "rgba(255, 190, 118, 0.42)",
    ];
    const heroWinPalette = [
      "rgba(255, 214, 138, 0.78)",
      "rgba(255, 242, 208, 0.76)",
      "rgba(190, 232, 255, 0.68)",
    ];
    const ledPalette = [
      { rgb: "0, 238, 255", core: "rgba(210, 252, 255, 0.96)" },  // Vivid Cyan
      { rgb: "255, 43, 122", core: "rgba(255, 214, 232, 0.96)" }, // Hot Neon Rose
      { rgb: "255, 179, 44", core: "rgba(255, 240, 200, 0.95)" }, // Warm Amber-Orange
      { rgb: "255, 66, 94", core: "rgba(255, 216, 224, 0.95)" },  // Crimson-Coral
    ];

    const boxes = [];
    skylineBeacons = [];

    const addBuilding = (side, rowIdx, zNear, zDepth, xInnerAbs, xWidth, heightVal) => {
      const zFar = zNear + zDepth;
      const xInner = side * xInnerAbs;
      const xOuter = side * (xInnerAbs + xWidth);
      const H = Math.min(camHeight - 0.12, Math.max(0.5, heightVal)); // roofs stay visible from above

      // Chiaroscuro depth tiers:
      // 0 = dark foreground silhouette (rim-backlit by midground),
      // 1 = radiant midground neon heart,
      // 2 = luminous hazy farground horizon.
      const tier = zNear < 4.3 ? 0 : zNear < 7.2 ? 1 : 2;

      const hasPenthouse = zNear < 8.0 && rand() < 0.55;
      const penthouseH = hasPenthouse ? 0.08 + rand() * 0.06 : 0;
      const hasAntenna = (rowIdx >= 1 && rand() < 0.55) || (rowIdx === 0 && rand() < 0.34);
      const antennaH = hasAntenna ? 0.28 + rand() * 0.46 : 0;
      const crossbars = hasAntenna ? (rand() < 0.55 ? 2 : 1) : 0;

      // Physical rim backlight color echoing midground/canyon light hitting dark foreground edges
      const rimPick =
        side < 0
          ? rand() < 0.46
            ? "0, 238, 255"
            : rand() < 0.78
              ? "255, 188, 92"
              : "255, 56, 138"
          : rand() < 0.46
            ? "255, 56, 138"
            : rand() < 0.78
              ? "255, 188, 92"
              : "0, 238, 255";
      const rimStrength = tier === 0 ? 0.62 + rand() * 0.22 : tier === 1 ? 0.38 : 0.22;

      // Physical LED signboard: sparse on dark foreground (~15%), radiant core on midground (~66%)!
      let ledSign = null;
      const ledChance = tier === 0 ? 0.15 : tier === 1 ? 0.66 : 0.42;
      if (zNear < 9.4 && rand() < ledChance) {
        const pick =
          side < 0
            ? ledPalette[rand() < 0.44 ? 0 : rand() < 0.7 ? 2 : rand() < 0.88 ? 1 : 3]
            : ledPalette[rand() < 0.44 ? 1 : rand() < 0.72 ? 3 : rand() < 0.9 ? 2 : 0];
        const onSide = tier === 0 ? true : rand() < 0.6;
        const isVertical = rand() < 0.58;
        const yMid = 0.28 + rand() * 0.48;
        const halfY = isVertical ? 0.11 + rand() * 0.11 : 0.032 + rand() * 0.028;
        const uMid = 0.25 + rand() * 0.5;
        const halfU = isVertical ? 0.08 + rand() * 0.05 : 0.16 + rand() * 0.15;
        ledSign = {
          onSide,
          isVertical,
          rgb: pick.rgb,
          core: pick.core,
          y0: Math.max(0.14, yMid - halfY),
          y1: Math.min(0.92, yMid + halfY),
          u0: Math.max(0.06, uMid - halfU),
          u1: Math.min(0.94, uMid + halfU),
          yMid,
          uMid,
          intensity: tier === 0 ? 0.68 : tier === 1 ? 1.15 : 0.9,
        };
      }

      // Fine architectural micro-windows:
      // Foreground dark & quiet (~12% lit), Midground vibrant & dense (~42-56% lit)!
      const litBaseCluster = tier === 0 ? 0.12 : tier === 1 ? 0.54 : 0.36;
      const litBaseSparse = tier === 0 ? 0.03 : tier === 1 ? 0.18 : 0.11;
      const sideWins = [];
      const sFloors = Math.max(10, Math.min(28, Math.round(H * 14)));
      const sCols = Math.max(4, Math.min(8, Math.round(zDepth * 8.5)));
      for (let f = 2; f < sFloors - 1; f += 1) {
        const v0 = f / (sFloors + 0.5);
        const v1 = Math.min(0.97, v0 + 0.28 / (sFloors + 0.5));
        const clusterLit = f > sFloors - 3 ? rand() < (tier === 0 ? 0.25 : 0.84) : rand() < (tier === 0 ? 0.22 : 0.6);
        for (let c = 0; c < sCols; c += 1) {
          if (rand() < (clusterLit ? litBaseCluster : litBaseSparse)) {
            const u0 = (c + 0.26) / sCols;
            const u1 = (c + 0.72) / sCols;
            const isHero = tier === 1 ? rand() < 0.44 : (f > sFloors - 2 && rand() < 0.28) || rand() < 0.12;
            sideWins.push({
              u0,
              u1,
              v0,
              v1,
              color: isHero
                ? heroWinPalette[Math.floor(rand() * heroWinPalette.length)]
                : ambientWinPalette[Math.floor(rand() * ambientWinPalette.length)],
              emergency: rand() < 0.07,
            });
          }
        }
      }

      const frontWins = [];
      const fFloors = sFloors;
      const fCols = Math.max(3, Math.min(7, Math.round(xWidth * 9)));
      for (let f = 2; f < fFloors - 1; f += 1) {
        const v0 = f / (fFloors + 0.5);
        const v1 = Math.min(0.97, v0 + 0.28 / (fFloors + 0.5));
        const clusterLit = f > fFloors - 3 ? rand() < (tier === 0 ? 0.2 : 0.82) : rand() < (tier === 0 ? 0.18 : 0.56);
        for (let c = 0; c < fCols; c += 1) {
          if (rand() < (clusterLit ? litBaseCluster * 0.86 : litBaseSparse * 0.82)) {
            const u0 = (c + 0.26) / fCols;
            const u1 = (c + 0.72) / fCols;
            const isHero = tier === 1 ? rand() < 0.4 : (f > fFloors - 2 && rand() < 0.22) || rand() < 0.1;
            frontWins.push({
              u0,
              u1,
              v0,
              v1,
              color: isHero
                ? heroWinPalette[Math.floor(rand() * heroWinPalette.length)]
                : ambientWinPalette[Math.floor(rand() * ambientWinPalette.length)],
              emergency: rand() < 0.07,
            });
          }
        }
      }

      if (antennaH > 0 && zNear < 9.0) {
        const tip = proj(xInner + side * (xWidth * 0.48), H + antennaH, zNear + zDepth * 0.36);
        if (tip.x > -20 && tip.x < w + 20 && tip.y > 0 && tip.y < h) {
          skylineBeacons.push({
            x: tip.x,
            y: tip.y,
            phase: zNear * 1.4 + side * 2.1 + rand() * Math.PI,
            size: Math.max(0.9, Math.min(1.85, focal / (zNear * 270))),
          });
        }
      }

      boxes.push({
        side,
        rowIdx,
        tier,
        xInner,
        xOuter,
        xWidth,
        zNear,
        zFar,
        zDepth,
        H,
        hasPenthouse,
        penthouseH,
        antennaH,
        crossbars,
        rimPick,
        rimStrength,
        ledSign,
        sideWins,
        frontWins,
        toneShift: Math.floor(rand() * 8),
      });
    };

    // Dense 3-tier slender high-rise rows per side (tall & graceful, NOT chunky cubes!)
    const innerCount = isMobile ? 8 : 11;
    const midCount = isMobile ? 6 : 9;
    const outerCount = isMobile ? 5 : 7;

    const innerWave = [1.98, 0.94, 1.66, 0.72, 1.48, 0.84, 1.76, 0.66, 1.38, 0.78, 1.24];
    const midWave = [2.26, 1.42, 2.08, 1.18, 1.94, 1.08, 1.78, 1.26, 1.56];
    const outerWave = [2.38, 1.82, 2.28, 1.56, 2.12, 1.48, 1.88];

    for (let s = 0; s < 2; s += 1) {
      const side = s === 0 ? -1 : 1;

      // Row 0: slender canal-front towers (wide open center canal X: -1.65..+1.65)
      let z0 = 2.75;
      for (let i = 0; i < innerCount; i += 1) {
        const zDepth = 0.34 + rand() * 0.24;
        const xInnerAbs = 1.66 + (i % 2 === 0 ? 0 : 0.14) + rand() * 0.14;
        const xWidth = 0.32 + rand() * 0.22;
        const distDecay = 1 - (i / innerCount) * 0.22;
        const H = innerWave[i % innerWave.length] * (0.86 + rand() * 0.24) * distDecay;
        addBuilding(side, 0, z0, zDepth, xInnerAbs, xWidth, H);
        z0 += zDepth + 0.18 + rand() * 0.24;
      }

      // Row 1: mid staggered row
      let z1 = 2.68;
      for (let i = 0; i < midCount; i += 1) {
        const zDepth = 0.42 + rand() * 0.24;
        const xInnerAbs = 2.25 + rand() * 0.5;
        const xWidth = 0.38 + rand() * 0.24;
        const distDecay = 1 - (i / midCount) * 0.18;
        const H = midWave[i % midWave.length] * (0.88 + rand() * 0.2) * distDecay;
        addBuilding(side, 1, z1, zDepth, xInnerAbs, xWidth, H);
        z1 += zDepth + 0.2 + rand() * 0.28;
      }

      // Row 2: outer skyline framing towers receding into twilight mist
      let z2 = 2.62;
      for (let i = 0; i < outerCount; i += 1) {
        const zDepth = 0.52 + rand() * 0.26;
        const xInnerAbs = 3.05 + rand() * 0.9;
        const xWidth = 0.48 + rand() * 0.28;
        const distDecay = 1 - (i / outerCount) * 0.16;
        const H = outerWave[i % outerWave.length] * (0.88 + rand() * 0.2) * distDecay;
        addBuilding(side, 2, z2, zDepth, xInnerAbs, xWidth, H);
        z2 += zDepth + 0.24 + rand() * 0.32;
      }
    }

    // Painter's algorithm: farthest Z first, outer row first when tied
    boxes.sort((a, b) => {
      if (Math.abs(b.zFar - a.zFar) > 0.05) return b.zFar - a.zFar;
      return b.rowIdx - a.rowIdx;
    });

    const paintQuad = (g, pts) => {
      g.beginPath();
      g.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i += 1) {
        g.lineTo(pts[i].x, pts[i].y);
      }
      g.closePath();
    };

    const paintSkylineCanvas = (isDark) => {
      const makeLayer = () => {
        const lc = document.createElement("canvas");
        lc.width = Math.max(1, Math.round(w));
        lc.height = Math.max(1, skylineCanvasH);
        return lc;
      };

      const out = makeLayer();
      const outG = out.getContext("2d");

      // Separate offscreen depth tiers for clean optical depth (NO muddy heavy blur!)
      const tierCanvases = [makeLayer(), makeLayer(), makeLayer()]; // 0=fg, 1=mid, 2=far
      const tierCtxs = tierCanvases.map((lc) => lc.getContext("2d"));

      if (!isDark) {
        monolithFacets = [];
      }

      // A. Crisp jewel-toned sapphire/cyan/rose prism haze behind far skyline (ZERO brown/mud!)
      const fgPortalG = tierCtxs[2];
      const portalR = isMobile ? w * 0.56 : w * 0.44;
      const pg = fgPortalG.createRadialGradient(vpX, vpY + 18, 6, vpX, vpY + 18, portalR);
      if (isDark) {
        pg.addColorStop(0, "rgba(68, 12, 34, 0.26)");
        pg.addColorStop(0.5, "rgba(12, 8, 22, 0.12)");
        pg.addColorStop(1, "rgba(0, 0, 0, 0)");
      } else {
        pg.addColorStop(0, "rgba(255, 255, 255, 0.22)");
        pg.addColorStop(0.2, "rgba(0, 229, 255, 0.26)");
        pg.addColorStop(0.45, "rgba(37, 99, 235, 0.22)");
        pg.addColorStop(0.7, "rgba(255, 59, 154, 0.1)");
        pg.addColorStop(1, "rgba(0, 0, 0, 0)");
      }
      fgPortalG.fillStyle = pg;
      fgPortalG.fillRect(vpX - portalR, Math.max(0, vpY - portalR * 0.8), portalR * 2, portalR * 1.5);

      // Subtle pure sapphire-cyan vertical light pillar behind vanishing canal (fades cleanly to 0)
      if (!isDark) {
        const pillarW = isMobile ? w * 0.22 : w * 0.15;
        const pillarTop = Math.max(0, vpY - h * 0.36);
        const pillarSpan = Math.max(1, h - pillarTop);
        const sLow = Math.max(0.08, Math.min(0.92, (vpY + 28 - pillarTop) / pillarSpan));
        const sHigh = Math.max(0.04, Math.min(sLow - 0.05, (vpY - h * 0.16 - pillarTop) / pillarSpan));
        const vg = fgPortalG.createLinearGradient(0, pillarTop, 0, h);
        vg.addColorStop(0, "rgba(37, 99, 235, 0)");
        vg.addColorStop(sHigh, "rgba(0, 229, 255, 0.16)");
        vg.addColorStop(sLow, "rgba(240, 248, 255, 0.14)");
        vg.addColorStop(1, "rgba(0, 0, 0, 0)");
        fgPortalG.fillStyle = vg;
        fgPortalG.fillRect(vpX - pillarW, pillarTop, pillarW * 2, pillarSpan);
      }

      // B. Draw all slender Prismatic Obsidian Glass Monoliths back-to-front
      for (let bi = 0; bi < boxes.length; bi += 1) {
        const b = boxes[bi];
        const g = tierCtxs[b.tier];
        const fog = Math.max(0, Math.min(1, (b.zNear - 2.6) / 8.8)); // 0 = fg, 1 = far

        const iBtmNear = proj(b.xInner, 0, b.zNear);
        const iBtmFar = proj(b.xInner, 0, b.zFar);
        const iTopNear = proj(b.xInner, b.H, b.zNear);
        const iTopFar = proj(b.xInner, b.H, b.zFar);
        const oBtmNear = proj(b.xOuter, 0, b.zNear);
        const oTopNear = proj(b.xOuter, b.H, b.zNear);
        const oTopFar = proj(b.xOuter, b.H, b.zFar);

        // Record screen-space crystal facets of nearest monoliths for live prism shimmer
        if (!isDark && b.tier <= 1 && monolithFacets.length < 18) {
          const cx = (iTopNear.x + oTopNear.x + iBtmNear.x + oBtmNear.x) * 0.25;
          const cy = (iTopNear.y + iBtmNear.y) * 0.5;
          const topY = Math.min(iTopNear.y, oTopNear.y, iTopFar.y);
          const botY = Math.max(iBtmNear.y, oBtmNear.y, iBtmFar.y);
          monolithFacets.push({
            sidePts: [iTopNear, iTopFar, iBtmFar, iBtmNear],
            frontPts: [iTopNear, oTopNear, oBtmNear, iBtmNear],
            topY,
            botY,
            cx,
            cy,
            side: b.side,
            tier: b.tier,
            phase: b.zNear * 1.17 + b.side * 1.9 + b.toneShift * 0.4,
            speed: 0.42 + (b.toneShift % 4) * 0.14,
            prismTint: b.side < 0 ? "0, 229, 255" : "255, 59, 154",
          });
        }

        g.save();

        // 1. Inner canal-facing crystal side wall (deep obsidian + sapphire internal refraction)
        const sideGrad = g.createLinearGradient(iTopNear.x, iTopNear.y, iBtmFar.x, iBtmFar.y);
        if (isDark) {
          sideGrad.addColorStop(0, "rgba(7, 8, 16, 0.98)");
          sideGrad.addColorStop(1, "rgba(2, 3, 7, 0.99)");
        } else if (b.tier === 0) {
          sideGrad.addColorStop(0, "rgba(18, 42, 108, 0.34)");
          sideGrad.addColorStop(0.28, "rgba(4, 7, 20, 0.96)");
          sideGrad.addColorStop(1, "rgba(1, 2, 7, 0.99)");
        } else {
          const sa = 0.24 + fog * 0.16;
          sideGrad.addColorStop(0, `rgba(28, 66, 156, ${sa.toFixed(2)})`);
          sideGrad.addColorStop(0.45, "rgba(6, 11, 28, 0.94)");
          sideGrad.addColorStop(1, "rgba(2, 4, 11, 0.97)");
        }
        paintQuad(g, [iTopNear, iTopFar, iBtmFar, iBtmNear]);
        g.fillStyle = sideGrad;
        g.fill();

        // Subtle dark base backing behind translucent glass facets
        if (!isDark) {
          paintQuad(g, [iTopNear, iTopFar, iBtmFar, iBtmNear]);
          const innerBand = g.createLinearGradient(iTopNear.x, iTopNear.y, iTopFar.x, iTopFar.y);
          innerBand.addColorStop(0, "rgba(255, 255, 255, 0.08)");
          innerBand.addColorStop(0.32, "rgba(37, 99, 235, 0.08)");
          innerBand.addColorStop(1, "rgba(0, 0, 0, 0)");
          g.fillStyle = innerBand;
          g.fill();
        }

        // Ultra-fine crystal horizontal specular refraction slits (replaces chunky yellow windows)
        if (!isDark && b.tier <= 1) {
          const slitCount = b.tier === 1 ? Math.min(7, Math.max(3, Math.round(b.H * 4))) : 3;
          for (let si = 0; si < slitCount; si += 1) {
            const winRef = b.sideWins[(si * 3) % Math.max(1, b.sideWins.length)];
            if (!winRef) continue;
            const v0 = Math.min(0.88, Math.max(0.14, winRef.v0));
            const v1 = Math.min(0.92, v0 + 0.012);
            paintQuad(g, [
              proj(b.xInner, b.H * v1, b.zNear + b.zDepth * 0.08),
              proj(b.xInner, b.H * v1, b.zNear + b.zDepth * 0.88),
              proj(b.xInner, b.H * v0, b.zNear + b.zDepth * 0.88),
              proj(b.xInner, b.H * v0, b.zNear + b.zDepth * 0.08),
            ]);
            g.fillStyle =
              si % 3 === 0
                ? "rgba(240, 248, 255, 0.34)"
                : si % 3 === 1
                  ? "rgba(0, 229, 255, 0.28)"
                  : "rgba(255, 218, 178, 0.22)";
            g.fill();
          }
        }

        // 2. Front crystal face (pure deep obsidian + subtle sapphire upper sheen)
        const frontGrad = g.createLinearGradient(iTopNear.x, iTopNear.y, oBtmNear.x, oBtmNear.y);
        if (isDark) {
          frontGrad.addColorStop(0, "rgba(4, 5, 10, 0.99)");
          frontGrad.addColorStop(1, "rgba(1, 2, 6, 0.99)");
        } else if (b.tier === 0) {
          frontGrad.addColorStop(0, "rgba(3, 5, 14, 0.98)");
          frontGrad.addColorStop(0.55, "rgba(2, 3, 9, 0.99)");
          frontGrad.addColorStop(1, "rgba(1, 2, 6, 1)");
        } else {
          frontGrad.addColorStop(0, "rgba(24, 58, 138, 0.28)");
          frontGrad.addColorStop(0.35, "rgba(5, 9, 24, 0.96)");
          frontGrad.addColorStop(1, "rgba(2, 3, 10, 0.99)");
        }
        paintQuad(g, [iTopNear, oTopNear, oBtmNear, iBtmNear]);
        g.fillStyle = frontGrad;
        g.fill();

        // Ultra-fine front horizontal crystal slits on midground monoliths
        if (!isDark && b.tier === 1) {
          const fSlits = Math.min(5, Math.max(2, Math.round(b.H * 2.8)));
          for (let fi = 0; fi < fSlits; fi += 1) {
            const winRef = b.frontWins[(fi * 4) % Math.max(1, b.frontWins.length)];
            if (!winRef) continue;
            const v0 = Math.min(0.86, Math.max(0.18, winRef.v0));
            const v1 = Math.min(0.9, v0 + 0.011);
            const x0 = b.xInner + b.side * (b.xWidth * 0.14);
            const x1 = b.xInner + b.side * (b.xWidth * 0.86);
            paintQuad(g, [
              proj(x0, b.H * v1, b.zNear),
              proj(x1, b.H * v1, b.zNear),
              proj(x1, b.H * v0, b.zNear),
              proj(x0, b.H * v0, b.zNear),
            ]);
            g.fillStyle = fi % 2 === 0 ? "rgba(224, 244, 255, 0.26)" : "rgba(0, 229, 255, 0.22)";
            g.fill();
          }
        }

        // 3. Gleaming Iridescent Beveled Rooftop (pure white-ice leading edge -> cobalt -> obsidian)
        if (b.H < camHeight) {
          const roofGrad = g.createLinearGradient(iTopNear.x, iTopNear.y, oTopFar.x, oTopFar.y);
          if (isDark) {
            roofGrad.addColorStop(0, "rgba(18, 22, 34, 0.96)");
            roofGrad.addColorStop(1, "rgba(5, 7, 14, 0.98)");
          } else {
            const isPrismAmber = b.tier <= 1 && b.toneShift % 3 === 0;
            const isPrismRose = b.tier <= 1 && b.toneShift % 3 === 1;
            roofGrad.addColorStop(0, "rgba(245, 251, 255, 0.88)");
            roofGrad.addColorStop(
              0.24,
              isPrismAmber
                ? "rgba(255, 214, 170, 0.56)"
                : isPrismRose
                  ? "rgba(255, 136, 206, 0.5)"
                  : "rgba(96, 178, 255, 0.62)"
            );
            roofGrad.addColorStop(0.56, "rgba(24, 48, 118, 0.52)");
            roofGrad.addColorStop(1, "rgba(4, 7, 18, 0.96)");
          }
          paintQuad(g, [iTopNear, oTopNear, oTopFar, iTopFar]);
          g.fillStyle = roofGrad;
          g.fill();

          if (b.hasPenthouse) {
            const px0 = b.xInner + b.side * (b.xWidth * 0.22);
            const px1 = b.xInner + b.side * (b.xWidth * 0.72);
            const pz0 = b.zNear + b.zDepth * 0.22;
            const pz1 = b.zNear + b.zDepth * 0.62;
            const pH = b.H + b.penthouseH;
            paintQuad(g, [proj(px0, pH, pz0), proj(px0, pH, pz1), proj(px0, b.H, pz1), proj(px0, b.H, pz0)]);
            g.fillStyle = isDark ? "rgba(8, 10, 18, 0.98)" : "rgba(18, 38, 86, 0.72)";
            g.fill();
            paintQuad(g, [proj(px0, pH, pz0), proj(px1, pH, pz0), proj(px1, b.H, pz0), proj(px0, b.H, pz0)]);
            g.fillStyle = isDark ? "rgba(4, 5, 10, 0.98)" : "rgba(4, 7, 18, 0.96)";
            g.fill();
            paintQuad(g, [proj(px0, pH, pz0), proj(px1, pH, pz0), proj(px1, pH, pz1), proj(px0, pH, pz1)]);
            g.fillStyle = isDark ? "rgba(16, 20, 30, 0.96)" : "rgba(210, 236, 255, 0.58)";
            g.fill();
          }
        }

        // 4. Razor-sharp Optical Glass Bevel Speculars (white -> electric sapphire -> prism rose, NO wireframe!)
        if (!isDark) {
          const edgeAlpha = b.tier === 0 ? 0.92 : b.tier === 1 ? 0.76 : 0.44;
          const eGrad = g.createLinearGradient(iTopNear.x, iTopNear.y, iBtmNear.x, iBtmNear.y);
          eGrad.addColorStop(0, `rgba(255, 255, 255, ${edgeAlpha.toFixed(2)})`);
          eGrad.addColorStop(0.22, `rgba(0, 229, 255, ${(edgeAlpha * 0.78).toFixed(2)})`);
          eGrad.addColorStop(0.54, `rgba(37, 99, 235, ${(edgeAlpha * 0.48).toFixed(2)})`);
          eGrad.addColorStop(0.76, `rgba(255, 59, 154, ${(edgeAlpha * 0.36).toFixed(2)})`);
          eGrad.addColorStop(1, "rgba(37, 99, 235, 0)");
          g.strokeStyle = eGrad;
          g.lineWidth = b.tier === 0 ? 1.5 : 1.1;
          g.beginPath();
          g.moveTo(iTopNear.x, iTopNear.y);
          g.lineTo(iBtmNear.x, iBtmNear.y);
          g.stroke();

          if (b.H < camHeight) {
            const topEdge = g.createLinearGradient(iTopNear.x, iTopNear.y, oTopNear.x, oTopNear.y);
            topEdge.addColorStop(0, `rgba(255, 255, 255, ${edgeAlpha.toFixed(2)})`);
            topEdge.addColorStop(0.55, `rgba(140, 210, 255, ${(edgeAlpha * 0.46).toFixed(2)})`);
            topEdge.addColorStop(1, "rgba(37, 99, 235, 0)");
            g.strokeStyle = topEdge;
            g.lineWidth = b.tier === 0 ? 1.35 : 1.0;
            g.beginPath();
            g.moveTo(iTopNear.x, iTopNear.y);
            g.lineTo(oTopNear.x, oTopNear.y);
            g.stroke();

            const depthEdge = g.createLinearGradient(iTopNear.x, iTopNear.y, iTopFar.x, iTopFar.y);
            depthEdge.addColorStop(0, `rgba(255, 255, 255, ${(edgeAlpha * 0.85).toFixed(2)})`);
            depthEdge.addColorStop(0.65, `rgba(0, 229, 255, ${(edgeAlpha * 0.3).toFixed(2)})`);
            depthEdge.addColorStop(1, "rgba(0, 229, 255, 0)");
            g.strokeStyle = depthEdge;
            g.lineWidth = 1.0;
            g.beginPath();
            g.moveTo(iTopNear.x, iTopNear.y);
            g.lineTo(iTopFar.x, iTopFar.y);
            g.stroke();
          }
        }

        // 5. Minimal architectural glass spire antenna
        if (b.antennaH > 0 && fog < 0.78) {
          const ax = b.xInner + b.side * (b.xWidth * 0.48);
          const az = b.zNear + b.zDepth * 0.36;
          const base = proj(ax, b.H, az);
          const tip = proj(ax, b.H + b.antennaH, az);
          g.strokeStyle = isDark
            ? "rgba(86, 92, 112, 0.28)"
            : b.tier === 0
              ? "rgba(210, 232, 255, 0.48)"
              : "rgba(128, 192, 255, 0.38)";
          g.lineWidth = 0.85;
          g.beginPath();
          g.moveTo(base.x, base.y);
          g.lineTo(tip.x, tip.y);
          for (let cb = 1; cb <= b.crossbars; cb += 1) {
            const cy = b.H + b.antennaH * (0.45 + cb * 0.18);
            const halfW = b.xWidth * (0.28 - cb * 0.06);
            const cl = proj(ax - halfW, cy, az);
            const cr = proj(ax + halfW, cy, az);
            g.moveTo(cl.x, cl.y);
            g.lineTo(cr.x, cr.y);
          }
          g.stroke();
        }

        g.restore();
      }

      // C. Crisp optical tier composite (foreground RAZOR SHARP — zero muddy heavy fog!)
      const tierFx = isDark
        ? [
            { idx: 2, blur: 2.0, alpha: 0.56 },
            { idx: 1, blur: 0.8, alpha: 0.82 },
            { idx: 0, blur: 0, alpha: 0.96 },
          ]
        : [
            { idx: 2, blur: 2.0, alpha: 0.68 },
            { idx: 1, blur: 0.8, alpha: 0.9 },
            { idx: 0, blur: 0, alpha: 0.98 },
          ];

      for (let ti = 0; ti < tierFx.length; ti += 1) {
        const fx = tierFx[ti];
        outG.save();
        outG.filter = fx.blur > 0 ? `blur(${fx.blur}px)` : "none";
        outG.globalAlpha = fx.alpha;
        outG.drawImage(tierCanvases[fx.idx], 0, 0);
        outG.restore();
      }

      return out;
    };

    skylineLitCanvas = paintSkylineCanvas(false);
    skylineDarkCanvas = paintSkylineCanvas(true);

    // 4. Soft canal water reflections anchored to bright LED signs along left & right banks
    reflections = [];
    boxes.forEach((b) => {
      if (!b.ledSign || b.rowIdx > 1 || b.zNear > 8.6) return;
      const pQuay = proj(b.xInner, 0, b.zNear);
      if (pQuay.y > h - 8) return;
      const baseY = Math.max(waterStartY, pQuay.y);
      reflections.push({
        x: pQuay.x + b.side * 6,
        w: Math.max(16, (focal / b.zNear) * 0.36),
        baseY,
        depth: Math.max(20, (h - baseY) * (0.62 + rand() * 0.3)),
        color: b.ledSign.rgb,
        isHero: b.zNear < 5.8,
        speed: 0.9 + rand() * 1.1,
        phase: rand() * Math.PI * 2,
        alpha: 0.1 + (1 - Math.min(1, b.zNear / 9)) * 0.1,
      });
    });
    // Guarantee subtle ambient shimmer on both banks even if few signs are low
    for (let s = 0; s < 2; s += 1) {
      const side = s === 0 ? -1 : 1;
      for (let i = 0; i < 3; i += 1) {
        const z = 5.0 + i * 1.9;
        const pQuay = proj(side * 1.72, 0, z);
        const baseY = Math.max(waterStartY, pQuay.y);
        reflections.push({
          x: pQuay.x,
          w: Math.max(18, (focal / z) * 0.44),
          baseY,
          depth: Math.max(20, (h - baseY) * 0.72),
          color: side < 0 ? "0, 229, 255" : "255, 46, 147",
          isHero: false,
          speed: 0.85 + rand() * 1.0,
          phase: rand() * Math.PI * 2,
          alpha: 0.08,
        });
      }
    }
  }

  function drawHorizonReflections(now, isFrozen, isGlitching) {
    if (!skylineLitCanvas || !skylineDarkCanvas) return;
    if (!isFrozen) {
      lastRippleTime = now * 0.0012;
    }
    const rippleT = lastRippleTime;
    const dimMult = isFrozen ? 0.28 : isGlitching ? 0.62 : 1;

    // 1. Single drawImage() blit for 3D high-angle Obsidian Crystal Monoliths (blackout swap at 00:00:00!)
    const useDark = isFrozen || (isGlitching && Math.random() < 0.78);
    ctx.drawImage(useDark ? skylineDarkCanvas : skylineLitCanvas, 0, 0, width, skylineCanvasH);

    // 1B. Live Animated Prismatic Dispersion Shimmer across nearest crystal monolith facets
    if (!useDark && hwTier.shimmer && monolithFacets.length) {
      const tShimmer = now * 0.00055;
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      for (let fi = 0; fi < monolithFacets.length; fi += 1) {
        const f = monolithFacets[fi];
        const span = Math.max(24, f.botY - f.topY);
        const sweep = 0.5 + 0.5 * Math.sin(tShimmer * f.speed * Math.PI + f.phase);
        const bandY = f.topY + span * (0.1 + sweep * 0.76);
        const bandH = Math.max(26, span * 0.26);

        let cursorBoost = 0;
        if (pointer.alpha > 0.02) {
          const dist = Math.hypot(f.cx - pointer.sx, f.cy - pointer.sy);
          if (dist < 260) {
            cursorBoost = (1 - dist / 260) * pointer.alpha * 0.22;
          }
        }

        const strength = (f.tier === 0 ? 0.24 : 0.18) + cursorBoost;
        ctx.save();
        ctx.beginPath();
        const sp = f.sidePts;
        ctx.moveTo(sp[0].x, sp[0].y);
        for (let k = 1; k < sp.length; k += 1) ctx.lineTo(sp[k].x, sp[k].y);
        ctx.closePath();
        ctx.clip();

        const sg = ctx.createLinearGradient(0, bandY - bandH * 0.5, 0, bandY + bandH * 0.5);
        sg.addColorStop(0, "rgba(0, 0, 0, 0)");
        sg.addColorStop(0.24, `rgba(37, 99, 235, ${(strength * 0.85).toFixed(3)})`);
        sg.addColorStop(0.46, `rgba(255, 255, 255, ${(strength * 0.92).toFixed(3)})`);
        sg.addColorStop(0.68, `rgba(${f.prismTint}, ${(strength * 0.78).toFixed(3)})`);
        sg.addColorStop(0.84, `rgba(255, 198, 138, ${(strength * 0.36).toFixed(3)})`);
        sg.addColorStop(1, "rgba(0, 0, 0, 0)");
        ctx.fillStyle = sg;
        ctx.fillRect(0, bandY - bandH * 0.5, width, bandH);
        ctx.restore();

        if (cursorBoost > 0.04) {
          ctx.save();
          ctx.beginPath();
          const fp = f.frontPts;
          ctx.moveTo(fp[0].x, fp[0].y);
          for (let k = 1; k < fp.length; k += 1) ctx.lineTo(fp[k].x, fp[k].y);
          ctx.closePath();
          ctx.fillStyle = `rgba(140, 210, 255, ${(cursorBoost * 0.55).toFixed(3)})`;
          ctx.fill();
          ctx.restore();
        }
      }
      ctx.restore();
    }

    // Slow blinking rooftop crimson aviation beacons
    for (let i = 0; i < skylineBeacons.length; i += 1) {
      const bc = skylineBeacons[i];
      const pulse = 0.25 + 0.75 * Math.max(0, Math.sin(now * 0.0022 + bc.phase));
      ctx.fillStyle = `rgba(255, 42, 85, ${(pulse * 0.9).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(bc.x, bc.y, bc.size || 1.5, 0, Math.PI * 2);
      ctx.fill();
      if (pulse > 0.6) {
        ctx.fillStyle = `rgba(255, 42, 85, ${((pulse - 0.6) * 0.56).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(bc.x, bc.y, (bc.size || 1.5) * 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 2. Canal horizon blends organically via underwater glow smudges & broken ripples (no hard horizontal seam line).

    // 3A. Soft elliptical blurred underwater glow smudges (reuses pre-rendered bokehSprites)
    if (bokehSprites.length) {
      for (let i = 0; i < reflections.length; i += 1) {
        const r = reflections[i];
        const smudgeAlpha = (r.isHero ? 0.1 : 0.06) * dimMult;
        if (smudgeAlpha < 0.008) continue;

        const gx = isGlitching ? (bands[i % bands.length]?.dx || 0) * 0.4 : 0;
        const cx = r.x + gx;
        const cy = r.baseY + r.depth * 0.35;
        const radX = Math.max(24, r.w * 1.15);
        const spriteIdx = isGlitching && i % 3 === 0 ? 3 : r.color.startsWith("255") ? 3 : 1;
        const sprite = bokehSprites[spriteIdx % bokehSprites.length];

        ctx.save();
        ctx.translate(cx, cy);
        ctx.scale(1, 0.38);
        ctx.globalAlpha = smudgeAlpha;
        ctx.drawImage(sprite, -radX, -radX, radX * 2, radX * 2);
        ctx.restore();
      }
    }

    // 3B. Subtle, broken, painterly horizontal ripple strokes (calm open center canal)
    ctx.lineCap = "round";
    for (let i = 0; i < reflections.length; i += 1) {
      const r = reflections[i];
      const normX = r.x / width;
      const centerDip = normX > 0.36 && normX < 0.64 ? 0.56 : 1;
      const color = isGlitching && i % 3 === 0 ? "255, 23, 68" : r.color;
      for (let dy = 4; dy < r.depth; dy += 7.5) {
        const y = r.baseY + dy;
        if (y > height) break;
        const vFade = 1 - dy / r.depth;
        const shimmer = 0.5 + 0.5 * Math.sin(dy * 0.32 - rippleT * 2.1 + r.phase);
        const rowAlpha = Math.min(0.22, r.alpha * 1.05 * vFade * shimmer * dimMult * centerDip);
        if (rowAlpha < 0.012) continue;

        const widthWave = 0.55 + 0.45 * Math.sin(dy * 0.42 + r.phase * 1.3);
        const sway1 =
          Math.sin(dy * 0.14 + rippleT * r.speed + r.phase) * (2.2 + (1 - vFade) * 7.5);
        const sway2 =
          Math.cos(dy * 0.21 - rippleT * r.speed * 1.2 + r.phase * 1.9) * (3.5 + (1 - vFade) * 8);
        const glitchDx = isGlitching ? (bands[i % bands.length]?.dx || 0) * 0.45 : 0;

        const w1 = r.w * (0.38 + (1 - vFade) * 0.48) * widthWave;
        const x1 = r.x + sway1 + glitchDx;
        ctx.strokeStyle = `rgba(${color}, ${rowAlpha.toFixed(3)})`;
        ctx.lineWidth = 1.6 + (1 - vFade) * 0.8;
        ctx.beginPath();
        ctx.moveTo(x1 - w1 * 0.5, y);
        ctx.lineTo(x1 + w1 * 0.5, y);
        ctx.stroke();

        if (shimmer > 0.35) {
          const w2 = r.w * 0.32 * (0.6 + 0.4 * Math.sin(dy * 0.55 + r.phase));
          const x2 = r.x + sway2 + glitchDx + (dy % 9 < 4.5 ? -w1 * 0.42 : w1 * 0.42);
          ctx.strokeStyle = `rgba(${color}, ${(rowAlpha * 0.62).toFixed(3)})`;
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(x2 - w2 * 0.5, y + 1.5);
          ctx.lineTo(x2 + w2 * 0.5, y + 1.5);
          ctx.stroke();
        }
      }
    }
  }

  function drawSignalWave(now, isFrozen, isGlitching, isReleasing) {
    const waveY = height * 0.53;
    const spanFrac = width < 520 ? 0.88 : 0.78;
    const halfSpan = (width * spanFrac) * 0.5;
    const startX = width * 0.5 - halfSpan;
    const endX = width * 0.5 + halfSpan;
    const steps = width < 520 ? 64 : 96;
    const curveDrop = width < 520 ? 12 : 20;

    const arcYAt = (frac) => {
      const u = (frac - 0.5) * 2;
      return waveY + u * u * curveDrop;
    };

    const makePrismGrad = (alphaScale = 1) => {
      const g = ctx.createLinearGradient(startX, waveY, endX, waveY);
      g.addColorStop(0, "rgba(37, 99, 235, 0)");
      g.addColorStop(0.22, `rgba(37, 99, 235, ${(0.55 * alphaScale).toFixed(3)})`);
      g.addColorStop(0.4, `rgba(0, 229, 255, ${(0.88 * alphaScale).toFixed(3)})`);
      g.addColorStop(0.5, `rgba(255, 255, 255, ${(0.96 * alphaScale).toFixed(3)})`);
      g.addColorStop(0.6, `rgba(255, 59, 154, ${(0.84 * alphaScale).toFixed(3)})`);
      g.addColorStop(0.78, `rgba(37, 99, 235, ${(0.5 * alphaScale).toFixed(3)})`);
      g.addColorStop(1, "rgba(37, 99, 235, 0)");
      return g;
    };

    const makeSolidGrad = (rgb, peakAlpha) => {
      const g = ctx.createLinearGradient(startX, waveY, endX, waveY);
      g.addColorStop(0, `rgba(${rgb}, 0)`);
      g.addColorStop(0.2, `rgba(${rgb}, ${peakAlpha})`);
      g.addColorStop(0.8, `rgba(${rgb}, ${peakAlpha})`);
      g.addColorStop(1, `rgba(${rgb}, 0)`);
      return g;
    };

    if (isFrozen) {
      // Snaps straight into a razor-sharp dead crimson flatline + glowing alert ring
      ctx.strokeStyle = makeSolidGrad("255, 23, 68", 0.92);
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(startX, waveY);
      ctx.lineTo(endX, waveY);
      ctx.stroke();

      ctx.fillStyle = "rgba(255, 23, 68, 0.98)";
      ctx.beginPath();
      ctx.arc(width * 0.5, waveY, 3.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "rgba(255, 59, 154, 0.48)";
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.arc(width * 0.5, waveY, 10, 0, Math.PI * 2);
      ctx.stroke();
      return;
    }

    if (isGlitching) {
      // Jagged cyan + crimson glitch shear spikes
      const drawSpike = (rgb, alpha, shiftX, seedOffset) => {
        ctx.strokeStyle = makeSolidGrad(rgb, alpha);
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        for (let i = 0; i <= steps; i += 1) {
          const frac = i / steps;
          const x = startX + frac * (endX - startX) + shiftX;
          const env = Math.sin(frac * Math.PI);
          const spike = (Math.sin(now * 0.08 + i * 1.9 + seedOffset) * 14 + (Math.random() - 0.5) * 16) * env;
          const y = arcYAt(frac) + spike;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      };
      drawSpike("0, 229, 255", 0.58, -5, 1.4);
      drawSpike("255, 23, 68", 0.9, 0, 0);
      return;
    }

    // Sculpted Luminous Horizon Arc (3 additive passes) + breathing Prism Core
    const pulse = 0.88 + 0.12 * Math.sin(now * 0.0022);
    const releaseBoost = isReleasing ? 1.45 : 1;
    const centerX = width * 0.5;
    let pointerBoost = 0;
    if (pointer.alpha > 0.02) {
      const dist = Math.hypot(pointer.sx - centerX, pointer.sy - waveY);
      if (dist < 240) pointerBoost = (1 - dist / 240) * pointer.alpha * 0.55;
    }
    const power = pulse * releaseBoost + pointerBoost;

    const traceArc = () => {
      ctx.beginPath();
      for (let i = 0; i <= steps; i += 1) {
        const frac = i / steps;
        const x = startX + frac * (endX - startX);
        const y = arcYAt(frac);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
    };

    ctx.save();
    ctx.globalCompositeOperation = "lighter";

    // Pass 1: Wide atmospheric sapphire-cyan-rose halo
    ctx.strokeStyle = makePrismGrad(0.24 * Math.min(1.5, power));
    ctx.lineWidth = 14;
    traceArc();
    ctx.stroke();

    // Pass 2: Crisp mid prism ribbon
    ctx.strokeStyle = makePrismGrad(0.56 * Math.min(1.4, power));
    ctx.lineWidth = 3.2;
    traceArc();
    ctx.stroke();

    // Pass 3: Razor-sharp optical white filament
    ctx.strokeStyle = makeSolidGrad("255, 255, 255", Math.min(0.98, 0.88 * power));
    ctx.lineWidth = 1.15;
    traceArc();
    ctx.stroke();

    // Center Prism Core flare + crisp 4-point optical star cross
    const coreR = (width < 520 ? 34 : 56) * (0.94 + 0.1 * pulse + pointerBoost * 0.35);
    const cg = ctx.createRadialGradient(centerX, waveY, 0.5, centerX, waveY, coreR);
    cg.addColorStop(0, `rgba(255, 255, 255, ${Math.min(0.95, 0.72 * power).toFixed(3)})`);
    cg.addColorStop(0.22, `rgba(0, 229, 255, ${Math.min(0.6, 0.34 * power).toFixed(3)})`);
    cg.addColorStop(0.48, `rgba(255, 59, 154, ${Math.min(0.32, 0.16 * power).toFixed(3)})`);
    cg.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.arc(centerX, waveY, coreR, 0, Math.PI * 2);
    ctx.fill();

    // Crisp horizontal & vertical star glint
    const starW = (width < 520 ? 36 : 64) * (1 + pointerBoost * 0.5);
    const starH = (width < 520 ? 12 : 20) * (1 + pointerBoost * 0.45);
    const hGrad = ctx.createLinearGradient(centerX - starW, waveY, centerX + starW, waveY);
    hGrad.addColorStop(0, "rgba(255, 255, 255, 0)");
    hGrad.addColorStop(0.5, `rgba(255, 255, 255, ${Math.min(0.95, 0.85 * power).toFixed(3)})`);
    hGrad.addColorStop(1, "rgba(255, 255, 255, 0)");
    ctx.fillStyle = hGrad;
    ctx.fillRect(centerX - starW, waveY - 0.7, starW * 2, 1.4);

    const vGrad = ctx.createLinearGradient(centerX, waveY - starH, centerX, waveY + starH);
    vGrad.addColorStop(0, "rgba(255, 255, 255, 0)");
    vGrad.addColorStop(0.5, `rgba(235, 246, 255, ${Math.min(0.85, 0.65 * power).toFixed(3)})`);
    vGrad.addColorStop(1, "rgba(255, 255, 255, 0)");
    ctx.fillStyle = vGrad;
    ctx.fillRect(centerX - 0.6, waveY - starH, 1.2, starH * 2);

    ctx.restore();
  }

  function sampleWordPoints(w, h) {
    const ow = Math.max(320, Math.floor(w));
    const oh = Math.max(220, Math.floor(h));
    const off = document.createElement("canvas");
    const offCtx = off.getContext("2d");
    off.width = ow;
    off.height = oh;

    const word = "NOCTURNE";
    const isMobile = w < 520;
    const scaleX = 1.0;
    const scaleY = isMobile ? 1.28 : 1.38;
    const targetSpan = (isMobile ? ow * 0.86 : ow * 0.72) / scaleX;

    let fontSize = Math.min(oh * (isMobile ? 0.22 : 0.25), isMobile ? 68 : 138);
    fontSize = Math.max(34, fontSize);

    offCtx.textBaseline = "middle";
    offCtx.textAlign = "left";
    offCtx.fillStyle = "#ffffff";

    const measureWord = (size) => {
      offCtx.font = `800 ${Math.round(size)}px "Syne", "Space Grotesk", sans-serif`;
      const tracking = size * (isMobile ? 0.03 : 0.045);
      let total = 0;
      const widths = [];
      for (let i = 0; i < word.length; i += 1) {
        const cw = offCtx.measureText(word[i]).width;
        widths.push(cw);
        total += cw + (i < word.length - 1 ? tracking : 0);
      }
      return { total, widths, tracking };
    };

    let measured = measureWord(fontSize);
    if (measured.total > targetSpan && measured.total > 0) {
      fontSize = Math.max(26, fontSize * (targetSpan / measured.total));
      measured = measureWord(fontSize);
    }

    // Clamp vertically so the balanced wordmark fits cleanly between flanking monoliths
    const maxUnscaledHeight = (oh * 0.36) / scaleY;
    if (fontSize * 0.82 > maxUnscaledHeight && maxUnscaledHeight > 22) {
      fontSize = Math.max(24, maxUnscaledHeight / 0.82);
      measured = measureWord(fontSize);
    }

    const centerY = isMobile ? oh * 0.355 : oh * 0.365;
    offCtx.clearRect(0, 0, ow, oh);
    offCtx.save();
    offCtx.translate(ow / 2, centerY);
    offCtx.scale(scaleX, scaleY);

    let cursorX = -measured.total / 2;
    for (let i = 0; i < word.length; i += 1) {
      offCtx.fillText(word[i], cursorX, 0);
      cursorX += measured.widths[i] + measured.tracking;
    }
    offCtx.restore();

    const data = offCtx.getImageData(0, 0, ow, oh).data;
    const minY = Math.max(0, Math.floor(oh * 0.05));
    const maxY = Math.min(oh - 1, Math.ceil(oh * 0.78));

    // Binary occupancy mask over full canvas dimensions for fast rim detection
    const mask = new Uint8Array(ow * oh);
    const opaqueX = [];
    const opaqueY = [];
    let actualMinX = ow;
    let actualMaxX = 0;
    let actualMinY = maxY;
    let actualMaxY = minY;

    // Sample pixel coordinates at step 1 for crisp zero-grid organic selection
    for (let y = minY; y <= maxY; y += 1) {
      const rowOffset = y * ow;
      for (let x = 0; x < ow; x += 1) {
        if (data[(rowOffset + x) * 4 + 3] > 125) {
          mask[rowOffset + x] = 1;
          if ((x & 1) === 0 || (y & 1) === 0) {
            opaqueX.push(x);
            opaqueY.push(y);
          }
          if (x < actualMinX) actualMinX = x;
          if (x > actualMaxX) actualMaxX = x;
          if (y < actualMinY) actualMinY = y;
          if (y > actualMaxY) actualMaxY = y;
        }
      }
    }

    const totalOpaque = opaqueX.length;
    if (!totalOpaque) {
      return { pts: [], bandCount: 6 };
    }

    const spanX = Math.max(1, actualMaxX - actualMinX);
    const spanY = Math.max(1, actualMaxY - actualMinY);
    const rimRadius = isMobile ? 2 : 3;

    // Detect outer contour AND approximate outward 2D surface normal from occupancy mask
    const getEdgeInfo = (x, y) => {
      if (x < rimRadius || x >= ow - rimRadius || y < rimRadius || y >= oh - rimRadius) {
        return { rim: true, facingKey: 1 };
      }
      const l = mask[y * ow + (x - rimRadius)];
      const r = mask[y * ow + (x + rimRadius)];
      const u = mask[(y - rimRadius) * ow + x];
      const d = mask[(y + rimRadius) * ow + x];
      const ul = mask[(y - rimRadius) * ow + (x - rimRadius)];
      const ur = mask[(y - rimRadius) * ow + (x + rimRadius)];
      const dl = mask[(y + rimRadius) * ow + (x - rimRadius)];
      const dr = mask[(y + rimRadius) * ow + (x + rimRadius)];
      const rim = !(l && r && u && d && ul && ur && dl && dr);
      if (!rim) return { rim: false, facingKey: 0 };

      // Outward normal points toward empty space (where mask === 0)
      const nx = (l - r) + (ul - ur + dl - dr) * 0.5;
      const ny = (u - d) + (ul - dl + ur - dr) * 0.5;
      const len = Math.hypot(nx, ny);
      if (len < 0.01) return { rim: true, facingKey: 0 };
      // Dot product with overhead-slight-left Key Light direction (-0.22, -0.97)
      const facingKey = (nx / len) * -0.22 + (ny / len) * -0.97;
      return { rim: true, facingKey };
    };

    // Balanced overhead 3-Point Studio Lighting so NOC matches TURNE's contrast evenly
    const getField = (x, y) => {
      const nx = (x - actualMinX) / spanX;
      const ny = (y - actualMinY) / spanY;
      const topGrad = Math.pow(1 - ny, 1.25);
      const subtleWave = 0.5 + 0.5 * Math.sin(nx * 5.2 + ny * 1.6);
      const centerBell = Math.exp(-Math.pow((nx - 0.5) / 0.36, 2));
      const bottomBounce = Math.pow(Math.max(0, (ny - 0.68) / 0.32), 1.7) * (0.2 + 0.24 * centerBell);
      const light = topGrad * 0.8 + subtleWave * 0.09 + bottomBounce;
      return { nx, ny, light: Math.max(0, Math.min(1, light)) };
    };

    hwTier = getHardwareTier(w);
    const targetTotal = hwTier.targetTotal;
    const bodyTarget = Math.round(targetTotal * 0.94);
    const haloTarget = targetTotal - bodyTarget;
    const bandCount = 6;

    const pts = [];
    const rimCacheX = [];
    const rimCacheY = [];

    // Physical 3-Point Studio Sampling:
    // - Key-lit rim & interior: solid pure white at rest (shatters on hover)
    // - Shadowed rim: unbroken delicate contour so every stroke (R, N, E) reads crisply
    // - Penumbra & core shadow: smooth falloff into readable airy micro-sand
    const maxAttempts = bodyTarget * 16;
    let attempts = 0;
    while (pts.length < bodyTarget && attempts < maxAttempts) {
      attempts += 1;
      const idx = Math.floor(Math.random() * totalOpaque);
      const x = opaqueX[idx];
      const y = opaqueY[idx];
      const { rim, facingKey } = getEdgeInfo(x, y);
      if (rim && rimCacheX.length < 3600) {
        rimCacheX.push(x);
        rimCacheY.push(y);
      }

      const { light } = getField(x, y);
      let weight;
      let jitter;
      let bucketIdx;
      let size;
      let driftScale;

      if (rim && (light > 0.52 || facingKey > 0.25)) {
        // A. Key-lit rim & upper-left bevel
        weight = 1;
        jitter = isMobile ? 0.28 : 0.36;
        bucketIdx = 0;
        size = (isMobile ? 1.65 : 2.15) + Math.random() * 0.65;
        driftScale = 0.04;
      } else if (rim) {
        // B. Shadowed rim & bottom bounce rim (guarantees unbroken readable letters)
        weight = 0.88;
        jitter = isMobile ? 0.32 : 0.42;
        bucketIdx = 3;
        size = (isMobile ? 0.95 : 1.15) + Math.random() * 0.4;
        driftScale = 0.12;
      } else if (light > 0.56) {
        // C. Solid key-lit interior
        weight = 1;
        jitter = isMobile ? 0.34 : 0.42;
        bucketIdx = 0;
        size = (isMobile ? 1.6 : 2.05) + Math.random() * 0.75;
        driftScale = 0.05;
      } else if (light >= 0.34) {
        // D. Smooth midtone penumbra
        const tMid = (light - 0.34) / 0.22;
        weight = 0.34 + tMid * 0.58;
        jitter = isMobile ? 0.85 : 1.05;
        bucketIdx = Math.random() < tMid * 0.6 ? 0 : 1;
        size = 0.95 + tMid * 0.65 + Math.random() * 0.35;
        driftScale = 0.2;
      } else {
        // E. Core shadow interior (visibly sparser while keeping shapes legible)
        weight = 0.16 + (light / 0.34) * 0.18;
        jitter = isMobile ? 1.25 : 1.55;
        bucketIdx = Math.random() < 0.22 ? 4 : 2;
        size = 0.65 + Math.random() * 0.42;
        driftScale = 0.38;
      }

      if (Math.random() > weight) continue;

      const tx = x + (Math.random() - 0.5) * jitter;
      const ty = y + (Math.random() - 0.5) * jitter;
      const normY = (ty - actualMinY) / spanY;
      const band = Math.min(bandCount - 1, Math.max(0, Math.floor(normY * bandCount)));

      pts.push({
        tx,
        ty,
        band,
        bucketIdx,
        size: size * 1.15,
        driftScale,
        spring: rim ? 0.072 + Math.random() * 0.025 : 0.052 + Math.random() * 0.03,
        repelScale: rim ? 0.8 + Math.random() * 0.35 : 0.95 + Math.random() * 0.5,
      });
    }

    // 2. Whisper-light white halo dust scattered outward from rim contours
    const rimCount = rimCacheX.length;
    if (rimCount > 0) {
      const maxHaloDist = isMobile ? 14 : 26;
      for (let i = 0; i < haloTarget; i += 1) {
        const ri = Math.floor(Math.random() * rimCount);
        const rx = rimCacheX[ri];
        const ry = rimCacheY[ri];
        const angle = Math.random() * Math.PI * 2;
        const dist = Math.pow(Math.random(), 2.2) * maxHaloDist;
        const tx = rx + Math.cos(angle) * dist;
        const ty = ry + Math.sin(angle) * dist;
        const normY = Math.max(0, Math.min(1, (ty - actualMinY) / spanY));
        const band = Math.min(bandCount - 1, Math.max(0, Math.floor(normY * bandCount)));

        pts.push({
          tx,
          ty,
          band,
          bucketIdx: 4,
          size: (0.55 + Math.random() * 0.35) * 1.15,
          driftScale: 0.72,
          spring: 0.045 + Math.random() * 0.024,
          repelScale: 1.15 + Math.random() * 0.35,
        });
      }
    }

    return { pts, bandCount };
  }

  function rebuild() {
    const rect = canvas.getBoundingClientRect();
    const w = Math.floor(rect.width || canvas.clientWidth || 0);
    const h = Math.floor(rect.height || canvas.clientHeight || 0);
    if (w < 10 || h < 10) {
      ready = false;
      return;
    }

    dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    width = w;
    height = h;
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const sampled = sampleWordPoints(w, h);
    if (!sampled.pts.length) {
      if (fallbackTitleEl) fallbackTitleEl.classList.add("is-visible");
      ready = false;
      return;
    }
    if (fallbackTitleEl) fallbackTitleEl.classList.remove("is-visible");

    buckets = [[], [], [], [], []];
    bands = Array.from({ length: sampled.bandCount }, () => ({ dx: 0, dy: 0 }));

    particles = sampled.pts.map((pt, i) => {
      const existing = particles[i];
      const p = {
        tx: pt.tx,
        ty: pt.ty,
        x: existing ? existing.x : pt.tx + (Math.random() - 0.5) * 110,
        y: existing ? existing.y : pt.ty + (Math.random() - 0.5) * 80,
        vx: 0,
        vy: 0,
        size: pt.size,
        driftScale: pt.driftScale ?? 0.3,
        spring: pt.spring,
        repelScale: pt.repelScale,
        phase: Math.random() * Math.PI * 2,
        band: pt.band,
        bucketIdx: pt.bucketIdx,
      };
      buckets[pt.bucketIdx].push(p);
      return p;
    });

    buildRain(w, h);
    buildHorizon(w, h);
    buildLightCurtains(w, h);
    buildBokehAndGlass(w, h);
    ready = true;
  }

  function setAnomalyUI(active) {
    if (heroSection) heroSection.classList.toggle("is-anomaly", active);
    if (clockBtn) clockBtn.classList.toggle("is-anomaly", active);
    if (clockStateEl) clockStateEl.textContent = active ? "SYNC LOST" : "EVE SYNC";
    if (anomalyLogEl) {
      anomalyLogEl.textContent = active
        ? "// 00:00:00 · 1.00s UNRECORDED — EVE BLIND SPOT //"
        : "";
    }
  }

  function randomizeGlitchBands() {
    for (let i = 0; i < bands.length; i += 1) {
      const hit = Math.random() < 0.72;
      const mag = width < 520 ? 10 + Math.random() * 22 : 16 + Math.random() * 30;
      bands[i].dx = hit ? (Math.random() < 0.5 ? -1 : 1) * mag : 0;
      bands[i].dy = hit ? (Math.random() - 0.5) * 5 : 0;
    }
  }

  let lastGlitchStep = 0;

  function frame(now) {
    if (paused || !inView || document.hidden) {
      rafId = 0;
      lastFrameAt = 0;
      return;
    }
    if (!ready) {
      rafId = requestAnimationFrame(frame);
      return;
    }
    if (lastFrameAt && now - lastFrameAt < 15.5) {
      rafId = requestAnimationFrame(frame);
      return;
    }
    const dtMs = lastFrameAt ? Math.min(34, Math.max(8, now - lastFrameAt)) : 16.667;
    lastFrameAt = now;
    const dtScale = dtMs / 16.667;

    const cycleMs = (now - cycleStartAt) % CYCLE_MS;
    const clockStr = formatSimClock(cycleMs);
    if (clockTimeEl && clockStr !== lastClockStr) {
      lastClockStr = clockStr;
      clockTimeEl.textContent = clockStr;
    }

    // Audio countdown ticks at 23:59:57 / 58 / 59
    if (
      (clockStr === "23:59:57" || clockStr === "23:59:58" || clockStr === "23:59:59") &&
      clockStr !== lastTickSec
    ) {
      lastTickSec = clockStr;
      if (audioCallbacks && typeof audioCallbacks.onCountdownTick === "function") {
        audioCallbacks.onCountdownTick(60 - Number(clockStr.slice(-2)));
      }
    } else if (clockStr === "00:00:00") {
      lastTickSec = "";
    }

    const isAnomaly = cycleMs >= ANOMALY_START_MS && cycleMs < ANOMALY_END_MS;
    const anomalyElapsed = isAnomaly ? cycleMs - ANOMALY_START_MS : 0;
    const isFrozen = isAnomaly && anomalyElapsed < ANOMALY_FREEZE_MS;
    const isGlitching =
      isAnomaly && anomalyElapsed >= ANOMALY_FREEZE_MS && anomalyElapsed < ANOMALY_RELEASE_MS;
    const isReleasing = isAnomaly && anomalyElapsed >= ANOMALY_RELEASE_MS;

    const currentAudioPhase = isFrozen
      ? "freeze"
      : isGlitching
        ? "glitch"
        : isReleasing
          ? "release"
          : "normal";
    if (currentAudioPhase !== lastAudioPhase) {
      lastAudioPhase = currentAudioPhase;
      if (audioCallbacks && typeof audioCallbacks.onAnomalyPhase === "function") {
        audioCallbacks.onAnomalyPhase(currentAudioPhase);
      }
    }

    if (isAnomaly !== wasAnomaly) {
      wasAnomaly = isAnomaly;
      setAnomalyUI(isAnomaly);
      if (!isAnomaly) {
        wasReleased = false;
        bands.forEach((b) => {
          b.dx = 0;
          b.dy = 0;
        });
      }
    }

    if (isGlitching && now - lastGlitchStep > 95) {
      lastGlitchStep = now;
      randomizeGlitchBands();
    }

    if (isReleasing && !wasReleased) {
      wasReleased = true;
      bands.forEach((b) => {
        b.dx = 0;
        b.dy = 0;
      });
      for (const p of particles) {
        p.vx += (Math.random() - 0.5) * 6.5;
        p.vy += (Math.random() - 0.5) * 4.5;
      }
    }

    // Rare micro-glitch slice during normal time for live cyberpunk grit
    if (!isAnomaly && now > microGlitchUntil && Math.random() < 0.008) {
      microGlitchUntil = now + 110;
      microGlitchBand = {
        y: height * (0.14 + Math.random() * 0.4),
        h: 2 + Math.random() * 3,
        dx: (Math.random() - 0.5) * 18,
      };
    }

    ctx.clearRect(0, 0, width, height);

    // Layer 0: Clean optical bokeh + Vertical Light Curtains (blacks out at 00:00:00!)
    drawBokeh(now, isFrozen, isGlitching, isReleasing, dtScale);
    drawLightCurtains(now, isFrozen, isGlitching);

    // Layer A: Obsidian Crystal Glass Monoliths + live prism shimmer & water reflections
    drawHorizonReflections(now, isFrozen, isGlitching);

    // Interactive Cursor Prism Spotlight (illuminates crystal facets & particle wordmark)
    drawCursorSpotlight(isAnomaly);

    // Harbor rain streaks (freeze completely during anomaly; spawn splashes on water impact!)
    ctx.lineWidth = 1;
    for (const d of rain) {
      const rAlpha = isAnomaly ? d.alpha * 1.15 : d.alpha;
      ctx.strokeStyle = `rgba(${d.tint}, ${rAlpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.moveTo(d.x, d.y);
      ctx.lineTo(d.x - d.len * 0.16, d.y + d.len);
      ctx.stroke();

      if (!isAnomaly) {
        const prevY = d.y;
        d.y += d.speed * dtScale;
        d.x -= d.speed * 0.14 * dtScale;
        const wStart = waterStartY || Math.round(height * 0.68);
        if (
          prevY < wStart &&
          d.y >= wStart &&
          now - lastImpactAt > 175 &&
          Math.random() < 0.28
        ) {
          lastImpactAt = now;
          const impactY = wStart + 4 + Math.random() * Math.max(20, (height - wStart) * 0.86);
          spawnWaterImpact(d.x, impactY, d.tint);
        }
        if (d.y > height + 24) {
          d.y = -24;
          d.x = Math.random() * (width + 120);
        }
      }
    }

    // Controlled ambient rain impacts across visible lower harbor canal water (~3–5/sec)
    const wStartAmb = waterStartY || Math.round(height * 0.68);
    if (!isAnomaly && now - lastImpactAt > 260 && Math.random() < 0.16) {
      lastImpactAt = now;
      const ix = width * (0.08 + Math.random() * 0.84);
      const iy = wStartAmb + 4 + Math.random() * Math.max(20, (height - wStartAmb) * 0.88);
      spawnWaterImpact(ix, iy);
    }

    // Render perspective ripples & tiny upward crown splashes
    drawWaterImpacts(isAnomaly);

    // Update particle positions (normal mode reacts to pointer with mass variation; anomaly ignores pointer!)
    const t = now * 0.0015;
    const pointerActive = !isAnomaly && pointer.active;
    const radius = pointerActive ? (width < 520 ? 82 : 128) : 0;
    const rSq = radius * radius;

    if (!isFrozen && !isGlitching) {
      for (let i = 0; i < particles.length; i += 1) {
        const p = particles[i];
        const driftX = Math.sin(t + p.phase) * p.driftScale;
        const driftY = Math.cos(t * 0.9 + p.phase) * p.driftScale;

        let fx = (p.tx + driftX - p.x) * p.spring;
        let fy = (p.ty + driftY - p.y) * p.spring;

        if (pointerActive) {
          const dx = p.x - pointer.x;
          const dy = p.y - pointer.y;
          const distSq = dx * dx + dy * dy;
          if (distSq > 0.1 && distSq < rSq) {
            const dist = Math.sqrt(distSq);
            const force = (1 - dist / radius) * 4.8 * p.repelScale;
            fx += (dx / dist) * force;
            fy += (dy / dist) * force;
          }
        }

        const damp = Math.pow(0.78, dtScale);
        p.vx = (p.vx + fx * dtScale) * damp;
        p.vy = (p.vy + fy * dtScale) * damp;
        p.x += p.vx * dtScale;
        p.y += p.vy * dtScale;
      }
    }

    // Chromatic ghost splits during Glitch Shear phase (stride 8 keeps ~16,000 particles silky 60fps)
    if (isGlitching) {
      const splitShift = width < 520 ? 6 : 10;
      ctx.fillStyle = "rgba(0, 240, 255, 0.38)";
      ctx.beginPath();
      for (let i = 0; i < particles.length; i += 8) {
        const p = particles[i];
        const b = bands[p.band] || { dx: 0, dy: 0 };
        ctx.rect(p.x + b.dx - splitShift, p.y + b.dy, p.size * 1.1, p.size * 1.1);
      }
      ctx.fill();

      ctx.fillStyle = "rgba(255, 42, 133, 0.38)";
      ctx.beginPath();
      for (let i = 1; i < particles.length; i += 8) {
        const p = particles[i];
        const b = bands[p.band] || { dx: 0, dy: 0 };
        ctx.rect(p.x + b.dx + splitShift, p.y + b.dy, p.size * 1.1, p.size * 1.1);
      }
      ctx.fill();
    }

    // Render 5-bucket sculptural micro-sand grains in 5 batched draw calls
    for (let bi = 0; bi < buckets.length; bi += 1) {
      const list = buckets[bi];
      ctx.fillStyle = BUCKET_STYLES[bi];
      ctx.beginPath();
      for (let i = 0; i < list.length; i += 1) {
        const p = list[i];
        const b = isGlitching ? bands[p.band] : null;
        const px = b ? p.x + b.dx : p.x;
        const py = b ? p.y + b.dy : p.y;
        const s = p.size;
        ctx.rect(px - s * 0.5, py - s * 0.5, s, s);
      }
      ctx.fill();
    }

    // Horizontal neon scan bars cutting across word during Glitch Shear
    if (isGlitching) {
      for (let i = 0; i < 3; i += 1) {
        const by = height * (0.14 + Math.random() * 0.44);
        const bh = 1.5 + Math.random() * 2.5;
        ctx.fillStyle = i % 2 === 0 ? "rgba(0, 240, 255, 0.34)" : "rgba(255, 42, 133, 0.34)";
        ctx.fillRect(0, by, width, bh);
      }
    } else if (now < microGlitchUntil) {
      ctx.fillStyle = "rgba(0, 240, 255, 0.2)";
      ctx.fillRect(width * 0.08 + microGlitchBand.dx, microGlitchBand.y, width * 0.84, microGlitchBand.h);
    }

    // Layer B: Live EVE signal waveform beneath wordmark (flatlines on 00:00:00!)
    drawSignalWave(now, isFrozen, isGlitching, isReleasing);

    // Layer D: Slow wet window-pane raindrops (freeze dead mid-trickle at 00:00:00!)
    drawGlassDrops(now, isAnomaly);

    // Brief release flash pulse right as 00:00:00 snaps forward
    if (isReleasing) {
      const pFrac = 1 - (anomalyElapsed - ANOMALY_RELEASE_MS) / (ANOMALY_DURATION_MS - ANOMALY_RELEASE_MS);
      if (pFrac > 0) {
        ctx.fillStyle = `rgba(224, 247, 255, ${(pFrac * 0.12).toFixed(3)})`;
        ctx.fillRect(0, 0, width, height);
      }
    }

    rafId = requestAnimationFrame(frame);
  }

  function start() {
    if (!paused && !rafId && inView && !document.hidden) {
      lastFrameAt = 0;
      rafId = requestAnimationFrame(frame);
    }
  }

  function stop() {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
    lastFrameAt = 0;
  }

  function onPointerMove(e) {
    const rect = canvas.getBoundingClientRect();
    pointer.x = e.clientX - rect.left;
    pointer.y = e.clientY - rect.top;
    pointer.active = true;
  }

  function onTouchMove(e) {
    const touch = e.touches && e.touches[0];
    if (!touch) return;
    const rect = canvas.getBoundingClientRect();
    pointer.x = touch.clientX - rect.left;
    pointer.y = touch.clientY - rect.top;
    pointer.active = true;
  }

  function onPointerLeave() {
    pointer.active = false;
  }

  // Click simulated clock to jump straight to 23:59:57 (3s before anomaly)
  const onClockClick = () => {
    cycleStartAt = performance.now() - 7000;
    wasAnomaly = false;
    wasReleased = false;
    setAnomalyUI(false);
  };
  if (clockBtn) {
    clockBtn.addEventListener("click", onClockClick);
  }

  const host = canvas.parentElement || canvas;
  host.addEventListener("pointermove", onPointerMove, { passive: true });
  host.addEventListener("pointerleave", onPointerLeave, { passive: true });
  host.addEventListener("touchmove", onTouchMove, { passive: true });
  host.addEventListener("touchend", onPointerLeave, { passive: true });

  const resizeObs =
    typeof ResizeObserver !== "undefined"
      ? new ResizeObserver(() => {
          clearTimeout(resizeTimer);
          resizeTimer = setTimeout(() => {
            rebuild();
            start();
          }, 90);
        })
      : null;
  if (resizeObs) resizeObs.observe(host);

  const io =
    typeof IntersectionObserver !== "undefined"
      ? new IntersectionObserver(
          (entries) => {
            inView = entries.some((entry) => entry.isIntersecting);
            if (inView) start();
            else stop();
          },
          { threshold: 0.05 }
        )
      : null;
  if (io) io.observe(host);

  const onVis = () => {
    if (document.hidden) stop();
    else start();
  };
  document.addEventListener("visibilitychange", onVis);

  const loadSyne =
    document.fonts && typeof document.fonts.load === "function"
      ? document.fonts.load('800 96px "Syne"').catch(() => {})
      : Promise.resolve();
  const readyPromise = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();

  Promise.all([loadSyne, readyPromise]).then(() => {
    if (paused) {
      if (fallbackTitleEl) fallbackTitleEl.classList.add("is-visible");
      canvas.style.display = "none";
      return;
    }
    rebuild();
    start();
  });

  const destroy = () => {
    stop();
    clearTimeout(resizeTimer);
    if (resizeObs) resizeObs.disconnect();
    if (io) io.disconnect();
    if (clockBtn) clockBtn.removeEventListener("click", onClockClick);
    document.removeEventListener("visibilitychange", onVis);
    host.removeEventListener("pointermove", onPointerMove);
    host.removeEventListener("pointerleave", onPointerLeave);
    host.removeEventListener("touchmove", onTouchMove);
    host.removeEventListener("touchend", onPointerLeave);
  };

  return {
    setPaused(nextPaused) {
      paused = Boolean(nextPaused);
      if (paused) {
        stop();
        canvas.style.display = "none";
        if (fallbackTitleEl) fallbackTitleEl.classList.add("is-visible");
      } else {
        canvas.style.display = "";
        if (fallbackTitleEl) fallbackTitleEl.classList.remove("is-visible");
        if (!ready) rebuild();
        start();
      }
    },
    destroy,
  };
}

export function initAmbientDust(canvas) {
  if (!canvas || REDUCE_MOTION) {
    if (canvas) canvas.style.display = "none";
    return { setTheme: () => {}, destroy: () => {} };
  }
  const ctx = canvas.getContext("2d");
  if (!ctx) return { setTheme: () => {}, destroy: () => {} };

  let rafId = 0;
  let lastTickAt = 0;
  let w = 0;
  let h = 0;
  let motes = [];
  let rgb1 = "0, 229, 255";
  let rgb2 = "255, 46, 147";
  let mode = "fast";

  function hexToRgb(hex) {
    const clean = String(hex || "").replace("#", "");
    if (clean.length !== 6) return "0, 229, 255";
    const n = parseInt(clean, 16);
    if (Number.isNaN(n)) return "0, 229, 255";
    return `${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}`;
  }

  function resize() {
    const cw = window.innerWidth;
    const ch = window.innerHeight;
    if (cw < 10 || ch < 10) return;
    w = cw;
    h = ch;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const count = w < 640 ? 20 : 34;
    motes = Array.from({ length: count }, (_, idx) => ({
      x: Math.random() * w,
      y: Math.random() * h,
      r: 0.8 + Math.random() * 1.6,
      vy: 0.14 + Math.random() * 0.34,
      vx: (Math.random() - 0.5) * 0.2,
      alpha: 0.14 + Math.random() * 0.28,
      phase: Math.random() * Math.PI * 2,
      alt: idx % 2 === 1,
    }));
  }

  function tick(now) {
    if (document.hidden || mode === "off") {
      rafId = 0;
      lastTickAt = 0;
      return;
    }
    if (lastTickAt && now - lastTickAt < 21.5) {
      rafId = requestAnimationFrame(tick);
      return;
    }
    const dtMs = lastTickAt ? Math.min(48, Math.max(10, now - lastTickAt)) : 16.667;
    lastTickAt = now;
    const dtScale = dtMs / 16.667;
    ctx.clearRect(0, 0, w, h);
    const t = now * 0.001;
    const speedMult = (mode === "fast" ? 1.85 : mode === "ether" ? 0.8 : 0.65) * dtScale;

    for (const m of motes) {
      m.y -= m.vy * speedMult;
      m.x += (m.vx + Math.sin(t + m.phase) * 0.16) * speedMult;
      if (m.y < -12) {
        m.y = h + 12;
        m.x = Math.random() * w;
      }
      if (m.x < -12) m.x = w + 12;
      if (m.x > w + 12) m.x = -12;

      const a = m.alpha * (0.65 + 0.35 * Math.sin(t * 2.2 + m.phase));
      const color = mode === "ether"
        ? (m.alt ? "34, 211, 238" : m.phase > 3.1 ? "244, 114, 182" : "168, 85, 247")
        : (m.alt ? rgb2 : rgb1);
      ctx.fillStyle = `rgba(${color}, ${a.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
      ctx.fill();
    }
    rafId = requestAnimationFrame(tick);
  }

  function start() {
    if (!rafId && !document.hidden && mode !== "off") {
      rafId = requestAnimationFrame(tick);
    }
  }

  function stop() {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
  }

  const onVis = () => {
    if (document.hidden) stop();
    else start();
  };

  window.addEventListener("resize", resize, { passive: true });
  document.addEventListener("visibilitychange", onVis);
  resize();
  start();

  return {
    setTheme({ color1, color2, mode: nextMode } = {}) {
      if (color1) rgb1 = hexToRgb(color1);
      if (color2) rgb2 = hexToRgb(color2);
      if (nextMode) mode = nextMode;
      if (mode === "off") {
        canvas.style.opacity = "0";
        stop();
        ctx.clearRect(0, 0, w, h);
      } else {
        canvas.style.opacity = mode === "fast" ? "0.85" : "0.62";
        start();
      }
    },
    destroy() {
      stop();
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", onVis);
    },
  };
}

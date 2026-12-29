/**
 * NOCTURNE (2189) — Interactive World Guide Entry Module
 * Điều phối cả 8 màn: Mở màn · 5 Đặc khu · Atlas · Neural Link · Hồ sơ · Heat · Luật sống · Cổng vào.
 * 100% Zero-Spoiler · Zero-PIN · Zero-API-Key.
 */

import {
  LINK_MODES,
  CAST_DOSSIERS,
  MYSTERY_SCRAPS,
  HEAT_LEVELS,
  LIVING_RULES,
  RULE_LINKS,
} from "./data.js";
import { initHeroParticles, initAmbientDust } from "./particles.js";
import { initFloors } from "./floors.js";
import { initAtlasLens } from "./lens.js";
import { createAudioEngine } from "./audio.js";
import {
  renderCitizenIdCardHtml,
  attachCitizenIdInteractions,
} from "../../src/citizen_id_card.js";

const SECTION_IDS = [
  "sec-hero",
  "sec-floors",
  "sec-atlas",
  "sec-neural",
  "sec-cast",
  "sec-heat",
  "sec-rules",
  "sec-portal",
];

document.addEventListener("DOMContentLoaded", () => {
  // 0. Procedural 4-Layer Web Audio Engine (default muted until user clicks)
  const audio = createAudioEngine();
  const heroAudioBtn = document.getElementById("hero-audio-btn");
  const railAudioBtn = document.getElementById("rail-audio-btn");

  const AUDIO_ICON_OFF_SVG = `<svg class="guide-svg-icon" viewBox="0 0 16 16" aria-hidden="true"><path d="M2.5 6v4h2.8L9 13V3L5.3 6H2.5z"/><path d="M11.5 6l3 4M14.5 6l-3 4"/></svg>`;
  const AUDIO_ICON_ON_SVG = `<svg class="guide-svg-icon" viewBox="0 0 16 16" aria-hidden="true"><path d="M2.5 6v4h2.8L9 13V3L5.3 6H2.5z"/><path d="M11.5 5.6a3.4 3.4 0 0 1 0 4.8"/><path d="M13.2 3.8a6 6 0 0 1 0 8.4"/></svg>`;

  function syncAudioButtons(on) {
    [heroAudioBtn, railAudioBtn].forEach((btn) => {
      if (!btn) return;
      btn.setAttribute("aria-pressed", on ? "true" : "false");
      btn.classList.toggle("is-on", on);
      const icon = btn.querySelector(".audio-icon");
      const label = btn.querySelector(".audio-label");
      if (icon) icon.innerHTML = on ? AUDIO_ICON_ON_SVG : AUDIO_ICON_OFF_SVG;
      if (label) label.textContent = on ? "Âm thanh: Bật" : "Âm thanh";
    });
  }

  function handleAudioToggle() {
    const on = audio.toggle();
    syncAudioButtons(on);
  }
  if (heroAudioBtn) heroAudioBtn.addEventListener("click", handleAudioToggle);
  if (railAudioBtn) railAudioBtn.addEventListener("click", handleAudioToggle);

  // 1. Atmosphere & Hero Particles (with 18s Simulated Clock + Audio Hooks + Lite Mode)
  const LITE_STORAGE_KEY = "nocturne_guide_lite_v1";
  let liteMode = false;
  try {
    liteMode = localStorage.getItem(LITE_STORAGE_KEY) === "1";
  } catch {
    liteMode = false;
  }
  const heroLiteBtn = document.getElementById("hero-lite-btn");
  const railLiteBtn = document.getElementById("rail-lite-btn");

  const dustCtrl = initAmbientDust(document.getElementById("ambient-dust"));
  const heroCtrl = initHeroParticles(
    document.getElementById("hero-particles"),
    document.getElementById("hero-fallback-title"),
    {
      clockBtn: document.getElementById("hero-clock-btn"),
      clockTimeEl: document.getElementById("hero-clock-time"),
      clockStateEl: document.getElementById("hero-clock-state"),
      anomalyLogEl: document.getElementById("hero-anomaly-log"),
    },
    {
      onSplash: (intensity) => audio.playSplashDrop(intensity),
      onCountdownTick: (secLeft) => audio.playCountdownTick(secLeft),
      onAnomalyPhase: (phase) => audio.setAnomalyPhase(phase),
    }
  );

  function applyLiteMode(on, { persist = false } = {}) {
    liteMode = Boolean(on);
    document.body.classList.toggle("lite-mode", liteMode);
    if (heroCtrl && typeof heroCtrl.setPaused === "function") {
      heroCtrl.setPaused(liteMode);
    }
    [heroLiteBtn, railLiteBtn].forEach((btn) => {
      if (!btn) return;
      btn.setAttribute("aria-pressed", liteMode ? "true" : "false");
      btn.classList.toggle("is-lite", liteMode);
      const label = btn.querySelector(".lite-label");
      if (label) label.textContent = liteMode ? "Chế độ nhẹ: Bật" : "Chế độ nhẹ";
    });
    if (persist) {
      try {
        localStorage.setItem(LITE_STORAGE_KEY, liteMode ? "1" : "0");
      } catch {
        // ignore storage quota / privacy mode errors
      }
    }
    syncRailZeroState();
  }
  if (heroLiteBtn) heroLiteBtn.addEventListener("click", () => applyLiteMode(!liteMode, { persist: true }));
  if (railLiteBtn) railLiteBtn.addEventListener("click", () => applyLiteMode(!liteMode, { persist: true }));

  const railEl = document.getElementById("guide-rail");
  const railOpenBtn = document.getElementById("rail-open-btn");
  const railCollapseBtn = document.getElementById("rail-collapse-btn");
  const railBackdrop = document.getElementById("rail-backdrop");
  const railPillLabel = document.getElementById("rail-pill-label");
  const railPillAlt = document.getElementById("rail-pill-alt");
  const railExitZeroBtn = document.getElementById("rail-exit-zero");
  const railAltEl = document.getElementById("rail-altitude");
  const mobileAltEl = document.getElementById("mobile-altitude");

  let activeSectionId = "sec-hero";
  let currentFloor = null;

  function setDesktopRailOpen(open) {
    document.body.classList.toggle("rail-open", open);
    if (railOpenBtn) railOpenBtn.setAttribute("aria-expanded", open ? "true" : "false");
    if (railEl) railEl.setAttribute("aria-hidden", open ? "false" : "true");
  }

  if (railOpenBtn) {
    railOpenBtn.addEventListener("click", () => {
      setDesktopRailOpen(!document.body.classList.contains("rail-open"));
    });
  }
  if (railCollapseBtn) {
    railCollapseBtn.addEventListener("click", () => setDesktopRailOpen(false));
  }
  if (railBackdrop) {
    railBackdrop.addEventListener("click", () => setDesktopRailOpen(false));
  }
  if (railExitZeroBtn) {
    railExitZeroBtn.addEventListener("click", () => setDesktopRailOpen(false));
  }
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && document.body.classList.contains("rail-open")) {
      setDesktopRailOpen(false);
    }
  });

  function syncRailZeroState() {
    if (!railEl) return;
    const isZero = Boolean(currentFloor && currentFloor.isZeroZone && activeSectionId === "sec-floors");
    railEl.classList.toggle("is-zero-zone", isZero);
    document.body.classList.toggle("is-zero-blackout", isZero);
    if (railPillLabel) {
      railPillLabel.textContent = isZero ? "Mất tín hiệu" : "Mục lục";
    }
    audio.setZeroZone(isZero);
    if (dustCtrl && typeof dustCtrl.setTheme === "function") {
      if (liteMode || isZero) {
        dustCtrl.setTheme({ mode: "off" });
      } else if (currentFloor && activeSectionId === "sec-floors") {
        dustCtrl.setTheme({
          color1: currentFloor.color,
          color2: currentFloor.accent2,
          mode: currentFloor.dustMode || "fast",
        });
      } else {
        dustCtrl.setTheme({
          color1: "#00E5FF",
          color2: "#FF2E93",
          mode: "fast",
        });
      }
    }
  }

  function applyGlobalAccent(color1, color2) {
    document.documentElement.style.setProperty("--accent", color1);
    document.documentElement.style.setProperty("--accent-2", color2 || color1);
  }

  // 2. Five-Floor Elevator Showcase
  initFloors({
    onFloorChange(floor) {
      currentFloor = floor;
      applyGlobalAccent(floor.color, floor.accent2);
      if (railAltEl) railAltEl.textContent = floor.altitudeShort;
      if (railPillAlt) railPillAlt.textContent = floor.altitudeShort;
      if (mobileAltEl) mobileAltEl.textContent = floor.altitudeShort;
      syncRailZeroState();
    },
    onDoorTrigger() {
      audio.playElevatorSwoosh();
    },
  });

  // 3. Atlas Scan Lens & Fullscreen Lightbox
  initAtlasLens();

  // 4. Navigation Rail & Mobile Drawer
  const mobileNavBtn = document.getElementById("mobile-nav-btn");
  const mobileDrawer = document.getElementById("mobile-nav-drawer");
  const mobileCloseBtn = document.getElementById("mobile-nav-close");
  const navLinks = Array.from(document.querySelectorAll("[data-nav-target]"));

  function setMobileDrawerOpen(open) {
    if (!mobileDrawer || !mobileNavBtn) return;
    mobileDrawer.hidden = !open;
    mobileDrawer.setAttribute("aria-hidden", open ? "false" : "true");
    mobileNavBtn.setAttribute("aria-expanded", open ? "true" : "false");
    document.body.classList.toggle("modal-open", open);
  }

  if (mobileNavBtn && mobileDrawer) {
    mobileNavBtn.addEventListener("click", () => {
      setMobileDrawerOpen(mobileDrawer.hidden);
    });
    if (mobileCloseBtn) {
      mobileCloseBtn.addEventListener("click", () => setMobileDrawerOpen(false));
    }
    mobileDrawer.addEventListener("click", (e) => {
      if (e.target === mobileDrawer) setMobileDrawerOpen(false);
    });
  }

  navLinks.forEach((link) => {
    link.addEventListener("click", () => {
      setMobileDrawerOpen(false);
      setDesktopRailOpen(false);
    });
  });

  function setActiveNav(id) {
    activeSectionId = id;
    navLinks.forEach((link) => {
      const active = link.dataset.navTarget === id;
      link.classList.toggle("is-active", active);
      if (active) link.setAttribute("aria-current", "true");
      else link.removeAttribute("aria-current");
    });
    syncRailZeroState();
  }

  if (typeof IntersectionObserver !== "undefined") {
    const secObs = new IntersectionObserver(
      (entries) => {
        let best = null;
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          if (!best || entry.intersectionRatio > best.intersectionRatio) {
            best = entry;
          }
        }
        if (best && best.target.id) {
          setActiveNav(best.target.id);
        }
      },
      { threshold: [0.18, 0.42, 0.65], rootMargin: "-10% 0px -15% 0px" }
    );
    SECTION_IDS.forEach((id) => {
      const el = document.getElementById(id);
      if (el) secObs.observe(el);
    });
  }

  // 5. Screen 4 — Neural Link (1 góc phố lớn, 4 cách nhìn)
  initNeuralLinkSection();

  // 6. Screen 5 — Detective Evidence String & Digital ID Ring + Charred Scraps
  initCastBookSection({
    onPageTurn: () => audio.playPageTurn(),
    onCardFlip: () => audio.playCardFlip(),
  });

  // 7. Screen 6 — Heat 0 -> 5 Ladder
  initHeatLadderSection();

  // 8. Screen 7 — Living Rules Analog Sheet
  initRulesSection();

  // 9. Screen 8 — Portal Digital Citizen ID Card (Reusing ../../src/citizen_id_card.js)
  initPortalIdCard({ onCardFlip: () => audio.playCardFlip() });

  // 10. Smooth Staggered Scroll Reveals across Screens 2–8
  initScrollReveals();

  // Apply persisted Lite Mode state on initial boot
  applyLiteMode(liteMode);
});

function initScrollReveals() {
  const prefersReduced =
    window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (prefersReduced) {
    return;
  }

  document.documentElement.classList.add("scroll-scrub-ready");

  const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
  const easeOut = (t) => 1 - Math.pow(1 - t, 3);

  const heroSection = document.getElementById("sec-hero");
  const floorsSection = document.getElementById("sec-floors");
  const floorTargets = floorsSection
    ? Array.from(floorsSection.querySelectorAll("[data-reveal]"))
    : [];
  const floorSet = new Set(floorTargets);

  const heatSteps = Array.from(document.querySelectorAll(".heat-step"));
  const ruleItems = Array.from(document.querySelectorAll(".rule-item"));
  const heatIndex = new Map(heatSteps.map((el, i) => [el, i]));
  const ruleIndex = new Map(ruleItems.map((el, i) => [el, i]));

  const normalTargets = Array.from(
    document.querySelectorAll("[data-reveal], .heat-step, .rule-item")
  )
    .filter((el) => !floorSet.has(el))
    .map((el) => {
      let stagger = 0;
      if (heatIndex.has(el)) {
        stagger = Math.min(0.22, heatIndex.get(el) * 0.06);
      } else if (ruleIndex.has(el)) {
        stagger = Math.min(0.22, ruleIndex.get(el) * 0.06);
      } else {
        const d = Number(el.dataset.revealDelay || 0);
        stagger = Math.min(0.22, Number.isFinite(d) ? d * 0.08 : 0);
      }
      return { el, stagger };
    });

  const lastProgress = new WeakMap();
  let lastHeroExit = -1;
  let ticking = false;

  const setProgress = (el, value) => {
    const prev = lastProgress.has(el) ? lastProgress.get(el) : -1;
    if (Math.abs(value - prev) > 0.004 || (value === 0 && prev !== 0) || (value === 1 && prev !== 1)) {
      lastProgress.set(el, value);
      el.style.setProperty("--rp", value.toFixed(3));
    }
  };

  function update() {
    ticking = false;
    const vh = window.innerHeight || 900;
    const scrollY = window.scrollY || window.pageYOffset || 0;
    const docHeight = Math.max(
      document.documentElement.scrollHeight || 0,
      document.body ? document.body.scrollHeight : 0
    );

    // READ phase (batch layout reads before writes to avoid thrashing)
    const floorTop = floorsSection ? floorsSection.getBoundingClientRect().top : Infinity;
    const normalTops = normalTargets.map((item) => item.el.getBoundingClientRect().top);

    // WRITE phase
    if (heroSection) {
      const heroExit = clamp01(scrollY / (vh * 0.72));
      if (Math.abs(heroExit - lastHeroExit) > 0.004 || (heroExit === 0 && lastHeroExit !== 0) || (heroExit === 1 && lastHeroExit !== 1)) {
        lastHeroExit = heroExit;
        heroSection.style.setProperty("--hero-exit", heroExit.toFixed(3));
      }
    }

    if (floorsSection && floorTargets.length) {
      const baseP = clamp01((vh * 0.92 - floorTop) / (vh * 0.52));
      for (let i = 0; i < floorTargets.length; i += 1) {
        const p = easeOut(clamp01((baseP - i * 0.14) / 0.72));
        setProgress(floorTargets[i], p);
      }
    }

    const nearBottom = scrollY + vh >= docHeight - 28;
    const atBottom = scrollY + vh >= docHeight - 4;
    for (let i = 0; i < normalTargets.length; i += 1) {
      const { el, stagger } = normalTargets[i];
      const top = normalTops[i];
      let rawP = clamp01((vh * 0.94 - top) / (vh * 0.36) - stagger);
      if (nearBottom) {
        rawP = Math.max(rawP, clamp01((vh - top) / (vh * 0.2)));
      }
      if (atBottom && top < vh) {
        rawP = 1;
      }
      setProgress(el, easeOut(rawP));
    }
  }

  function scheduleUpdate() {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(update);
    }
  }

  window.addEventListener("scroll", scheduleUpdate, { passive: true });
  window.addEventListener("resize", scheduleUpdate, { passive: true });
  update();
}

function initNeuralLinkSection() {
  const pillsEl = document.getElementById("neural-pills");
  const viewportEl = document.getElementById("neural-viewport");
  const hudTagEl = document.getElementById("neural-hud-tag");
  const hudStatusEl = document.getElementById("neural-hud-status");
  const sheetEl = document.getElementById("neural-sheet");

  if (!pillsEl || !viewportEl || !sheetEl) return;

  let activeModeId = "Standard";

  pillsEl.innerHTML = LINK_MODES.map(
    (m) => `
      <button type="button"
              class="neural-pill${m.id === activeModeId ? " is-active" : ""}"
              data-link-mode="${m.id}"
              style="--mode-accent:${m.accent}">
        <span class="neural-pill-title">${m.label}</span>
        <span class="neural-pill-sub">${m.subtitle}</span>
      </button>
    `
  ).join("");

  function renderMode(modeId) {
    const mode = LINK_MODES.find((m) => m.id === modeId) || LINK_MODES[0];
    activeModeId = mode.id;

    pillsEl.querySelectorAll("[data-link-mode]").forEach((btn) => {
      const on = btn.dataset.linkMode === mode.id;
      btn.classList.toggle("is-active", on);
      btn.setAttribute("aria-pressed", on ? "true" : "false");
    });

    viewportEl.dataset.mode = mode.id;
    viewportEl.style.setProperty("--mode-accent", mode.accent);
    if (hudTagEl) hudTagEl.textContent = mode.hudTag;
    if (hudStatusEl) hudStatusEl.textContent = mode.hudStatus;

    sheetEl.dataset.mode = mode.id;
    sheetEl.classList.toggle("is-analog", Boolean(mode.isAnalog));
    sheetEl.style.setProperty("--mode-accent", mode.accent);

    if (mode.isAnalog) {
      const pm = mode.paperMeta || { docNo: "HỒ SƠ GIẤY #04", stamp: "EXEMPT · 2118" };
      sheetEl.innerHTML = `
        <span class="paper-tape-top" aria-hidden="true"></span>
        <span class="paper-stamp-seal" aria-hidden="true">${pm.stamp}</span>

        <div class="neural-sheet-head is-paper-head">
          <div>
            <span class="sheet-kicker">${pm.docNo} · NGOÀI SÓNG EVE</span>
            <h3 class="sheet-title">${mode.label} — ${mode.subtitle}</h3>
          </div>
        </div>

        <div class="neural-compare-grid is-paper-grid">
          <div class="compare-col is-pro">
            <div class="compare-label">✓ LỢI THẾ</div>
            <ul>
              ${mode.pros.map((item) => `<li>${item}</li>`).join("")}
            </ul>
          </div>
          <div class="compare-col is-con">
            <div class="compare-label">— ĐÁNH ĐỔI</div>
            <ul>
              ${mode.cons.map((item) => `<li>${item}</li>`).join("")}
            </ul>
          </div>
        </div>

        <p class="sheet-sample-line is-paper-note">“${mode.hudStatus}”</p>
      `;
    } else {
      const tm = mode.telemetry || {
        signalPct: 90,
        signalText: "SYNC",
        latencyText: "18ms",
        loadPct: 30,
        loadText: "1/5",
      };
      const loadSegs = Math.max(1, Math.min(5, Math.round(tm.loadPct / 20)));
      const segHtml = Array.from(
        { length: 5 },
        (_, i) => `<span class="tele-seg${i < loadSegs ? " is-on" : ""}"></span>`
      ).join("");

      sheetEl.innerHTML = `
        <div class="neural-sheet-head">
          <div>
            <span class="sheet-kicker"><span class="tech-pulse-dot" aria-hidden="true"></span>PHÂN HẠNG NEURAL LINK // LIVE HUD</span>
            <h3 class="sheet-title">${mode.label} — ${mode.subtitle}</h3>
          </div>
          <span class="sheet-badge">${mode.hudTag}</span>
        </div>

        <div class="neural-telemetry-strip" aria-label="Thông số kết nối">
          <div class="tele-cell">
            <span class="tele-lbl">TÍN HIỆU</span>
            <strong class="tele-val">${tm.signalText}</strong>
            <div class="tele-bar"><span class="tele-bar-fill" style="width:${tm.signalPct}%"></span></div>
          </div>
          <div class="tele-cell">
            <span class="tele-lbl">ĐỘ TRỄ</span>
            <strong class="tele-val tele-latency">${tm.latencyText}</strong>
            <span class="tele-sub">${mode.id === "Modified" ? "SPOOF ACTIVE" : "EVE LINK"}</span>
          </div>
          <div class="tele-cell">
            <span class="tele-lbl">NEURAL LOAD</span>
            <strong class="tele-val">${tm.loadText}</strong>
            <div class="tele-segs" aria-hidden="true">${segHtml}</div>
          </div>
        </div>

        <div class="neural-compare-grid">
          <div class="compare-col is-pro">
            <div class="compare-label">ĐƯỢC</div>
            <ul>
              ${mode.pros.map((item) => `<li>${item}</li>`).join("")}
            </ul>
          </div>
          <div class="compare-col is-con">
            <div class="compare-label">PHẢI CHỊU</div>
            <ul>
              ${mode.cons.map((item) => `<li>${item}</li>`).join("")}
            </ul>
          </div>
        </div>

        <p class="sheet-sample-line">&gt; EVE.LOG // ${mode.hudStatus}</p>
      `;
    }
  }

  pillsEl.querySelectorAll("[data-link-mode]").forEach((btn) => {
    btn.addEventListener("click", () => renderMode(btn.dataset.linkMode));
  });

  renderMode(activeModeId);
}

function initCastBookSection({ onPageTurn, onCardFlip } = {}) {
  const dossierEl = document.getElementById("cast-dossier-stage");
  const orbitEl = document.getElementById("cast-id-orbit-list");
  const scrapListEl = document.getElementById("scrap-hanging-list");
  const prevBtn = document.getElementById("cast-prev");
  const nextBtn = document.getElementById("cast-next");
  const counterEl = document.getElementById("cast-counter");
  const sectionEl = document.getElementById("sec-cast");

  const scrapModal = document.getElementById("scrap-modal");
  const scrapCloseupEl = document.getElementById("scrap-paper-closeup");
  const scrapCloseBtn = document.getElementById("close-scrap-modal");
  const scrapPrevBtn = document.getElementById("scrap-prev");
  const scrapNextBtn = document.getElementById("scrap-next");
  const scrapCounterEl = document.getElementById("scrap-counter");
  const scrapZoomModal = document.getElementById("scrap-photo-zoom");
  const scrapZoomImg = document.getElementById("scrap-zoom-img");
  const scrapZoomCaption = document.getElementById("scrap-zoom-caption");
  const scrapZoomCloseBtn = document.getElementById("close-scrap-zoom");

  if (!dossierEl || !orbitEl || !scrapListEl) return;

  let activeIdx = 0;
  let isSectionInView = false;
  let activeScrapIdx = -1;
  const guessedOwners = {};

  function hashCastSeed(seed) {
    const s = String(seed || "NOCTURNE-2189");
    let h = 2166136261;
    for (let i = 0; i < s.length; i += 1) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function buildCastBarcodeSvg(seed) {
    let bits = hashCastSeed(`BAR:${seed}`);
    const bars = [];
    let x = 0;
    for (let i = 0; i < 26; i += 1) {
      bits = Math.imul(bits ^ (bits >>> 13), 1597334677) >>> 0;
      const w = bits & 1 ? 2 : 1;
      if (((bits >> 2) & 3) !== 0) {
        bars.push(`<rect x="${x}" y="0" width="${w}" height="18" />`);
      }
      x += w + 1.2;
    }
    return `<svg class="noc-id-barcode" viewBox="0 0 ${Math.ceil(x)} 18" preserveAspectRatio="none" aria-hidden="true">${bars.join("")}</svg>`;
  }

  function buildCastSignatureSvg(seed) {
    const h = hashCastSeed(`SIG:${seed}`);
    const mid = 12 + (h % 6);
    const dip = 20 + ((h >> 4) % 5);
    return `<svg class="noc-id-sig" viewBox="0 0 110 28" aria-hidden="true">
      <path d="M4 ${dip} C 16 4, 24 ${dip + 2}, 34 ${mid} C 42 5, 48 22, 58 ${mid - 2} C 68 8, 76 18, 86 ${mid} L 106 ${mid - 1}" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" opacity="0.82"/>
    </svg>`;
  }

  function renderLeadCitizenIdCard(ch, idx) {
    const pips = Array.from({ length: 5 }, (_, p) => {
      return `<span class="noc-id-pip${p < (ch.clearanceBars || 3) ? " on" : ""}"></span>`;
    }).join("");

    const accessMap = ch.accessMap || { AUR: "no", MID: "ok", UND: "ok", ETH: "ok" };
    const accessBadges = ["AUR", "MID", "UND", "ETH"]
      .map((zoneKey) => {
        const state = accessMap[zoneKey] || "no";
        const mark = state === "ok" ? "✓" : state === "pass" ? "PASS" : "✕";
        return `<span class="noc-id-zone-pill is-${state}">${zoneKey} ${mark}</span>`;
      })
      .join("");

    return `
      <div class="noc-id-scene cast-id-scene">
        <div class="noc-id-card"
             role="button"
             tabindex="0"
             aria-label="Thẻ công dân kỹ thuật số của ${ch.name}. Nhấn để lật xem mặt sau niêm phong."
             data-link="${ch.linkStatus || "Standard"}"
             data-zone="${ch.district}"
             data-heat-tier="calm"
             data-restricted="false"
             style="--card-accent:${ch.color}">

          <div class="noc-id-face noc-id-front">
            <div class="noc-id-grid-bg" aria-hidden="true"></div>
            <div class="noc-id-border-fx" aria-hidden="true"></div>
            <div class="noc-id-scanline" aria-hidden="true"></div>
            <div class="noc-id-glare" aria-hidden="true"></div>

            <header class="noc-id-head">
              <div class="noc-id-org">
                <svg class="noc-id-emblem" viewBox="0 0 28 28" aria-hidden="true">
                  <circle cx="14" cy="14" r="11.5" fill="none" stroke="currentColor" stroke-width="1.4" opacity="0.85"/>
                  <path d="M14 6v4M14 18v4M6 14h4M18 14h4M9.5 9.5l2.8 2.8M15.7 15.7l2.8 2.8M18.5 9.5l-2.8 2.8M12.3 15.7l-2.8 2.8" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" opacity="0.8"/>
                  <circle cx="14" cy="14" r="2.8" fill="currentColor"/>
                </svg>
                <div>
                  <div class="noc-id-org-title">NOCTURNE CIVIL REGISTRY</div>
                  <div class="noc-id-org-sub">NSAT · EVE NET IDENTITY</div>
                </div>
              </div>
              <div class="noc-id-banner">${ch.linkBanner || "// NEURAL LINK: STANDARD //"}</div>
              <div class="noc-id-class">
                <span class="noc-id-lbl">CLASS</span>
                <strong>${ch.idClass || "CIV-2"}</strong>
              </div>
            </header>

            <div class="noc-id-body">
              <div class="noc-id-left">
                <div class="noc-id-portrait-frame">
                  <img class="noc-id-photo" src="${ch.portrait}" alt="Ảnh thẻ ${ch.name}" loading="lazy" />
                  <span class="noc-id-corner tl"></span>
                  <span class="noc-id-corner tr"></span>
                  <span class="noc-id-corner bl"></span>
                  <span class="noc-id-corner br"></span>
                </div>
                <div class="noc-id-chip-row">
                  <svg class="noc-id-chip" viewBox="0 0 38 28" aria-hidden="true">
                    <defs>
                      <linearGradient id="castChipGrad" x1="0" y1="0" x2="1" y2="1">
                        <stop offset="0%" stop-color="#dbeafe" stop-opacity="0.72"/>
                        <stop offset="50%" stop-color="#94a3b8" stop-opacity="0.5"/>
                        <stop offset="100%" stop-color="#cbd5e1" stop-opacity="0.68"/>
                      </linearGradient>
                    </defs>
                    <rect x="1" y="1" width="36" height="26" rx="4.5" fill="url(#castChipGrad)" stroke="rgba(226,232,240,0.45)" stroke-width="1"/>
                    <path d="M12 1v26M26 1v26M1 10h11M1 18h11M26 10h11M26 18h11M12 14h14" stroke="rgba(15,23,42,0.5)" stroke-width="1"/>
                  </svg>
                  <div class="noc-id-exp">
                    <span class="noc-id-lbl">EXP</span>
                    <span>2191</span>
                  </div>
                </div>
              </div>

              <div class="noc-id-right">
                <div class="noc-id-row noc-id-row-top">
                  <div>
                    <div class="noc-id-lbl">CITIZEN ID</div>
                    <div class="noc-id-code">${ch.cardCode}</div>
                  </div>
                  <div class="noc-id-clearance">
                    <div class="noc-id-lbl">${ch.clearanceLabel || "NSAT / CLEARANCE"}</div>
                    <div class="noc-id-pips">${pips}</div>
                  </div>
                </div>

                <div class="noc-id-row noc-id-row-name">
                  <div class="noc-id-name-wrap">
                    <div class="noc-id-lbl">CITIZEN NAME</div>
                    <div class="noc-id-name">${ch.name}</div>
                  </div>
                  <div class="noc-id-bio">
                    <div><span class="noc-id-lbl">SEX</span> <strong>${ch.sexCode || "M"}</strong></div>
                    <div><span class="noc-id-lbl">BORN</span> <span>${ch.bornDisplay || "21??"}</span></div>
                  </div>
                </div>

                <div class="noc-id-row noc-id-row-grid">
                  <div>
                    <div class="noc-id-lbl">RESIDENCE</div>
                    <div class="noc-id-val">${ch.residenceLabel || `${ch.homeId} · ${ch.district}`}</div>
                  </div>
                  <div>
                    <div class="noc-id-lbl">OCCUPATION</div>
                    <div class="noc-id-val noc-id-ellipsis">${ch.role}</div>
                  </div>
                </div>

                <div class="noc-id-row noc-id-row-grid">
                  <div>
                    <div class="noc-id-lbl">LINK · ${ch.linkGen || "NL-3.1"}</div>
                    <div class="noc-id-status-val" data-status="${ch.linkStateLabel || "SYNCED"}">${ch.linkStateLabel || "SYNCED"}</div>
                  </div>
                  <div>
                    <div class="noc-id-lbl">DISTRICT ACCESS</div>
                    <div class="noc-id-zones">${accessBadges}</div>
                  </div>
                </div>
              </div>
            </div>

            <footer class="noc-id-foot">
              <div class="noc-id-live">
                <span class="noc-id-live-dot"></span>
                <span>${ch.homeId} · ${ch.district.toUpperCase()}</span>
              </div>
              ${buildCastBarcodeSvg(ch.registryNo || ch.cardCode)}
              <div class="noc-id-auth">
                ${buildCastSignatureSvg(ch.registryNo || ch.cardCode)}
                <span class="noc-id-lbl">NSAT / BDC</span>
              </div>
            </footer>
          </div>

          <div class="noc-id-face noc-id-back">
            <div class="noc-id-grid-bg" aria-hidden="true"></div>
            <div class="noc-id-border-fx" aria-hidden="true"></div>
            <div class="noc-id-glare" aria-hidden="true"></div>
            <div class="noc-id-watermark" aria-hidden="true">00:00:00</div>

            <header class="noc-id-head">
              <div class="noc-id-org">
                <div>
                  <div class="noc-id-org-title">NSAT // ARCHIVE SEALED</div>
                  <div class="noc-id-org-sub">${ch.registryNo || ch.cardCode}</div>
                </div>
              </div>
              <div class="noc-id-class">
                <span class="noc-id-lbl">RECORD</span>
                <span>#0${idx + 1}-2189</span>
              </div>
            </header>

            <div class="noc-id-back-body cast-id-back-body">
              <div class="noc-id-back-block">
                <div class="noc-id-lbl">GHI CHÚ HÀNH CHÍNH NSAT</div>
                <p class="noc-id-back-text">${ch.publicNote}</p>
              </div>

              <div class="cast-id-back-stats">
                <div><span class="noc-id-lbl">ĐẶC KHU</span><strong>${ch.district}</strong></div>
                <div><span class="noc-id-lbl">MÃ CƯ TRÚ</span><strong>${ch.homeId}</strong></div>
                <div><span class="noc-id-lbl">PHÂN HẠNG</span><strong>${ch.idClass || "CIV-2"}</strong></div>
              </div>

              <div class="noc-id-back-block cast-id-back-sealed">
                <div class="noc-id-lbl">LƯU TRỮ HẠN CHẾ — CHỈ MỞ KHI VÀO GAME</div>
                ${ch.redactedBars
                  .map(
                    (hint) => `
                    <div class="cast-sealed-row">
                      <span class="cast-sealed-bar" aria-hidden="true"></span>
                      <span class="cast-sealed-text">${hint}</span>
                    </div>
                  `
                  )
                  .join("")}
              </div>
            </div>

            <footer class="noc-id-foot">
              <span class="noc-id-lbl">CHARTER 2118 · NOCTURNE</span>
              <span class="noc-id-lbl">↻ BẤM ĐỂ LẬT MẶT TRƯỚC</span>
            </footer>
          </div>
        </div>
      </div>
    `;
  }

  function renderIdOrbit() {
    orbitEl.innerHTML = CAST_DOSSIERS.map(
      (c, i) => `
        <button type="button"
                class="orbit-id-card${i === activeIdx ? " is-active" : ""}"
                data-cast-idx="${i}"
                data-orbit-pos="${i}"
                role="tab"
                aria-selected="${i === activeIdx ? "true" : "false"}"
                style="--char-accent:${c.color}">
          <span class="orbit-card-glow" aria-hidden="true"></span>
          <span class="orbit-card-thumb">
            <img src="${c.portrait}" alt="${c.shortName}" loading="lazy" />
          </span>
          <span class="orbit-card-meta">
            <span class="orbit-card-top">
              <strong class="orbit-card-name">${c.shortName}</strong>
              <span class="orbit-chip" aria-hidden="true"></span>
            </span>
            <span class="orbit-card-code">${c.cardCode || c.homeId}</span>
            <span class="orbit-card-district">${c.district.toUpperCase()} · ${c.idClass || "CIV"}</span>
          </span>
        </button>
      `
    ).join("");

    orbitEl.querySelectorAll("[data-cast-idx]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const nextIdx = Number(btn.dataset.castIdx);
        if (nextIdx !== activeIdx && typeof onCardFlip === "function") onCardFlip();
        activeIdx = nextIdx;
        renderDossier();
      });
    });
  }

  function renderHangingScraps() {
    scrapListEl.innerHTML = MYSTERY_SCRAPS.map((s, i) => {
      const guess = guessedOwners[s.id];
      const label = s.miniLabel || s.miniCaption || s.code;
      return `
        <button type="button"
                class="hanging-scrap${i === activeScrapIdx ? " is-inspecting" : ""}"
                data-scrap-idx="${i}"
                data-burn="${s.burnVariant}"
                style="--scrap-tilt:${s.tiltDeg}deg"
                aria-label="Soi cận cảnh ${s.code}: ${label}">
          <span class="scrap-pin" aria-hidden="true"></span>
          <span class="scrap-clip" aria-hidden="true"></span>
          <span class="scrap-mini-head">
            <span class="scrap-mini-code">${s.code}</span>
            <span class="scrap-mini-dot" aria-hidden="true"></span>
          </span>
          <span class="scrap-mini-caption">${label}</span>
          <span class="scrap-mini-hint">Chạm để xem</span>
          ${guess ? `<span class="scrap-mini-guess">? ${guess}</span>` : ""}
        </button>
      `;
    }).join("");

    scrapListEl.querySelectorAll("[data-scrap-idx]").forEach((btn) => {
      btn.addEventListener("click", () => openScrapModal(Number(btn.dataset.scrapIdx)));
    });
  }

  function renderDossier() {
    const ch = CAST_DOSSIERS[activeIdx];

    orbitEl.querySelectorAll("[data-cast-idx]").forEach((btn, i) => {
      const on = i === activeIdx;
      btn.classList.toggle("is-active", on);
      btn.setAttribute("aria-selected", on ? "true" : "false");
    });

    if (counterEl) {
      counterEl.textContent = `0${activeIdx + 1} / 0${CAST_DOSSIERS.length}`;
    }

    if (sectionEl) {
      sectionEl.style.setProperty("--desk-neon-1", ch.neon1 || ch.color);
      sectionEl.style.setProperty("--desk-neon-2", ch.neon2 || ch.color);
    }

    dossierEl.style.setProperty("--char-accent", ch.color);
    dossierEl.innerHTML = `
      ${renderLeadCitizenIdCard(ch, activeIdx)}
      <div class="cast-id-action-bar">
        <button type="button" class="cast-id-flip-btn" data-flip-lead-card aria-pressed="false">↻ Lật mặt sau hồ sơ</button>
      </div>
    `;

    attachCitizenIdInteractions(dossierEl);

    const cardEl = dossierEl.querySelector(".noc-id-card");
    const flipBtn = dossierEl.querySelector("[data-flip-lead-card]");
    const syncFlipBtn = () => {
      if (!flipBtn || !cardEl) return;
      const flipped = cardEl.classList.contains("is-flipped");
      flipBtn.textContent = flipped ? "↻ Lật mặt trước thẻ ID" : "↻ Lật mặt sau hồ sơ";
      flipBtn.setAttribute("aria-pressed", flipped ? "true" : "false");
    };
    const playFlip = () => {
      if (typeof onCardFlip === "function") onCardFlip();
      requestAnimationFrame(syncFlipBtn);
    };

    if (cardEl) {
      cardEl.addEventListener("click", (e) => {
        if (!e.target.closest("button, input, a")) playFlip();
      });
      cardEl.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") playFlip();
      });
    }
    if (flipBtn && cardEl) {
      flipBtn.addEventListener("click", () => {
        cardEl.classList.toggle("is-flipped");
        playFlip();
      });
    }
  }

  function openScrapZoom(s) {
    if (!scrapZoomModal || !scrapZoomImg || !s?.photoSrc) return;
    scrapZoomImg.src = s.photoSrc;
    scrapZoomImg.alt = s.photoAlt || s.sketchCaption || s.code;
    scrapZoomImg.classList.toggle("is-cutout", s.photoKind === "cutout");
    if (scrapZoomCaption) scrapZoomCaption.textContent = s.sketchCaption || "";
    scrapZoomModal.hidden = false;
    scrapZoomModal.setAttribute("aria-hidden", "false");
    requestAnimationFrame(() => {
      requestAnimationFrame(() => scrapZoomModal.classList.add("is-open"));
    });
    if (scrapZoomCloseBtn) scrapZoomCloseBtn.focus({ preventScroll: true });
  }

  function closeScrapZoom() {
    if (!scrapZoomModal || scrapZoomModal.hidden) return;
    scrapZoomModal.classList.remove("is-open");
    scrapZoomModal.hidden = true;
    scrapZoomModal.setAttribute("aria-hidden", "true");
    if (scrapZoomImg) scrapZoomImg.src = "";
  }

  function renderScrapModal() {
    if (!scrapCloseupEl || activeScrapIdx < 0) return;
    const s = MYSTERY_SCRAPS[activeScrapIdx];
    const currentGuess = guessedOwners[s.id] || "";

    scrapCloseupEl.dataset.burn = s.burnVariant;
    if (scrapCounterEl) {
      scrapCounterEl.textContent = `${s.code} · 0${activeScrapIdx + 1} / 0${MYSTERY_SCRAPS.length}`;
    }

    scrapCloseupEl.innerHTML = `
      <div class="scrap-paper-grain" aria-hidden="true"></div>
      <div class="scrap-burn-edge" aria-hidden="true"></div>

      <header class="scrap-head">
        <div>
          <span class="scrap-code-tag">${s.code} · VÔ DANH</span>
          <span class="scrap-origin">${s.recoveredFrom}</span>
        </div>
        <span class="scrap-anon-stamp">CHỦ NHÂN: ???</span>
      </header>

      <figure class="scrap-photo-wrap is-${s.photoKind || "photo"}" style="--photo-tilt:${s.photoTilt || 0}deg">
        <button type="button" class="scrap-photo-btn" data-zoom-scrap-photo aria-label="Phóng to ảnh manh mối">
          <span class="scrap-photo-tape tape-tl" aria-hidden="true"></span>
          <span class="scrap-photo-tape tape-tr" aria-hidden="true"></span>
          <img class="scrap-photo-img" src="${s.photoSrc}" alt="${s.photoAlt || s.code}" loading="lazy" decoding="async" />
          <span class="scrap-photo-zoom-pill" aria-hidden="true">Phóng to ⤢</span>
        </button>
        <figcaption>${s.sketchCaption}</figcaption>
      </figure>

      <div class="scrap-diary-body">
        <span class="scrap-diary-label">${s.diaryLabel || "Trang nhật ký xé dở"}</span>
        ${s.fragments.map((line) => `<p class="scrap-diary-entry">${line}</p>`).join("")}
      </div>

      <figure class="scrap-pasted-note">
        <span class="scrap-note-tape tape-left" aria-hidden="true"></span>
        <span class="scrap-note-tape tape-right" aria-hidden="true"></span>
        <figcaption class="scrap-sig-lbl">MẢNH GIẤY DÁN ĐÈ · LỜI ĐỂ LẠI</figcaption>
        <blockquote class="scrap-sig-quote">“${s.signatureQuote}”</blockquote>
      </figure>

      <div class="scrap-guess-bar">
        <div class="scrap-guess-head">
          <span class="scrap-guess-lbl">Ghim suy đoán của bạn (không tiết lộ đáp án):</span>
          <div class="scrap-guess-chips" role="group" aria-label="Suy đoán chủ nhân mảnh giấy">
            ${CAST_DOSSIERS.map(
              (c) => `
              <button type="button"
                      class="scrap-guess-btn${currentGuess === c.shortName ? " is-picked" : ""}"
                      data-guess-name="${c.shortName}">${c.shortName}</button>
            `
            ).join("")}
          </div>
        </div>
        <p class="scrap-guess-note" aria-live="polite">
          ${
            currentGuess
              ? `Đã ghim suy đoán: <strong>${currentGuess}</strong> — sự thật chỉ lộ diện khi bạn thực sự gặp họ trong Nocturne.`
              : "Chọn một cái tên để đánh dấu lên dây chứng cứ, hoặc giữ nguyên ẩn số."
          }
        </p>
      </div>
    `;

    const zoomTrigger = scrapCloseupEl.querySelector("[data-zoom-scrap-photo]");
    if (zoomTrigger) {
      zoomTrigger.addEventListener("click", () => openScrapZoom(s));
    }

    scrapCloseupEl.querySelectorAll("[data-guess-name]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const picked = btn.dataset.guessName;
        if (guessedOwners[s.id] === picked) {
          delete guessedOwners[s.id];
        } else {
          guessedOwners[s.id] = picked;
        }
        renderHangingScraps();
        renderScrapModal();
      });
    });
  }

  function openScrapModal(idx) {
    if (!scrapModal || !scrapCloseupEl) return;
    activeScrapIdx = (idx + MYSTERY_SCRAPS.length) % MYSTERY_SCRAPS.length;
    if (typeof onPageTurn === "function") onPageTurn();
    renderHangingScraps();
    renderScrapModal();

    scrapModal.hidden = false;
    scrapModal.setAttribute("aria-hidden", "false");
    document.body.classList.add("modal-open");
    scrapModal.classList.remove("is-open");
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        scrapModal.classList.add("is-open");
      });
    });
    if (scrapCloseBtn) scrapCloseBtn.focus({ preventScroll: true });
  }

  function closeScrapModal() {
    closeScrapZoom();
    if (!scrapModal || scrapModal.hidden) return;
    scrapModal.classList.remove("is-open");
    scrapModal.hidden = true;
    scrapModal.setAttribute("aria-hidden", "true");
    document.body.classList.remove("modal-open");
    const lastIdx = activeScrapIdx;
    activeScrapIdx = -1;
    renderHangingScraps();
    const trigger = scrapListEl.querySelector(`[data-scrap-idx="${lastIdx}"]`);
    if (trigger) trigger.focus({ preventScroll: true });
  }

  function stepScrap(delta) {
    if (activeScrapIdx < 0) return;
    closeScrapZoom();
    activeScrapIdx = (activeScrapIdx + delta + MYSTERY_SCRAPS.length) % MYSTERY_SCRAPS.length;
    if (typeof onPageTurn === "function") onPageTurn();
    renderHangingScraps();
    renderScrapModal();
    scrapCloseupEl.classList.remove("is-flipping");
    void scrapCloseupEl.offsetWidth;
    scrapCloseupEl.classList.add("is-flipping");
  }

  function step(delta) {
    activeIdx = (activeIdx + delta + CAST_DOSSIERS.length) % CAST_DOSSIERS.length;
    if (typeof onCardFlip === "function") onCardFlip();
    renderDossier();
  }

  if (prevBtn) prevBtn.addEventListener("click", () => step(-1));
  if (nextBtn) nextBtn.addEventListener("click", () => step(1));

  if (scrapModal) {
    scrapModal.querySelectorAll("[data-close-scrap]").forEach((el) => {
      el.addEventListener("click", closeScrapModal);
    });
  }
  if (scrapCloseBtn) scrapCloseBtn.addEventListener("click", closeScrapModal);
  if (scrapPrevBtn) scrapPrevBtn.addEventListener("click", () => stepScrap(-1));
  if (scrapNextBtn) scrapNextBtn.addEventListener("click", () => stepScrap(1));
  if (scrapZoomModal) {
    scrapZoomModal.querySelectorAll("[data-close-scrap-zoom]").forEach((el) => {
      el.addEventListener("click", closeScrapZoom);
    });
  }
  if (scrapZoomCloseBtn) scrapZoomCloseBtn.addEventListener("click", closeScrapZoom);
  if (scrapZoomImg) scrapZoomImg.addEventListener("click", closeScrapZoom);

  // Keyboard navigation for both modal scraps and Cast dossiers
  if (sectionEl && typeof IntersectionObserver !== "undefined") {
    const obs = new IntersectionObserver(
      (entries) => {
        isSectionInView = entries.some((e) => e.isIntersecting);
      },
      { threshold: 0.25 }
    );
    obs.observe(sectionEl);
  }

  document.addEventListener("keydown", (e) => {
    if (scrapZoomModal && !scrapZoomModal.hidden) {
      if (e.key === "Escape") {
        e.preventDefault();
        closeScrapZoom();
      }
      return;
    }
    if (scrapModal && !scrapModal.hidden) {
      if (e.key === "Escape") {
        e.preventDefault();
        closeScrapModal();
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        stepScrap(-1);
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        stepScrap(1);
      }
      return;
    }

    if (!isSectionInView) return;
    if (document.body.classList.contains("modal-open")) return;
    const tag = (e.target && e.target.tagName) || "";
    if (["INPUT", "TEXTAREA", "SELECT"].includes(tag)) return;
    if (e.key === "ArrowLeft") step(-1);
    else if (e.key === "ArrowRight") step(1);
  });

  // Touch swipe on the center dossier card
  let touchStartX = 0;
  let touchStartY = 0;
  dossierEl.addEventListener(
    "touchstart",
    (e) => {
      const t = e.touches && e.touches[0];
      if (!t) return;
      touchStartX = t.clientX;
      touchStartY = t.clientY;
    },
    { passive: true }
  );
  dossierEl.addEventListener(
    "touchend",
    (e) => {
      const t = e.changedTouches && e.changedTouches[0];
      if (!t) return;
      const dx = t.clientX - touchStartX;
      const dy = t.clientY - touchStartY;
      if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.2) {
        step(dx < 0 ? 1 : -1);
      }
    },
    { passive: true }
  );

  renderIdOrbit();
  renderHangingScraps();
  renderDossier();
}

function initHeatLadderSection() {
  const section = document.getElementById("sec-heat");
  const ladderEl = document.getElementById("heat-ladder");
  const activeBadge = document.getElementById("heat-active-badge");

  if (!section || !ladderEl) return;

  ladderEl.innerHTML = HEAT_LEVELS.map(
    (h) => `
      <button type="button"
              class="heat-step${h.level === 0 ? " is-active" : ""}"
              data-heat-level="${h.level}"
              style="--step-color:${h.color}">
        <div class="heat-step-rail">
          <span class="heat-step-num">${h.level}</span>
        </div>
        <div class="heat-step-content">
          <div class="heat-step-head">
            <strong>${h.label}</strong>
            <span class="heat-step-pill">HEAT ${h.level}/5</span>
          </div>
          <p class="heat-step-desc">${h.desc}</p>
          <div class="heat-step-msg">${h.msg}</div>
        </div>
      </button>
    `
  ).join("");

  let currentLevel = 0;

  function activateLevel(lvl) {
    const item = HEAT_LEVELS[lvl] || HEAT_LEVELS[0];
    currentLevel = item.level;
    section.dataset.heatLevel = String(currentLevel);
    section.style.setProperty("--heat-color", item.color);
    section.classList.toggle("is-heat-critical", currentLevel >= 4);

    if (activeBadge) {
      activeBadge.textContent = `MỨC ${currentLevel}/5 · ${item.label.split("·")[1]?.trim() || item.label}`;
    }

    ladderEl.querySelectorAll(".heat-step").forEach((el) => {
      const n = Number(el.dataset.heatLevel);
      el.classList.toggle("is-active", n === currentLevel);
      el.classList.toggle("is-passed", n < currentLevel);
    });
  }

  ladderEl.querySelectorAll(".heat-step").forEach((btn) => {
    btn.addEventListener("click", () => activateLevel(Number(btn.dataset.heatLevel)));
  });

  if (typeof IntersectionObserver !== "undefined") {
    const obs = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            activateLevel(Number(entry.target.dataset.heatLevel));
          }
        }
      },
      { threshold: 0.6, rootMargin: "-22% 0px -30% 0px" }
    );
    ladderEl.querySelectorAll(".heat-step").forEach((el) => obs.observe(el));
  }

  activateLevel(0);
}

function initRulesSection() {
  const listEl = document.getElementById("rules-list");
  const stageEl = document.getElementById("rules-board-stage");
  const svgEl = document.getElementById("rules-strings-svg");
  const calloutEl = document.getElementById("rules-link-callout");
  if (!listEl) return;

  listEl.innerHTML = LIVING_RULES.map(
    (r) => `
      <article class="rule-item rule-pin-card${r.featured ? " is-priority" : ""}"
               data-rule-id="${r.id}"
               tabindex="0"
               style="--rule-tilt:${r.tiltDeg || 0}deg">
        <div class="rule-card-sheet">
          <span class="rule-pin is-${r.pinColor || "red"}" aria-hidden="true"></span>
          ${r.featured ? `<span class="rule-priority-tape" aria-hidden="true"></span>` : ""}
          <div class="rule-card-head">
            <span class="rule-num">LUẬT #${r.num}</span>
            <span class="rule-tag${r.featured ? " is-priority-tag" : ""}">${r.tag}</span>
          </div>
          <h3>${r.title}</h3>
          <p class="rule-card-body">${r.body}</p>
          <div class="rule-card-callout">${r.callout}</div>
        </div>
      </article>
    `
  ).join("");

  const cards = Array.from(listEl.querySelectorAll("[data-rule-id]"));
  const ruleMap = new Map(LIVING_RULES.map((r) => [r.id, r]));
  const calloutTextEl = calloutEl ? calloutEl.querySelector("p") : null;
  const defaultCallout =
    "Bấm hoặc rê chuột vào một thẻ ghim để soi sáng các sợi dây nhân–quả. Đặc biệt lưu ý Thẻ #06: mọi hội thoại chỉ mình bạn thấy và mã hóa cục bộ (.nocsave).";

  let lockedId = null;

  function getOffsetInStage(el) {
    let x = 0;
    let y = 0;
    let cur = el;
    while (cur && cur !== stageEl) {
      x += cur.offsetLeft;
      y += cur.offsetTop;
      cur = cur.offsetParent;
    }
    return { x, y };
  }

  function drawStrings() {
    if (!stageEl || !svgEl) return;
    const w = Math.max(1, Math.round(stageEl.offsetWidth));
    const h = Math.max(1, Math.round(stageRectHeight()));
    svgEl.setAttribute("viewBox", `0 0 ${w} ${h}`);

    const flattenTilt = window.innerWidth <= 480;
    const pinPoints = new Map();
    cards.forEach((card) => {
      const sheet = card.querySelector(".rule-card-sheet");
      const pin = card.querySelector(".rule-pin");
      if (!sheet || !pin) return;

      const sheetPos = getOffsetInStage(sheet);
      const sw = sheet.offsetWidth;
      const sh = sheet.offsetHeight;
      const pinLocalX = pin.offsetLeft + pin.offsetWidth / 2;
      const pinLocalY = pin.offsetTop + pin.offsetHeight / 2;

      const deg = flattenTilt
        ? 0
        : parseFloat(card.style.getPropertyValue("--rule-tilt")) || 0;
      const rad = (deg * Math.PI) / 180;
      const cos = Math.cos(rad);
      const sin = Math.sin(rad);

      const dx = pinLocalX - sw / 2;
      const dy = pinLocalY - sh / 2;

      pinPoints.set(card.dataset.ruleId, {
        x: sheetPos.x + sw / 2 + dx * cos - dy * sin,
        y: sheetPos.y + sh / 2 + dx * sin + dy * cos,
      });
    });

    const parts = [];
    for (const edge of RULE_LINKS) {
      const a = pinPoints.get(edge.from);
      const b = pinPoints.get(edge.to);
      if (!a || !b) continue;
      const mx = (a.x + b.x) / 2;
      const my = (a.y + b.y) / 2;
      const dist = Math.hypot(b.x - a.x, b.y - a.y);
      const sag = Math.min(38, Math.max(10, dist * 0.095));
      parts.push(
        `<path class="rule-string" data-from="${edge.from}" data-to="${edge.to}" d="M ${a.x.toFixed(1)} ${a.y.toFixed(1)} Q ${mx.toFixed(1)} ${(my + sag).toFixed(1)} ${b.x.toFixed(1)} ${b.y.toFixed(1)}" />`
      );
      parts.push(`<circle class="rule-string-knot" cx="${a.x.toFixed(1)}" cy="${a.y.toFixed(1)}" r="2.8" />`);
      parts.push(`<circle class="rule-string-knot" cx="${b.x.toFixed(1)}" cy="${b.y.toFixed(1)}" r="2.8" />`);
    }
    svgEl.innerHTML = parts.join("");
    applyFocus(activeFocusId);
  }

  function stageRectHeight() {
    return stageEl ? stageEl.offsetHeight : 1;
  }

  let activeFocusId = null;

  function applyFocus(focusId) {
    activeFocusId = focusId || null;
    const connected = new Set();
    if (activeFocusId) {
      for (const edge of RULE_LINKS) {
        if (edge.from === activeFocusId) connected.add(edge.to);
        if (edge.to === activeFocusId) connected.add(edge.from);
      }
    }

    cards.forEach((card) => {
      const id = card.dataset.ruleId;
      const isFocused = id === activeFocusId;
      const isConn = activeFocusId ? connected.has(id) : false;
      card.classList.toggle("is-focused", isFocused);
      card.classList.toggle("is-connected", isConn);
      card.classList.toggle("is-dimmed", Boolean(activeFocusId && !isFocused && !isConn));
    });

    if (svgEl) {
      svgEl.querySelectorAll(".rule-string").forEach((path) => {
        const hit =
          activeFocusId &&
          (path.dataset.from === activeFocusId || path.dataset.to === activeFocusId);
        path.classList.toggle("is-lit", Boolean(hit));
        path.classList.toggle("is-muted", Boolean(activeFocusId && !hit));
      });
    }

    if (calloutTextEl) {
      if (activeFocusId && ruleMap.has(activeFocusId)) {
        calloutTextEl.textContent = ruleMap.get(activeFocusId).linkSummary;
      } else {
        calloutTextEl.textContent = defaultCallout;
      }
    }
  }

  cards.forEach((card) => {
    const id = card.dataset.ruleId;
    card.addEventListener("mouseenter", () => {
      if (!lockedId) applyFocus(id);
    });
    card.addEventListener("mouseleave", () => {
      if (!lockedId) applyFocus(null);
    });
    card.addEventListener("click", (e) => {
      e.stopPropagation();
      lockedId = lockedId === id ? null : id;
      applyFocus(lockedId);
    });
    card.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        lockedId = lockedId === id ? null : id;
        applyFocus(lockedId);
      }
    });
  });

  if (stageEl) {
    stageEl.addEventListener("click", () => {
      if (lockedId) {
        lockedId = null;
        applyFocus(null);
      }
    });
  }

  requestAnimationFrame(() => requestAnimationFrame(drawStrings));
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => requestAnimationFrame(drawStrings));
  }
  window.addEventListener("resize", () => requestAnimationFrame(drawStrings), { passive: true });
  if (stageEl && typeof ResizeObserver !== "undefined") {
    const ro = new ResizeObserver(() => requestAnimationFrame(drawStrings));
    ro.observe(stageEl);
  }
  applyFocus(null);
}

function initPortalIdCard({ onCardFlip } = {}) {
  const mountEl = document.getElementById("portal-id-mount");
  const chipsEl = document.getElementById("portal-link-chips");
  if (!mountEl) return;

  if (typeof onCardFlip === "function") {
    mountEl.addEventListener("click", (e) => {
      if (e.target.closest(".noc-id-card")) onCardFlip();
    });
    mountEl.addEventListener("keydown", (e) => {
      if ((e.key === "Enter" || e.key === " ") && e.target.closest(".noc-id-card")) {
        onCardFlip();
      }
    });
  }

  const modes = ["Standard", "Outdated", "Modified", "Unlinked"];

  function renderCard(linkStatus) {
    const cardData = {
      citizenId: "NSAT-2189-????",
      registryNo: "BDC-MID-PENDING",
      name: "[ CHỜ ĐĂNG KÝ ]",
      age: 25,
      bornYear: "21??",
      genderCode: "X",
      pronouns: "Tùy chọn khi đăng ký",
      residenceDistrict: "Midtown",
      currentDistrict: "Midtown",
      locationId: "MID-06",
      occupation: "Cư dân mới Nocturne",
      linkStatus,
      avatarUrl: null,
      heat: 0,
      credits: 900,
      neuralLoad: linkStatus === "Unlinked" ? "EXEMPT" : 1,
      linkCategory: "Pending",
      linkManifestation:
        "Lật thẻ để xem mặt mã hóa. Hồ sơ thật sẽ được khởi tạo cục bộ trên máy của bạn.",
      issued: "2189",
      expires: "2191",
    };

    mountEl.innerHTML = renderCitizenIdCardHtml(cardData, { compact: false });
    attachCitizenIdInteractions(mountEl);

    if (chipsEl) {
      chipsEl.querySelectorAll("[data-id-link]").forEach((btn) => {
        const on = btn.dataset.idLink === linkStatus;
        btn.classList.toggle("is-active", on);
        btn.setAttribute("aria-pressed", on ? "true" : "false");
      });
    }
  }

  if (chipsEl) {
    chipsEl.innerHTML = modes
      .map(
        (m) => `
        <button type="button" class="portal-link-chip" data-id-link="${m}">${m}</button>
      `
      )
      .join("");
    chipsEl.querySelectorAll("[data-id-link]").forEach((btn) => {
      btn.addEventListener("click", () => renderCard(btn.dataset.idLink));
    });
  }

  renderCard("Standard");
}

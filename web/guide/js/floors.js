/**
 * NOCTURNE (2189) — 5-Floor Vertical Elevator Showcase
 * - Scroll tự nhiên: crossfade mượt qua IntersectionObserver (KHÔNG đóng cửa thang máy cưỡng bức).
 * - Bấm nút tầng / thumbnail ở thanh chọn: chạy hiệu ứng cửa thang máy 0.45s thanh lịch rồi chuyển tầng.
 * - Zero District: làm mờ thanh điều hướng bên trái ("Mất tín hiệu") kèm nút rời vùng mất sóng.
 * - The Ether: ánh sáng oải hương không trọng lực dịu mắt.
 */

import { FLOORS } from "./data.js";

const REDUCE_MOTION =
  typeof window !== "undefined" &&
  window.matchMedia &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export function initFloors({ onFloorChange, onDoorTrigger } = {}) {
  const section = document.getElementById("sec-floors");
  const backdropLayer = document.getElementById("floor-backdrop");
  const panelEl = document.getElementById("floor-panel");
  const selectorEl = document.getElementById("floor-selector");
  const gaugeFill = document.getElementById("elevation-gauge-fill");
  const gaugeLabel = document.getElementById("elevation-gauge-label");
  const doorsEl = document.getElementById("elevator-doors");
  const scrollTrack = document.getElementById("floors-scroll-track");
  const exitZeroBtn = document.getElementById("rail-exit-zero");

  if (!section || !backdropLayer || !panelEl || !selectorEl || !scrollTrack) {
    return { selectFloor: () => {} };
  }

  let activeIdx = 0;
  let activeTab = "vibe";
  let doorLock = false;
  let doorTimer = 0;
  let ignoreScrollUntil = 0;

  // Preload all 5 district artworks so crossfades never flash dark
  FLOORS.forEach((f) => {
    const img = new Image();
    img.src = f.image;
  });

  // Render stacked backdrop images
  backdropLayer.innerHTML = FLOORS.map(
    (f, i) => `
      <div class="floor-bg-slide${i === 0 ? " is-active" : ""}${f.highContrastScrim ? " is-bright" : ""}"
           data-floor-bg="${f.id}"
           style="background-image:url('${f.image}')"></div>
    `
  ).join("");

  // Render floor selector strip (click triggers elevator doors)
  selectorEl.innerHTML = FLOORS.map(
    (f, i) => `
      <button type="button"
              class="floor-chip${i === 0 ? " is-active" : ""}"
              data-floor-btn="${i}"
              style="--chip-accent:${f.color}">
        <span class="floor-chip-code">${f.floorCode}</span>
        <span class="floor-chip-name">${f.name}</span>
        <span class="floor-chip-alt">${f.altitudeShort}</span>
      </button>
    `
  ).join("");

  // Render 5 scroll sentinel milestones (only for natural scroll descent)
  scrollTrack.innerHTML = FLOORS.map(
    (f, i) => `<div class="floor-sentinel" data-floor-sentinel="${i}" aria-hidden="true"></div>`
  ).join("");

  function renderPanel(floor) {
    const items = floor.tabs[activeTab] || [];
    const bulletsHtml = `<ul class="floor-bullets">${items.map((line) => `<li>${line}</li>`).join("")}</ul>`;

    const specialBadge = floor.isZeroZone
      ? `<span class="floor-special-badge is-zero">MẤT TÍN HIỆU // ZERO ZONE</span>`
      : floor.isEther
        ? `<span class="floor-special-badge is-ether">KHÔNG TRỌNG LỰC · LỚP SỐ</span>`
        : `<span class="floor-special-badge">${floor.floorCode} · ${floor.tag}</span>`;

    panelEl.innerHTML = `
      <div class="floor-panel-head">
        <div class="floor-kicker-row">
          ${specialBadge}
          <span class="floor-alt-pill">${floor.altitude}</span>
        </div>
        <h3 class="floor-title">${floor.name}</h3>
        <p class="floor-tagline">${floor.tagline}</p>
      </div>

      <div class="floor-specs">
        <div class="floor-spec-row">
          <span class="meta-lbl">Địa thế</span>
          <span class="meta-val">${floor.geography}</span>
        </div>
        <div class="floor-spec-row">
          <span class="meta-lbl">Cư dân</span>
          <span class="meta-val">${floor.demographics}</span>
        </div>
        <div class="floor-spec-row">
          <span class="meta-lbl">Vai trò</span>
          <span class="meta-val">${floor.strategicRole}</span>
        </div>
      </div>

      <div class="floor-tabs" role="tablist" aria-label="Thông tin ${floor.name}">
        <button type="button" role="tab" aria-selected="${activeTab === "vibe"}" class="floor-tab${activeTab === "vibe" ? " is-active" : ""}" data-ftab="vibe">Không khí &amp; Luật</button>
        <button type="button" role="tab" aria-selected="${activeTab === "friction"}" class="floor-tab${activeTab === "friction" ? " is-active" : ""}" data-ftab="friction">Vết nứt ngầm</button>
        <a href="#sec-atlas" class="floor-atlas-jump">Điểm mốc trên Atlas ↓</a>
      </div>

      <div class="floor-tab-body">
        ${bulletsHtml}
      </div>
    `;

    panelEl.querySelectorAll("[data-ftab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeTab = btn.dataset.ftab;
        renderPanel(FLOORS[activeIdx]);
      });
    });
  }

  function applyFloor(idx, { emit = true } = {}) {
    if (idx < 0 || idx >= FLOORS.length) return;
    activeIdx = idx;
    const floor = FLOORS[idx];

    section.style.setProperty("--floor-accent", floor.color);
    section.style.setProperty("--floor-accent-2", floor.accent2 || floor.color);
    section.dataset.activeFloor = floor.id;
    section.classList.toggle("is-zero-active", Boolean(floor.isZeroZone));
    section.classList.toggle("is-ether-active", Boolean(floor.isEther));

    backdropLayer.querySelectorAll("[data-floor-bg]").forEach((el, i) => {
      el.classList.toggle("is-active", i === idx);
    });

    selectorEl.querySelectorAll("[data-floor-btn]").forEach((btn, i) => {
      btn.classList.toggle("is-active", i === idx);
    });

    const pct = ((idx + 1) / FLOORS.length) * 100;
    if (gaugeFill) gaugeFill.style.height = `${pct}%`;
    if (gaugeLabel) gaugeLabel.textContent = floor.altitudeShort;

    renderPanel(floor);

    if (emit && typeof onFloorChange === "function") {
      onFloorChange(floor, idx);
    }
  }

  function getSectionScrollMetrics() {
    const rect = section.getBoundingClientRect();
    const sectionTop = window.scrollY + rect.top;
    const scrollable = Math.max(1, rect.height - window.innerHeight);
    return { rect, sectionTop, scrollable };
  }

  function scrollToFloorBand(idx, behavior) {
    const { sectionTop, scrollable } = getSectionScrollMetrics();
    const targetY = Math.round(sectionTop + ((idx + 0.5) / FLOORS.length) * scrollable);
    window.scrollTo({ top: targetY, behavior });
  }

  function playDoorsThenSwitch(idx, scrollIntoMilestone = true) {
    if (doorLock) return;

    if (REDUCE_MOTION || !doorsEl) {
      applyFloor(idx);
      if (scrollIntoMilestone) {
        ignoreScrollUntil = Date.now() + 700;
        scrollToFloorBand(idx, "smooth");
      }
      return;
    }

    doorLock = true;
    if (typeof onDoorTrigger === "function") onDoorTrigger();
    doorsEl.classList.add("is-closing");
    doorsEl.setAttribute("aria-hidden", "false");

    clearTimeout(doorTimer);
    doorTimer = setTimeout(() => {
      applyFloor(idx);
      if (scrollIntoMilestone) {
        ignoreScrollUntil = Date.now() + 900;
        scrollToFloorBand(idx, "auto");
      }
      doorsEl.classList.remove("is-closing");
      doorsEl.classList.add("is-opening");
      setTimeout(() => {
        doorsEl.classList.remove("is-opening");
        doorsEl.setAttribute("aria-hidden", "true");
        doorLock = false;
      }, 240);
    }, 220);
  }

  selectorEl.querySelectorAll("[data-floor-btn]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const idx = Number(btn.dataset.floorBtn);
      playDoorsThenSwitch(idx, true);
    });
  });

  if (exitZeroBtn) {
    exitZeroBtn.addEventListener("click", () => {
      // Return cleanly to Midtown (index 1)
      playDoorsThenSwitch(1, true);
    });
  }

  // Strictly monotonic scroll progress tracking (AUR → MID → UND → ZRO → ETH)
  let scrollRaf = 0;
  function syncFloorFromScroll() {
    scrollRaf = 0;
    if (Date.now() < ignoreScrollUntil) return;
    const { rect, scrollable } = getSectionScrollMetrics();
    if (rect.bottom <= 0 || rect.top >= window.innerHeight) return;
    const progress = Math.max(0, Math.min(1, -rect.top / scrollable));
    const idx = Math.min(FLOORS.length - 1, Math.floor(progress * FLOORS.length));
    if (idx !== activeIdx) {
      applyFloor(idx);
    }
  }
  function scheduleFloorSync() {
    if (!scrollRaf) {
      scrollRaf = requestAnimationFrame(syncFloorFromScroll);
    }
  }
  window.addEventListener("scroll", scheduleFloorSync, { passive: true });
  window.addEventListener("resize", scheduleFloorSync, { passive: true });

  applyFloor(0, { emit: true });

  return {
    selectFloor(idx) {
      playDoorsThenSwitch(idx, true);
    },
    getCurrentFloor() {
      return FLOORS[activeIdx];
    },
  };
}

/**
 * NOCTURNE (2189) — Hidden Atlas Scan Lens, Strategic Sub-Locations & Fullscreen Lightbox
 * - Mobile-safe: TUYỆT ĐỐI KHÔNG đặt touch-action: none trên bản đồ để tránh khóa cuộn dọc.
 * - Desktop: rê chuột quét vòng kính sáng clip-path: circle(...), tự sáng các chấm trắng chiến lược lân cận.
 * - Khi chọn / rê vào 1 trong 5 ghim đặc khu lớn, toàn bộ chấm trắng địa điểm phụ của vùng đó bừng sáng kèm mã.
 */

import { ATLAS_PINS } from "./data.js";

export function initAtlasLens() {
  const stage = document.getElementById("atlas-stage");
  const pinsLayer = document.getElementById("atlas-pins");
  const callout = document.getElementById("atlas-callout");
  const openBtn = document.getElementById("open-atlas-lightbox");
  const lightbox = document.getElementById("atlas-lightbox");
  const closeBtn = document.getElementById("close-atlas-lightbox");

  if (!stage || !pinsLayer || !callout) return;

  const isMobileViewport =
    typeof window !== "undefined" &&
    window.matchMedia &&
    window.matchMedia("(max-width: 720px)").matches;
  let activeId = isMobileViewport ? null : "midtown";
  let activeSubCode = null;

  const mainPinsHtml = ATLAS_PINS.map(
    (pin) => `
      <button type="button"
              class="atlas-pin${pin.id === activeId ? " is-active" : ""}${pin.isZeroPin ? " is-zero-pin" : ""}"
              data-pin-id="${pin.id}"
              style="left:${pin.x}%; top:${pin.y}%; --pin-color:${pin.color}"
              aria-label="${pin.label}">
        <span class="atlas-pin-ring" aria-hidden="true"></span>
        <span class="atlas-pin-dot" aria-hidden="true"></span>
        <span class="atlas-pin-label">${pin.name}</span>
      </button>
    `
  ).join("");

  const subPinsHtml = ATLAS_PINS.flatMap((pin) =>
    (pin.subSpots || []).map(
      (sub) => `
        <button type="button"
                class="atlas-sub-pin"
                data-parent-id="${pin.id}"
                data-sub-code="${sub.code}"
                data-x="${sub.x}"
                data-y="${sub.y}"
                style="left:${sub.x}%; top:${sub.y}%; --pin-color:${pin.color}"
                title="${sub.code} · ${sub.name}"
                aria-label="${sub.code} — ${sub.name}">
          <span class="atlas-sub-dot" aria-hidden="true"></span>
          <span class="atlas-sub-tag">${sub.code}</span>
        </button>
      `
    )
  ).join("");

  // Render strategic white sub-dots underneath major district pills
  pinsLayer.innerHTML = subPinsHtml + mainPinsHtml;

  const subPinEls = Array.from(pinsLayer.querySelectorAll(".atlas-sub-pin"));

  function updateLensProximity(xPct, yPct) {
    const threshold = 16;
    for (let i = 0; i < subPinEls.length; i += 1) {
      const el = subPinEls[i];
      const sx = Number(el.dataset.x);
      const sy = Number(el.dataset.y);
      const dist = Math.hypot(sx - xPct, sy - yPct);
      el.classList.toggle("is-in-lens", dist <= threshold);
    }
  }

  function moveLens(xPct, yPct) {
    const cx = Math.max(4, Math.min(96, xPct));
    const cy = Math.max(6, Math.min(94, yPct));
    stage.style.setProperty("--lens-x", `${cx.toFixed(1)}%`);
    stage.style.setProperty("--lens-y", `${cy.toFixed(1)}%`);
    updateLensProximity(cx, cy);
  }

  function syncSubPinStates() {
    for (let i = 0; i < subPinEls.length; i += 1) {
      const el = subPinEls[i];
      const isParentActive = el.dataset.parentId === activeId;
      const isSubSelected = Boolean(activeSubCode && el.dataset.subCode === activeSubCode);
      el.classList.toggle("is-district-active", isParentActive);
      el.classList.toggle("is-sub-selected", isSubSelected);
    }
  }

  function renderCallout(pin) {
    const subs = pin.subSpots || [];
    callout.style.setProperty("--callout-accent", pin.color);
    callout.innerHTML = `
      <div class="callout-top">
        <span class="callout-badge">${pin.altitude}</span>
        <span class="callout-coord">X:${pin.x}% · Y:${pin.y}%</span>
      </div>
      <h3 class="callout-title">${pin.label}</h3>
      <p class="callout-copy">${pin.summary}</p>
      <div class="callout-transit">${pin.transit}</div>

      <div class="callout-subspots">
        <div class="callout-sub-head">ĐỊA ĐIỂM CHIẾN LƯỢC (${subs.length})</div>
        <div class="callout-sub-list">
          ${subs
            .map(
              (sub) => `
              <button type="button"
                      class="callout-sub-item${activeSubCode === sub.code ? " is-selected" : ""}"
                      data-focus-sub="${sub.code}"
                      data-parent-id="${pin.id}">
                <span class="sub-item-code">${sub.code}</span>
                <span class="sub-item-body">
                  <strong>${sub.name}</strong>
                  <small>${sub.role}</small>
                </span>
              </button>
            `
            )
            .join("")}
        </div>
      </div>
    `;

    callout.querySelectorAll("[data-focus-sub]").forEach((btn) => {
      btn.addEventListener("click", () => {
        selectSubSpot(btn.dataset.parentId, btn.dataset.focusSub, { focusLens: true });
      });
    });
  }

  function selectPin(id, { focusLens = true, clearSub = true } = {}) {
    const pin = ATLAS_PINS.find((p) => p.id === id);
    if (!pin) return;
    activeId = pin.id;
    if (clearSub) activeSubCode = null;

    pinsLayer.querySelectorAll(".atlas-pin").forEach((el) => {
      el.classList.toggle("is-active", el.dataset.pinId === id);
    });

    syncSubPinStates();
    if (focusLens) {
      moveLens(pin.x, pin.y);
    }
    renderCallout(pin);
  }

  function selectSubSpot(parentId, subCode, { focusLens = true } = {}) {
    const pin = ATLAS_PINS.find((p) => p.id === parentId);
    if (!pin) return;
    const sub = (pin.subSpots || []).find((s) => s.code === subCode);
    if (!sub) return;

    activeId = pin.id;
    activeSubCode = sub.code;

    pinsLayer.querySelectorAll(".atlas-pin").forEach((el) => {
      el.classList.toggle("is-active", el.dataset.pinId === parentId);
    });

    syncSubPinStates();
    if (focusLens) {
      moveLens(sub.x, sub.y);
    }
    renderCallout(pin);
  }

  pinsLayer.querySelectorAll(".atlas-pin").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      selectPin(btn.dataset.pinId, { focusLens: true });
    });
    btn.addEventListener("pointerenter", (e) => {
      if (e.pointerType === "mouse") {
        selectPin(btn.dataset.pinId, { focusLens: true });
      }
    });
  });

  subPinEls.forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      selectSubSpot(btn.dataset.parentId, btn.dataset.subCode, { focusLens: true });
    });
    btn.addEventListener("pointerenter", (e) => {
      if (e.pointerType === "mouse") {
        selectSubSpot(btn.dataset.parentId, btn.dataset.subCode, { focusLens: false });
      }
    });
  });

  // Desktop mouse scan lens (never blocks mobile touch scroll)
  stage.addEventListener(
    "pointermove",
    (e) => {
      if (e.pointerType !== "mouse") return;
      const rect = stage.getBoundingClientRect();
      if (rect.width < 10 || rect.height < 10) return;
      const xPct = ((e.clientX - rect.left) / rect.width) * 100;
      const yPct = ((e.clientY - rect.top) / rect.height) * 100;
      moveLens(xPct, yPct);
    },
    { passive: true }
  );

  // Tap/click anywhere on the map moves lens to nearest district pin
  stage.addEventListener("click", (e) => {
    if (e.target.closest(".atlas-pin") || e.target.closest(".atlas-sub-pin")) return;
    const rect = stage.getBoundingClientRect();
    if (rect.width < 10 || rect.height < 10) return;
    const xPct = ((e.clientX - rect.left) / rect.width) * 100;
    const yPct = ((e.clientY - rect.top) / rect.height) * 100;
    moveLens(xPct, yPct);

    let closest = ATLAS_PINS[0];
    let bestDist = Infinity;
    for (const pin of ATLAS_PINS) {
      const dx = pin.x - xPct;
      const dy = pin.y - yPct;
      const d = dx * dx + dy * dy;
      if (d < bestDist) {
        bestDist = d;
        closest = pin;
      }
    }
    if (closest) {
      selectPin(closest.id, { focusLens: false });
    }
  });

  // Lightbox controls
  if (lightbox && openBtn) {
    const open = () => {
      lightbox.hidden = false;
      lightbox.setAttribute("aria-hidden", "false");
      document.body.classList.add("modal-open");
      if (closeBtn) closeBtn.focus();
    };
    const close = () => {
      lightbox.hidden = true;
      lightbox.setAttribute("aria-hidden", "true");
      document.body.classList.remove("modal-open");
    };

    openBtn.addEventListener("click", open);
    if (closeBtn) closeBtn.addEventListener("click", close);
    lightbox.addEventListener("click", (e) => {
      if (e.target === lightbox) close();
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && !lightbox.hidden) close();
    });
  }

  function renderMobilePrompt() {
    callout.style.setProperty("--callout-accent", "#3b82f6");
    callout.innerHTML = `
      <div class="callout-top">
        <span class="callout-badge">BẢN ĐỒ 5 ĐẶC KHU</span>
        <span class="callout-coord">CHẠM ĐỂ XEM</span>
      </div>
      <h3 class="callout-title">Chọn một đặc khu trên bản đồ</h3>
      <p class="callout-copy">Chạm vào 1 trong 5 đặc khu trên bản đồ để xem các địa điểm con.</p>
    `;
  }

  if (activeId) {
    selectPin(activeId, { focusLens: true });
  } else {
    renderMobilePrompt();
  }
}

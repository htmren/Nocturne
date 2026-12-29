/**
 * NOCTURNE (2189) — Pure-Code Interactive Digital Citizen ID Card
 * HTML + CSS + SVG + Vanilla JS (không cần ảnh nền tĩnh).
 *
 * Đặc điểm:
 *   - Đúng chuẩn canon NSAT / BDC / năm 2189 (EXP 2191, mã cư trú AUR-07 / MID-06 / UND-08).
 *   - Cân đối vừa đủ thông tin (không rỗng, không nhồi nhét dày đặc).
 *   - 3D Holographic Tilt theo con trỏ chuột & click-to-flip xem mặt sau mã hóa.
 *   - Phản ứng "sống" theo 4 trạng thái Neural Link, đặc khu đang đứng (Zero District mất sóng,
 *     Modified vào Aurelia báo đỏ RESTRICTED) và mức truy vết Heat (0–5).
 */

export const DISTRICT_CARD_META = {
  Aurelia: {
    code: "AUR",
    idClass: "TIER-A",
    clearanceLabel: "TIER-A / SOVEREIGN",
    clearanceBars: 5,
    defaultResidence: "AUR-07 · Aurelia",
    accent: "#f59e0b",
    accessMap: { AUR: "ok", MID: "ok", UND: "ok", ETH: "ok" },
  },
  Midtown: {
    code: "MID",
    idClass: "CIV-2",
    clearanceLabel: "CIV-2 / METRO",
    clearanceBars: 3,
    defaultResidence: "MID-06 · Midtown",
    accent: "#3b82f6",
    accessMap: { AUR: "pass", MID: "ok", UND: "ok", ETH: "ok" },
  },
  Underline: {
    code: "UND",
    idClass: "CIV-3",
    clearanceLabel: "CIV-3 / SUB-LEVEL",
    clearanceBars: 2,
    defaultResidence: "UND-08 · Underline",
    accent: "#ff6b2b",
    accessMap: { AUR: "no", MID: "ok", UND: "ok", ETH: "ok" },
  },
  "Zero District": {
    code: "ZRO",
    idClass: "TEMP-0",
    clearanceLabel: "RESTRICTED / FRINGE",
    clearanceBars: 1,
    defaultResidence: "ZRO-06 · Vùng đệm",
    accent: "#a78bfa",
    accessMap: { AUR: "no", MID: "pass", UND: "ok", ETH: "no" },
  },
  "The Ether": {
    code: "ETH",
    idClass: "CIV-2",
    clearanceLabel: "CIV-2 / VIRTUAL",
    clearanceBars: 3,
    defaultResidence: "MID-06 · Node ETH-03",
    accent: "#8b5cf6",
    accessMap: { AUR: "pass", MID: "ok", UND: "ok", ETH: "ok" },
  },
};

export const LINK_CARD_META = {
  Standard: {
    banner: "// NEURAL LINK: STANDARD //",
    statusLabel: "SYNCED",
    implantGen: "NL-3.1",
  },
  Outdated: {
    banner: "// NEURAL LINK: LEGACY //",
    statusLabel: "LATENCY",
    implantGen: "NL-1.8",
  },
  Modified: {
    banner: "// NEURAL LINK: STANDARD* //",
    statusLabel: "MASKED",
    implantGen: "NL-3.1*",
  },
  Unlinked: {
    banner: "// ANALOG · CHARTER 2118 //",
    statusLabel: "EXEMPT",
    implantGen: "NONE",
  },
};

function escapeHtml(str) {
  return String(str ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function hashSeed(seed) {
  const s = String(seed || "NOCTURNE-2189");
  let h = 2166136261;
  for (let i = 0; i < s.length; i += 1) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function deriveCitizenCode(seed) {
  const n = (hashSeed(seed) % 9000) + 1000;
  return `NSAT-2189-${n}`;
}

export function deriveRegistryNo(district, seed) {
  const meta = DISTRICT_CARD_META[district] || DISTRICT_CARD_META.Midtown;
  const num = (hashSeed(`${district}:${seed}`) % 8999999) + 1000000;
  return `BDC-${meta.code}-${num}`;
}

function formatGenderCode(genderIdentity, customLabel) {
  if (genderIdentity === "Female") return "F";
  if (genderIdentity === "Male") return "M";
  if (genderIdentity === "NonBinary") return "NB";
  if (genderIdentity === "Custom") {
    const clean = String(customLabel || "").trim();
    return clean ? clean.slice(0, 10).toUpperCase() : "X";
  }
  return "X";
}

function buildBarcodeSvg(seed) {
  let bits = hashSeed(`BAR:${seed}`);
  const bars = [];
  let x = 0;
  for (let i = 0; i < 26; i += 1) {
    bits = Math.imul(bits ^ (bits >>> 13), 1597334677) >>> 0;
    const w = (bits & 1) ? 2 : 1;
    const draw = ((bits >> 2) & 3) !== 0;
    if (draw) {
      bars.push(`<rect x="${x}" y="0" width="${w}" height="18" />`);
    }
    x += w + 1.2;
  }
  return `<svg class="noc-id-barcode" viewBox="0 0 ${Math.ceil(x)} 18" preserveAspectRatio="none" aria-hidden="true">${bars.join("")}</svg>`;
}

function buildNeuralIconSvg(isUnlinked) {
  if (isUnlinked) {
    return `<svg class="noc-id-emblem" viewBox="0 0 28 28" aria-hidden="true">
      <circle cx="14" cy="14" r="11" fill="none" stroke="currentColor" stroke-width="1.4" stroke-dasharray="3 2.5" opacity="0.85"/>
      <path d="M9 14h10M14 9v10" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" opacity="0.7"/>
      <path d="M7.5 20.5L20.5 7.5" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/>
    </svg>`;
  }
  return `<svg class="noc-id-emblem" viewBox="0 0 28 28" aria-hidden="true">
    <circle cx="14" cy="14" r="11.5" fill="none" stroke="currentColor" stroke-width="1.4" opacity="0.85"/>
    <path d="M14 6v4M14 18v4M6 14h4M18 14h4M9.5 9.5l2.8 2.8M15.7 15.7l2.8 2.8M18.5 9.5l-2.8 2.8M12.3 15.7l-2.8 2.8" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" opacity="0.8"/>
    <circle cx="14" cy="14" r="2.8" fill="currentColor"/>
  </svg>`;
}

function buildChipSvg() {
  return `<svg class="noc-id-chip" viewBox="0 0 38 28" aria-hidden="true">
    <rect x="1" y="1" width="36" height="26" rx="4.5" fill="url(#nocChipGrad)" stroke="rgba(226,232,240,0.45)" stroke-width="1"/>
    <path d="M12 1v26M26 1v26M1 10h11M1 18h11M26 10h11M26 18h11M12 14h14" stroke="rgba(15,23,42,0.5)" stroke-width="1"/>
    <defs>
      <linearGradient id="nocChipGrad" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#dbeafe" stop-opacity="0.72"/>
        <stop offset="50%" stop-color="#94a3b8" stop-opacity="0.5"/>
        <stop offset="100%" stop-color="#cbd5e1" stop-opacity="0.68"/>
      </linearGradient>
    </defs>
  </svg>`;
}

function buildPortraitPlaceholderSvg() {
  return `<svg class="noc-id-silhouette" viewBox="0 0 120 160" aria-hidden="true">
    <g fill="none" stroke="currentColor" stroke-width="1.15" opacity="0.55">
      <ellipse cx="60" cy="56" rx="22" ry="27"/>
      <path d="M22 146c3-28 19-42 38-42s35 14 38 42"/>
      <path d="M38 56h44M60 29v54" opacity="0.35" stroke-dasharray="2 3"/>
      <path d="M16 18h14M16 18v14M104 18H90M104 18v14M16 142h14M16 142v-14M104 142H90M104 142v-14" opacity="0.8"/>
    </g>
    <text x="60" y="132" text-anchor="middle" fill="currentColor" font-size="8" font-family="monospace" opacity="0.55">NO PHOTO</text>
  </svg>`;
}

function buildSignatureSvg(seed) {
  const h = hashSeed(`SIG:${seed}`);
  const mid = 12 + (h % 6);
  const dip = 20 + ((h >> 4) % 5);
  return `<svg class="noc-id-sig" viewBox="0 0 110 28" aria-hidden="true">
    <path d="M4 ${dip} C 16 4, 24 ${dip + 2}, 34 ${mid} C 42 5, 48 22, 58 ${mid - 2} C 68 8, 76 18, 86 ${mid} L 106 ${mid - 1}" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" opacity="0.82"/>
  </svg>`;
}

function resolveBioMarkDisplay(linkStatus, identifyingMarks) {
  const clean = String(identifyingMarks || "").trim();
  if (linkStatus === "Unlinked") {
    return { label: "BIO-MARK · 2118", text: "[EXEMPT · CHARTER 2118]", state: "exempt" };
  }
  if (linkStatus === "Modified") {
    return { label: "BIO-MARK · SPOOF", text: "[MASKED // ERR-404]", state: "masked" };
  }
  if (linkStatus === "Outdated") {
    return { label: "BIO-MARK · LEGACY", text: "[LEGACY · UNSCANNED]", state: "legacy" };
  }
  if (clean) {
    return { label: "BIO-MARK · RECORDED", text: clean, state: "recorded" };
  }
  return { label: "BIO-MARK · NSAT", text: "NONE RECORDED", state: "none" };
}

export function buildCardDataFromLedger(ledger, avatarUrl = null, overrides = {}) {
  const mc = ledger?.mc_profile || {};
  const ws = ledger?.world_state || {};
  const inv = ledger?.investigation_state || {};
  const heatValues = Object.values(inv.heat_levels || {});
  const maxHeat = overrides.heat != null
    ? Number(overrides.heat)
    : heatValues.length
      ? Math.max(...heatValues.map((v) => Number(v) || 0))
      : 0;

  const residenceDistrict = overrides.residenceDistrict || mc.residence_district || "Midtown";
  const currentDistrict = overrides.currentDistrict || ws.district || residenceDistrict;
  const linkStatus = overrides.linkStatus || mc.neural_link_status || "Standard";
  const age = Math.max(18, Math.min(99, Number(mc.age) || 25));
  const seed = mc.mc_id || `${mc.name || "CITIZEN"}-${residenceDistrict}`;

  return {
    citizenId: deriveCitizenCode(seed),
    registryNo: deriveRegistryNo(residenceDistrict, seed),
    name: (mc.name || "CHƯA ĐẶT TÊN").trim(),
    age,
    bornYear: 2189 - age,
    genderCode: formatGenderCode(mc.gender_identity, mc.gender_custom_label),
    pronouns: `${mc.pronouns_public || "tôi - bạn"}${mc.pronouns_intimate_pref && mc.pronouns_intimate_pref !== "auto" ? ` · ${mc.pronouns_intimate_pref}` : ""}`,
    residenceDistrict,
    currentDistrict,
    locationId: overrides.locationId || ws.location_id || (DISTRICT_CARD_META[currentDistrict]?.defaultResidence?.split(" · ")[0] || "MID-05"),
    occupation: (mc.occupation || "Cư dân tự do Nocturne").trim(),
    linkStatus,
    identifyingMarks: (mc.identifying_marks || "").trim(),
    avatarUrl: avatarUrl || null,
    heat: Math.max(0, Math.min(5, Math.round(maxHeat))),
    credits: Number.isFinite(ws.credits) ? ws.credits : 900,
    neuralLoad: linkStatus === "Unlinked" ? "EXEMPT" : (ws.neural_load ?? 1),
    linkCategory: mc.unresolved_link?.category || "System",
    linkManifestation: mc.unresolved_link?.manifestation || "Dấu vết bất thường nhẹ quanh mốc 00:00:00.",
    issued: "03.14.2186",
    expires: "03.14.2191",
  };
}

export function renderCitizenIdCardHtml(data, { compact = false } = {}) {
  const resMeta = DISTRICT_CARD_META[data.residenceDistrict] || DISTRICT_CARD_META.Midtown;
  const zoneMeta = DISTRICT_CARD_META[data.currentDistrict] || resMeta;
  const linkMeta = LINK_CARD_META[data.linkStatus] || LINK_CARD_META.Standard;
  const bioMark = resolveBioMarkDisplay(data.linkStatus, data.identifyingMarks);

  const isZeroZone = data.currentDistrict === "Zero District";
  const isUnlinked = data.linkStatus === "Unlinked";
  const isRestricted = data.linkStatus === "Modified" && data.currentDistrict === "Aurelia";
  const heatTier = data.heat >= 4 ? "high" : data.heat === 3 ? "audit" : "calm";

  const displayStatus = isZeroZone && !isUnlinked
    ? "NO SIGNAL"
    : isRestricted
      ? "ALERT"
      : linkMeta.statusLabel;

  const displayBanner = isZeroZone && !isUnlinked
    ? "// SIGNAL LOST · ZERO ZONE //"
    : isRestricted
      ? "// ACCESS VIOLATION // AUR //"
      : linkMeta.banner;

  const clearancePips = Array.from({ length: 5 }, (_, idx) => {
    const on = idx < resMeta.clearanceBars;
    return `<span class="noc-id-pip${on ? " on" : ""}"></span>`;
  }).join("");

  const accessKeys = ["AUR", "MID", "UND", "ETH"];
  const accessBadges = accessKeys.map((k) => {
    let state = resMeta.accessMap[k] || "no";
    let mark = state === "ok" ? "✓" : state === "pass" ? "PASS" : "✕";
    if (k === "AUR" && data.linkStatus === "Modified") {
      state = isRestricted ? "restricted" : "no";
      mark = isRestricted ? "!" : "✕";
    }
    return `<span class="noc-id-zone-pill is-${state}">${k} ${mark}</span>`;
  }).join("");

  const portraitHtml = data.avatarUrl
    ? `<img class="noc-id-photo" src="${escapeHtml(data.avatarUrl)}" alt="Ảnh thẻ ${escapeHtml(data.name)}" />`
    : buildPortraitPlaceholderSvg();

  const overlayStamp = data.heat >= 4
    ? `<div class="noc-id-stamp is-high">FLAGGED · TRACKING</div>`
    : data.heat === 3
      ? `<div class="noc-id-stamp is-audit">UNDER AUDIT</div>`
      : isZeroZone && !isUnlinked
        ? `<div class="noc-id-stamp is-zero">DEAD ZONE · NO SYNC</div>`
        : "";

  const cardMarkup = `
    <div class="noc-id-card"
         role="button"
         tabindex="0"
         aria-label="Thẻ công dân kỹ thuật số của ${escapeHtml(data.name)}. Nhấn để lật xem mặt sau."
         data-link="${escapeHtml(data.linkStatus)}"
         data-zone="${escapeHtml(data.currentDistrict)}"
         data-heat-tier="${heatTier}"
         data-restricted="${isRestricted ? "true" : "false"}"
         style="--card-accent:${zoneMeta.accent}">

      <!-- MẶT TRƯỚC -->
      <div class="noc-id-face noc-id-front">
        <div class="noc-id-grid-bg" aria-hidden="true"></div>
        <div class="noc-id-border-fx" aria-hidden="true"></div>
        <div class="noc-id-scanline" aria-hidden="true"></div>
        <div class="noc-id-glare" aria-hidden="true"></div>

        <header class="noc-id-head">
          <div class="noc-id-org">
            ${buildNeuralIconSvg(isUnlinked)}
            <div>
              <div class="noc-id-org-title">NOCTURNE CIVIL REGISTRY</div>
              <div class="noc-id-org-sub">NSAT · EVE NET IDENTITY</div>
            </div>
          </div>
          <div class="noc-id-banner">${escapeHtml(displayBanner)}</div>
          <div class="noc-id-class">
            <span class="noc-id-lbl">CLASS</span>
            <strong>${escapeHtml(resMeta.idClass)}</strong>
          </div>
        </header>

        <div class="noc-id-body">
          <div class="noc-id-left">
            <div class="noc-id-portrait-frame">
              ${portraitHtml}
              <span class="noc-id-corner tl"></span>
              <span class="noc-id-corner tr"></span>
              <span class="noc-id-corner bl"></span>
              <span class="noc-id-corner br"></span>
            </div>
            <div class="noc-id-chip-row">
              ${buildChipSvg()}
              <div class="noc-id-exp">
                <span class="noc-id-lbl">EXP</span>
                <span>${escapeHtml(data.expires.slice(-4))}</span>
              </div>
            </div>
          </div>

          <div class="noc-id-right">
            <div class="noc-id-row noc-id-row-top">
              <div>
                <div class="noc-id-lbl">CITIZEN ID</div>
                <div class="noc-id-code">${escapeHtml(data.citizenId)}</div>
              </div>
              <div class="noc-id-clearance">
                <div class="noc-id-lbl">${escapeHtml(resMeta.clearanceLabel)}</div>
                <div class="noc-id-pips">${clearancePips}</div>
              </div>
            </div>

            <div class="noc-id-row noc-id-row-name">
              <div class="noc-id-name-wrap">
                <div class="noc-id-lbl">CITIZEN NAME</div>
                <div class="noc-id-name">${escapeHtml(data.name)}</div>
              </div>
              <div class="noc-id-bio">
                <div><span class="noc-id-lbl">SEX</span> <strong>${escapeHtml(data.genderCode)}</strong></div>
                <div><span class="noc-id-lbl">BORN</span> <span>${data.bornYear}</span></div>
              </div>
            </div>

            <div class="noc-id-row noc-id-row-grid">
              <div>
                <div class="noc-id-lbl">RESIDENCE</div>
                <div class="noc-id-val">${escapeHtml(resMeta.defaultResidence)}</div>
              </div>
              <div>
                <div class="noc-id-lbl">OCCUPATION</div>
                <div class="noc-id-val noc-id-ellipsis">${escapeHtml(data.occupation)}</div>
              </div>
            </div>

            <div class="noc-id-row noc-id-row-grid">
              <div>
                <div class="noc-id-lbl">LINK · ${escapeHtml(linkMeta.implantGen)}</div>
                <div class="noc-id-status-val" data-status="${escapeHtml(displayStatus)}">${escapeHtml(displayStatus)}</div>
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
            <span>${escapeHtml(data.locationId)} · ${escapeHtml(data.currentDistrict.toUpperCase())}</span>
          </div>
          ${buildBarcodeSvg(data.registryNo)}
          <div class="noc-id-auth">
            ${buildSignatureSvg(data.registryNo)}
            <span class="noc-id-lbl">NSAT / BDC</span>
          </div>
        </footer>

        ${overlayStamp}
      </div>

      <!-- MẶT SAU (MÃ HÓA) -->
      <div class="noc-id-face noc-id-back">
        <div class="noc-id-grid-bg" aria-hidden="true"></div>
        <div class="noc-id-border-fx" aria-hidden="true"></div>
        <div class="noc-id-glare" aria-hidden="true"></div>
        <div class="noc-id-watermark" aria-hidden="true">00:00:00</div>

        <header class="noc-id-head">
          <div class="noc-id-org">
            <div>
              <div class="noc-id-org-title">NSAT // ENCRYPTED LOG</div>
              <div class="noc-id-org-sub">${escapeHtml(data.registryNo)}</div>
            </div>
          </div>
          <div class="noc-id-class">
            <span class="noc-id-lbl">ISSUED</span>
            <span>${escapeHtml(data.issued)}</span>
          </div>
        </header>

        <div class="noc-id-back-body">
          <div class="noc-id-back-block">
            <div class="noc-id-lbl">UNRESOLVED LINK · ${escapeHtml(data.linkCategory.toUpperCase())}</div>
            <p class="noc-id-back-text">${escapeHtml(data.linkManifestation)}</p>
          </div>

          <div class="noc-id-back-stats">
            <div><span class="noc-id-lbl">NODE</span><strong>${escapeHtml(data.locationId)}</strong></div>
            <div><span class="noc-id-lbl">CREDITS</span><strong>${Number(data.credits).toLocaleString("en-US")} Cr</strong></div>
            <div><span class="noc-id-lbl">LOAD</span><strong>${escapeHtml(String(data.neuralLoad))}</strong></div>
            <div><span class="noc-id-lbl">SIGNAL</span><strong class="${data.heat >= 3 ? "is-hot" : ""}">${data.heat >= 4 ? "FLAGGED" : data.heat === 3 ? "AUDIT" : data.heat >= 1 ? "WARM" : "CLEAR"}</strong></div>
          </div>

          <div class="noc-id-back-grid">
            <div class="noc-id-back-block">
              <div class="noc-id-lbl">${escapeHtml(bioMark.label)}</div>
              <div class="noc-id-biomark-val is-${bioMark.state}">${escapeHtml(bioMark.text)}</div>
            </div>
            <div class="noc-id-back-block">
              <div class="noc-id-lbl">XƯNG HÔ ĐĂNG KÝ</div>
              <div class="noc-id-val">${escapeHtml(data.pronouns)}</div>
            </div>
          </div>
        </div>

        <footer class="noc-id-foot">
          <span class="noc-id-lbl">CHARTER 2118 · NOCTURNE</span>
          <span class="noc-id-lbl">↻ BẤM ĐỂ LẬT MẶT TRƯỚC</span>
        </footer>
      </div>
    </div>`;
  return compact
    ? `<div class="noc-id-scene noc-id-compact"><div class="noc-id-scale-wrap">${cardMarkup}</div></div>`
    : `<div class="noc-id-scene">${cardMarkup}</div>`;
}

function updateCompactCardScale(scene) {
  const wrap = scene.querySelector(".noc-id-scale-wrap");
  if (!wrap) return;
  const width = scene.clientWidth || 0;
  if (width < 40) return;
  const scale = Math.min(1, width / 460);
  wrap.style.transform = `scale(${scale.toFixed(4)})`;
}

export function attachCitizenIdInteractions(rootEl) {
  if (!rootEl) return;
  const reduceMotion = typeof window !== "undefined" &&
    window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  rootEl.querySelectorAll(".noc-id-scene.noc-id-compact").forEach((scene) => {
    updateCompactCardScale(scene);
    if (typeof requestAnimationFrame === "function") {
      requestAnimationFrame(() => updateCompactCardScale(scene));
    }
    if (typeof ResizeObserver === "function" && scene.dataset.scaleBound !== "true") {
      scene.dataset.scaleBound = "true";
      const ro = new ResizeObserver(() => updateCompactCardScale(scene));
      ro.observe(scene);
    }
  });

  rootEl.querySelectorAll(".noc-id-card").forEach((card) => {
    if (card.dataset.bound === "true") return;
    card.dataset.bound = "true";

    const toggleFlip = () => card.classList.toggle("is-flipped");

    card.addEventListener("click", (e) => {
      if (e.target.closest("button, input, a")) return;
      toggleFlip();
    });
    card.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        toggleFlip();
      }
    });

    if (reduceMotion) return;

    card.addEventListener("pointermove", (e) => {
      const rect = card.getBoundingClientRect();
      if (rect.width < 10 || rect.height < 10) return;
      const px = (e.clientX - rect.left) / rect.width;
      const py = (e.clientY - rect.top) / rect.height;
      const rx = (0.5 - py) * 11;
      const ry = (px - 0.5) * 14;
      card.style.setProperty("--rx", `${rx.toFixed(2)}deg`);
      card.style.setProperty("--ry", `${ry.toFixed(2)}deg`);
      card.style.setProperty("--gx", `${(px * 100).toFixed(1)}%`);
      card.style.setProperty("--gy", `${(py * 100).toFixed(1)}%`);
      card.classList.add("is-tilting");
    });

    card.addEventListener("pointerleave", () => {
      card.style.setProperty("--rx", "0deg");
      card.style.setProperty("--ry", "0deg");
      card.classList.remove("is-tilting");
    });
  });
}

export function compressAvatarFile(file) {
  return new Promise((resolve, reject) => {
    if (!file || !file.type.startsWith("image/")) {
      reject(new Error("Vui lòng chọn tệp hình ảnh hợp lệ (PNG, JPG, WebP)."));
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Không đọc được tệp ảnh."));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Không giải mã được hình ảnh."));
      img.onload = () => {
        const maxW = 260;
        const maxH = 340;
        const scale = Math.min(1, maxW / img.width, maxH / img.height);
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, w, h);
        let url = canvas.toDataURL("image/webp", 0.82);
        if (!url.startsWith("data:image/webp")) {
          url = canvas.toDataURL("image/jpeg", 0.82);
        }
        resolve(url);
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

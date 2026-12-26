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
  getAllSideGigs,
  getLocationLabel,
  loadActPack,
  parseAtlasLocations,
} from "./nocpack_loader.js";
import {
  CORE_CAST,
  UNRESOLVED_LINK_OPTIONS,
  applyLedgerDelta,
  autoCompressRollingSummary,
  buildAnonymizedDiagnostic,
  createNewSlot,
  deepClone,
  suggestActMode,
} from "./state_engine.js";
import { compileGmRequest } from "./compiler.js";
import { createDeltaStreamFilter, streamGemini } from "./transport.js";
import { compileAdvisorRequest } from "./advisor_panel.js";
import { DISTRICT_SHOWCASE } from "./welcome_hub.js";
import {
  DISTRICT_CARD_META,
  attachCitizenIdInteractions,
  buildCardDataFromLedger,
  compressAvatarFile,
  renderCitizenIdCardHtml,
} from "./citizen_id_card.js";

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
  activeHudTab: "5d",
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
  isStreaming: false,
  abortCtrl: null,
  advisorStreaming: false,
  globalAdvisorMessages: [],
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

function setDistrictTheme(district) {
  const target = district || "Midtown";
  document.body.dataset.district = target;
  const bg = $("#workspaceBgLayer");
  if (bg) {
    bg.style.backgroundImage = `url("${getDistrictImage(target)}")`;
  }
}

function showScreen(name) {
  appState.currentScreen = name;
  $$(".screen").forEach((s) => s.classList.remove("active"));
  const target = $(`#view-${name}`);
  if (target) target.classList.add("active");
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
      location_id: DISTRICT_CARD_META[s.currentDistrict]?.defaultResidence?.split(" · ")[0] || "MID-05",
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

function renderOnboardingIdPreview() {
  const mount = $("#obIdCardMount");
  if (!mount) return;
  const resDistrict = $("#obDistrict")?.value || "Midtown";
  const currentDistrict = appState.obSimDistrict === "home" ? resDistrict : appState.obSimDistrict;
  const linkStatus = $("#obLink")?.value || "Standard";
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
      unresolved_link: {
        category: appState.obLinkCategory || "System",
        manifestation: ($("#obManifest")?.value || "").trim() || "Đôi khi thiết bị cũ cạnh bạn khựng lại đúng mốc 00:00:00.",
      },
    },
    world_state: {
      district: currentDistrict,
      location_id: DISTRICT_CARD_META[currentDistrict]?.defaultResidence?.split(" · ")[0] || "MID-05",
      credits: resDistrict === "Aurelia" ? 2800 : resDistrict === "Underline" ? 550 : 1200,
      neural_load: linkStatus === "Unlinked" ? "N/A (Unlinked)" : 1,
    },
    investigation_state: {
      heat_levels: { ardent: appState.obSimHeat, bdc: appState.obSimHeat, underworld: 0, fco: 0 },
    },
  };
  const data = buildCardDataFromLedger(mockLedger, appState.obAvatarDataUrl);
  mount.innerHTML = renderCitizenIdCardHtml(data, { compact: false });
  attachCitizenIdInteractions(mount);
  $("#btnObAvatarClear")?.classList.toggle("hidden", !appState.obAvatarDataUrl);
  $("#obSimHeatVal").textContent = `${appState.obSimHeat}/5`;
}

function formatNarrativeHtml(text) {
  const lines = String(text || "").split(/\r?\n/);
  const html = [];
  for (const raw of lines) {
    const line = raw.trim();
    if (!line) continue;
    if (line.startsWith('"') || line.startsWith("“") || /^[^:]{2,32}:\s*["“]/.test(line)) {
      html.push(`<p class="dialogue-line">${escapeHtml(line)}</p>`);
    } else if (/^\*[^*]+\*$/.test(line)) {
      html.push(`<p class="action-line">${escapeHtml(line.slice(1, -1))}</p>`);
    } else {
      const formatted = escapeHtml(line).replace(/\*([^*]+)\*/g, '<em class="action-line">$1</em>');
      html.push(`<p>${formatted}</p>`);
    }
  }
  return html.join("");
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
  renderOnboardingIdPreview();
  showScreen("onboarding");
}

async function afterVaultUnlocked() {
  setDistrictTheme(vault.data.prefs?.lastDistrict || "Midtown");
  if (vault.data.prefs?.defaultModel) {
    $("#modelSelect").value = vault.data.prefs.defaultModel;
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
      toast("Đã mở khóa kho dữ liệu AES-GCM.", "ok");
    } else {
      const apiKey = $("#gateApiKey").value.trim();
      await vault.initNew(pin, apiKey);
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
      const maxHeat = Math.max(...Object.values(l.investigation_state?.heat_levels || { a: 0 }));
      return `
        <article class="glass-card corner-frame slot-card">
          <div class="row-gap" style="justify-content:space-between;">
            <span class="tag tag-accent">${escapeHtml(ws.act_mode)}</span>
            <span class="mono-dim">T${ws.week}·N${ws.day} · ${escapeHtml(ws.time_24h)}</span>
          </div>
          <h3>${escapeHtml(mc.name)}</h3>
          <div class="muted">${escapeHtml(mc.gender_identity)} · ${escapeHtml(mc.age)}t · ${escapeHtml(mc.neural_link_status)}</div>
          <div class="mono-dim">${escapeHtml(ws.district)} (${escapeHtml(ws.location_id)}) · ${ws.credits} Cr · Heat max: ${maxHeat}/5 · ${l.memory_layers.turn_count} lượt</div>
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
  slot.ledger.relationships_5d["NPC-CORE-ADRIAN-VOSS"].npc_hypothesis = "Người quen ghé tiệm băng đêm; không phát hiện mối nguy trực tiếp.";
  slot.ledger.relationships_5d["NPC-CORE-KAEL"].met_in_game = true;
  slot.ledger.relationships_5d["NPC-CORE-KAEL"].anchors = { T: 2.0, R: 2.0, EC: 2.5, BC: 1.5, UT: 2.0 };
  slot.ledger.relationships_5d["NPC-CORE-KAEL"].intimate_archive_unlocked = true;
  slot.ledger.relationships_5d["NPC-CORE-KAEL"].npc_hypothesis = "Bạn sửa mạch đáng tin tầng đáy — đang hiện mẫu mở khóa ảnh thân mật có làm mờ kín đáo.";
  slot.ledger.investigation_state.heat_levels = { ardent: 1, bdc: 2, underworld: 0, fco: 0 };
  slot.ledger.investigation_state.active_cases.push({
    case_id: "CASE-MID-01",
    title: "Đèn ngủ miễn phí khu Đông MID-06",
    status: "cross_checking",
    evidence_tags: ["Physical", "Medical"],
    summary: "Vài hộ dân khen ngủ ngon hơn sau khi nhận đèn thiện nguyện nhưng có triệu chứng quên chi tiết nhỏ.",
  });
  slot.messages.push(
    {
      id: "PREV-1",
      role: "model",
      text:
        "*Ánh đèn vàng hổ phách hắt lên những cuộn băng từ xếp gọn trong The Silent Reel & Print (MID-05). Ngoài khung kính, tàu Metro Link lướt ngang màn mưa xanh cô-ban.*\n\n" +
        '"Ngoài vịnh gió lạnh. Cậu cứ cầm ly trà này đi—tôi quen uống thứ này nguội rồi."\n\n' +
        "*Đây là phiên xem trước giao diện (không tốn API Key). Bạn có thể bấm mở cả 4 tab HUD bên trái (5D, Án, Map với bản đồ Atlas phóng to, MC) và nút OOC góc phải để kiểm tra bố cục.*",
      ledgerSnapshot: deepClone(slot.ledger),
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
    if (!vault.isUnlocked) {
      await vault.startEphemeral("");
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
   4. MC ONBOARDING STUDIO (3 BƯỚC)
   ========================================================================== */
function initOnboardingControls() {
  $("#obJobChips").innerHTML = JOB_SUGGESTIONS.map(
    (j) => `<button type="button" class="chip-btn" data-job="${escapeHtml(j)}">${escapeHtml(j)}</button>`,
  ).join("");
  $("#obJobChips").querySelectorAll("[data-job]").forEach((btn) => {
    btn.onclick = () => {
      $("#obOccupation").value = btn.dataset.job;
      renderOnboardingIdPreview();
    };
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
  $("#btnObNext").classList.toggle("hidden", step === 3);
  $("#btnObSubmit").classList.toggle("hidden", step !== 3);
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
  if (!Number.isFinite(age) || age < 18) {
    setOnboardingStep(1);
    toast("Độ tuổi nhân vật bắt buộc từ 18 trở lên.", "err");
    return;
  }

  const slot = createNewSlot({
    name,
    age,
    gender_identity: $("#obGender").value,
    gender_custom_label: $("#obCustomGender").value,
    social_presentation: $("#obPresentation").value,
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
  const mc = slot.ledger.mc_profile;
  slot.messages.push({
    id: `MSG-${Date.now()}`,
    role: "model",
    text:
      `*Ánh đèn đặc khu ${ws.district} phủ mờ lên khung cửa tối lúc ${ws.time_24h}. Hồ sơ công dân ${mc.name} (${mc.occupation}) vừa được đồng bộ vào nhịp vận hành 24/24 của Nocturne năm 2189.*\n\n` +
      `Tại ${ws.location_id}, không khí quanh bạn vẫn yên ả như bao buổi tối bình thường — nhưng tin đô thị vừa thoáng nhắc tới vài đợt mất ngủ kỳ lạ quanh thành phố, và biểu hiện nhỏ bạn tự ghi nhận ("${mc.unresolved_link.manifestation}") dường như vẫn âm ỉ ngay cạnh.\n\n` +
      `Bạn muốn bắt đầu buổi tối hôm nay bằng cách làm gì trước? *(Hãy nhập hành động hoặc lời nói ở khung bên dưới, hoặc bấm **OOC** nếu muốn nhờ Trợ lý Thế giới gợi ý hướng đi.)*`,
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
  appState.activeSlotId = slotId;
  const slot = getActiveSlot();
  if (!slot) return;
  const ws = slot.ledger.world_state;
  setDistrictTheme(ws.district);
  vault.data.prefs.lastDistrict = ws.district;
  try {
    await ensureActPack(ws.act_mode || "ACT_1");
  } catch (err) {
    toast(err.message, "err");
  }
  showScreen("play");
  renderTopBar();
  renderHud();
  renderChatLog();
  renderAdvisorLog();
  if (window.innerWidth <= 960) {
    $("#hudPanel").classList.add("closed");
  }
}

function renderTopBar() {
  const slot = getActiveSlot();
  if (!slot) return;
  const ws = slot.ledger.world_state;
  $("#hudDistrictLabel").textContent = ws.district.toUpperCase();
  $("#hudLocationId").textContent = ws.location_id;
  $("#hudClock").textContent = `T${ws.week}·N${ws.day} ${ws.time_24h}`;
  $("#hudCredits").textContent = `${ws.credits.toLocaleString("en-US")} Cr`;
  $("#hudLoad").textContent =
    ws.neural_load === "N/A (Unlinked)" ? "UNLINKED" : `Load: ${ws.neural_load}/5`;
  $("#hudAct").textContent = ws.act_mode;
  $("#worldTickerText").textContent = ws.world_ticker || "Nhịp đô thị vận hành bình thường.";
  setDistrictTheme(ws.district);
}

function renderHeatPips(level) {
  const n = Number(level) || 0;
  let out = '<span class="heat-pips">';
  for (let i = 1; i <= 5; i += 1) {
    const cls = i <= n ? (n >= 4 ? "heat-pip high" : "heat-pip on") : "heat-pip";
    out += `<span class="${cls}"></span>`;
  }
  out += `</span>`;
  return out;
}

function renderHud() {
  const slot = getActiveSlot();
  if (!slot) return;
  const l = slot.ledger;
  const wrap = $("#hudContent");

  $$(".hud-tab").forEach((t) => t.classList.toggle("active", t.dataset.tab === appState.activeHudTab));

  if (appState.activeHudTab === "5d") {
    wrap.innerHTML = CORE_CAST.map((c) => {
      const rel = l.relationships_5d[c.id];
      const d = rel.derived_5d;
      const a = rel.anchors;
      const imgs = CHAR_IMAGES[c.id];
      const unlocked04 = rel.intimate_archive_unlocked || a.EC >= 2.5;
      return `
        <div class="hud-box">
          <div class="hud-char-head">
            <img class="hud-char-avatar" src="${imgs.portrait}" alt="${escapeHtml(c.name)}" />
            <div style="min-width:0;flex:1;">
              <div class="row-gap" style="justify-content:space-between;">
                <strong style="color:${c.color}">${escapeHtml(c.name)}</strong>
                <span class="tag">${rel.met_in_game ? escapeHtml(rel.active_pronoun_pair) : "Chưa gặp"}</span>
              </div>
              <div class="mono-dim">${escapeHtml(c.axis)} · T:${a.T} R:${a.R} EC:${a.EC} BC:${a.BC} UT:${a.UT}</div>
              <div class="mono-dim">Pha: ${escapeHtml(rel.realization_shift_state)}</div>
            </div>
          </div>
          ${[
            ["Affection", d.affection],
            ["Trust", d.trust],
            ["Attachment", d.attachment],
            ["Desire", d.desire],
            ["Love Depth", d.love_depth],
          ]
            .map(
              ([lbl, val]) => `
              <div class="meter-row">
                <div class="meter-head"><span>${lbl}</span><span class="mono">${val}%</span></div>
                <div class="meter-bar"><div class="meter-fill" style="width:${val}%;background:${c.color}"></div></div>
              </div>`,
            )
            .join("")}
          <div class="muted" style="font-size:0.78rem">${escapeHtml(rel.npc_hypothesis)}</div>
          ${
            unlocked04
              ? `<button type="button" class="btn btn-ghost btn-sm" data-open-intimate="${c.id}">Ảnh thân mật (Đã mở EC≥2.5 · Làm mờ kín đáo)</button>`
              : `<div class="mono-dim">Ảnh hồ sơ mật 04 khóa tới EC ≥ 2.5</div>`
          }
        </div>`;
    }).join("");

    wrap.querySelectorAll("[data-open-intimate]").forEach((btn) => {
      btn.onclick = () => {
        const id = btn.dataset.openIntimate;
        const c = CORE_CAST.find((x) => x.id === id);
        openLightbox(CHAR_IMAGES[id].intimate, `${c?.name || ""} — Hồ sơ thân mật 04`, true);
      };
    });
    return;
  }

  if (appState.activeHudTab === "cases") {
    const inv = l.investigation_state || {
      heat_levels: { ardent: 0, bdc: 0, underworld: 0, fco: 0 },
      faction_standings: {},
      active_cases: [],
    };
    const heatNames = [
      ["ardent", "Ardent Corp"],
      ["bdc", "BDC"],
      ["underworld", "Thế giới ngầm"],
      ["fco", "FCO Đất liền"],
    ];
    const factionNames = [
      ["helios_kuroda", "Helios-Kuroda"],
      ["somnus_aegis", "Somnus / Aegis"],
      ["the_unsynced", "The Unsynced"],
      ["zero_clock", "Zero-Clock"],
      ["fco_audit", "FCO Kiểm toán"],
    ];
    wrap.innerHTML = `
      <div class="hud-box">
        <h4>Truy vết · Heat (0–5)</h4>
        ${heatNames
          .map(
            ([k, lbl]) => `
            <div class="row-gap" style="justify-content:space-between;font-size:0.82rem;">
              <span>${lbl}</span>
              <span class="row-gap" style="gap:0.4rem;">${renderHeatPips(inv.heat_levels[k])}<span class="mono">${inv.heat_levels[k]}/5</span></span>
            </div>`,
          )
          .join("")}
      </div>
      <div class="hud-box">
        <h4>Bảng vụ án (Case Board)</h4>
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
            : '<span class="muted">Chưa có vụ án mở.</span>'
        }
      </div>
      <div class="hud-box">
        <h4>Manh mối đã xác thực (${l.epistemic_ledger.verified_evidence.length})</h4>
        <ul class="list-tight">${l.epistemic_ledger.verified_evidence.map((e) => `<li>${escapeHtml(e)}</li>`).join("") || "<li>Chưa có bằng chứng xác thực.</li>"}</ul>
        <h4 style="margin-top:0.45rem;">Chưa kiểm chứng (${l.epistemic_ledger.unverified_clues.length})</h4>
        <ul class="list-tight">${l.epistemic_ledger.unverified_clues.map((e) => `<li>${escapeHtml(e)}</li>`).join("") || "<li>Không có.</li>"}</ul>
      </div>
      <div class="hud-box">
        <h4>Uy tín tổ chức (-5 → +5)</h4>
        ${factionNames
          .map(
            ([k, lbl]) => `
            <div class="row-gap" style="justify-content:space-between;font-size:0.8rem;">
              <span>${lbl}</span><span class="mono">${inv.faction_standings?.[k] ?? 0}</span>
            </div>`,
          )
          .join("")}
      </div>`;
    return;
  }

  if (appState.activeHudTab === "map") {
    const locs = parseAtlasLocations(appState.currentPack);
    const filtered =
      appState.mapDistrictFilter === "ALL"
        ? locs
        : locs.filter((x) => x.district === appState.mapDistrictFilter);
    const gigs = getAllSideGigs(appState.currentPack).filter(
      (g) => appState.mapDistrictFilter === "ALL" || g.district === appState.mapDistrictFilter,
    );

    wrap.innerHTML = `
      <div class="hud-box">
        <h4>Bản đồ Nocturne Hidden Atlas 2189</h4>
        <img id="hudAtlasThumb" class="hud-map-thumb" src="./assets/images/maps/nocturne_atlas_map.webp" alt="Nocturne Hidden Atlas" />
        <div class="mono-dim">Bấm vào bản đồ để phóng to toàn màn hình.</div>
      </div>
      <div class="hud-box">
        <h4>Lọc đặc khu (${locs.length} điểm Atlas)</h4>
        <select id="mapFilterSelect">
          <option value="ALL">Tất cả đặc khu</option>
          <option value="Aurelia">Aurelia</option>
          <option value="Midtown">Midtown</option>
          <option value="Underline">Underline</option>
          <option value="Zero District">Zero District</option>
          <option value="The Ether">The Ether</option>
        </select>
        <div class="mono-dim">Hiện tại: ${escapeHtml(getLocationLabel(appState.currentPack, l.world_state.location_id))}</div>
      </div>
      <div class="hud-box">
        <h4>Di chuyển nhanh</h4>
        ${filtered
          .slice(0, 14)
          .map(
            (loc) => `
            <div style="border-top:1px solid var(--border);padding-top:0.4rem;">
              <div class="row-gap" style="justify-content:space-between;">
                <strong style="font-size:0.8rem">${escapeHtml(loc.id)} · ${escapeHtml(loc.name)}</strong>
                <button type="button" class="chip-btn" data-travel-loc="${escapeHtml(loc.id)}" data-travel-name="${escapeHtml(loc.name)}">Đi</button>
              </div>
              <div class="muted" style="font-size:0.75rem">${escapeHtml(loc.role_hours)}</div>
            </div>`,
          )
          .join("")}
      </div>
      <div class="hud-box">
        <h4>Việc ủy thác (Side-Gigs)</h4>
        ${gigs
          .slice(0, 8)
          .map(
            (g) => `
            <div style="border-top:1px solid var(--border);padding-top:0.4rem;">
              <strong style="font-size:0.8rem">${escapeHtml(g.id)} · ${escapeHtml(g.title)}</strong>
              <div class="muted" style="font-size:0.75rem">${escapeHtml(g.objective).slice(0, 110)}...</div>
            </div>`,
          )
          .join("")}
      </div>`;

    $("#hudAtlasThumb").onclick = () =>
      openLightbox(
        "./assets/images/maps/nocturne_atlas_map.webp",
        "Nocturne Hidden Atlas 2189 — Toàn cảnh quần đảo 5 đặc khu",
        false,
      );
    const sel = $("#mapFilterSelect");
    sel.value = appState.mapDistrictFilter;
    sel.onchange = () => {
      appState.mapDistrictFilter = sel.value;
      renderHud();
    };
    wrap.querySelectorAll("[data-travel-loc]").forEach((btn) => {
      btn.onclick = () => {
        $("#chatInput").value = `*Mình di chuyển tới ${btn.dataset.travelName} (${btn.dataset.travelLoc}).*`;
        $("#chatInput").focus();
        if (window.innerWidth <= 960) $("#hudPanel").classList.add("closed");
      };
    });
    return;
  }

  const mc = l.mc_profile;
  const mcCardData = buildCardDataFromLedger(l, slot.mcAvatar || null);
  wrap.innerHTML = `
    <div id="hudMcIdMount">${renderCitizenIdCardHtml(mcCardData, { compact: true })}</div>
    <div class="row-gap" style="margin-top:-0.25rem;">
      <button type="button" id="btnHudZoomId" class="btn btn-secondary btn-sm flex-1">Phóng to thẻ ID</button>
      <button type="button" id="btnHudChangeAvatar" class="btn btn-ghost btn-sm flex-1">Đổi ảnh thẻ</button>
      <input id="hudMcAvatarInput" type="file" accept="image/*" class="hidden" />
    </div>
    <div class="hud-box">
      <h4>Hồ sơ công dân (identity_lock)</h4>
      <div><strong>${escapeHtml(mc.name)}</strong> · ${mc.age}t</div>
      <div class="mono-dim">${escapeHtml(mc.gender_identity)} · Xưng hô: ${escapeHtml(mc.pronouns_public)} · Gu: ${escapeHtml(mc.pronouns_intimate_pref)}</div>
      <div class="muted" style="font-size:0.8rem">${escapeHtml(mc.occupation)}</div>
      <div class="mono-dim">Link: ${escapeHtml(mc.neural_link_status)} · Module: ${escapeHtml(mc.unresolved_link.category)}</div>
    </div>
    <div class="hud-box">
      <h4>Vật phẩm &amp; Dư chấn cánh bướm</h4>
      <ul class="list-tight">${l.world_state.inventory.map((i) => `<li>${escapeHtml(i)}</li>`).join("")}</ul>
      <h4 style="margin-top:0.4rem;">Butterfly Ripples</h4>
      <ul class="list-tight">${l.world_state.butterfly_ripples.map((b) => `<li>${escapeHtml(b)}</li>`).join("") || "<li>Chưa có biến lệch lớn.</li>"}</ul>
    </div>
    <div class="hud-box">
      <h4>Khe mở rộng (Sẵn sàng cho v1.1+)</h4>
      <div class="row-gap" style="justify-content:space-between;font-size:0.82rem;">
        <span>${mc.neural_link_status === "Unlinked" ? "Pocket Terminal (Analog)" : "Comm-Link cá nhân"}</span>
        <span class="tag">Sắp mở</span>
      </div>
      <div class="row-gap" style="justify-content:space-between;font-size:0.82rem;">
        <span>Nhật ký tình yêu</span>
        <span class="tag">Sắp mở</span>
      </div>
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
}

function renderChatLog() {
  const slot = getActiveSlot();
  if (!slot) return;
  const log = $("#chatLog");
  log.innerHTML = slot.messages
    .map((m, idx) => {
      const isUser = m.role === "user";
      const label = isUser ? escapeHtml(slot.ledger.mc_profile.name) : "NOCTURNE GM";
      const warn = m.parseWarning ? `<div class="msg-warning">⚠ ${escapeHtml(m.parseWarning)}</div>` : "";
      const actions = [];
      if (isUser) {
        actions.push(`<button type="button" class="chip-btn" data-edit-msg="${idx}">✎ Sửa &amp; chạy lại</button>`);
        actions.push(`<button type="button" class="chip-btn" data-rewind-msg="${idx}">⏪ Quay lui về trước lượt này</button>`);
      } else if (idx > 0 && idx === slot.messages.length - 1) {
        actions.push(`<button type="button" class="chip-btn" data-reroll-last="true">↻ Tạo lại (Reroll)</button>`);
      }
      return `
        <article class="msg ${isUser ? "msg-user" : "msg-model"}" data-msg-idx="${idx}">
          <div class="msg-meta"><span>${label}</span><span>#${idx + 1}</span></div>
          <div class="msg-body">${formatNarrativeHtml(m.text)}</div>
          ${warn}
          ${actions.length ? `<div class="msg-actions">${actions.join("")}</div>` : ""}
        </article>`;
    })
    .join("");

  log.querySelectorAll("[data-edit-msg]").forEach((btn) => {
    btn.onclick = () => handleEditAndReplay(Number(btn.dataset.editMsg));
  });
  log.querySelectorAll("[data-rewind-msg]").forEach((btn) => {
    btn.onclick = () => handleRewind(Number(btn.dataset.rewindMsg));
  });
  const rerollBtn = log.querySelector("[data-reroll-last]");
  if (rerollBtn) rerollBtn.onclick = handleRerollLast;

  log.scrollTop = log.scrollHeight;
}

async function sendNarrativeTurn(userText, options = {}) {
  const slot = getActiveSlot();
  if (!slot || appState.isStreaming) return;
  const trimmed = String(userText || "").trim();
  if (!trimmed) return;

  if (!vault.data.apiKey) {
    toast("Bạn chưa nhập Gemini API Key (BYOK). Mở nút ⚙ Cài đặt để thêm khóa cá nhân trước khi trò chuyện.", "err");
    $("#settingsModal").classList.remove("hidden");
    return;
  }

  const model = $("#modelSelect").value || vault.data.prefs.defaultModel || "gemini-2.5-flash";
  const snapshotBefore = deepClone(slot.ledger);

  if (!options.skipPushUser) {
    slot.messages.push({
      id: `USR-${Date.now()}`,
      role: "user",
      text: trimmed,
      ledgerSnapshot: snapshotBefore,
    });
  }

  const aiMsg = {
    id: `GM-${Date.now()}`,
    role: "model",
    text: "",
    ledgerSnapshot: snapshotBefore,
    parseWarning: null,
  };
  slot.messages.push(aiMsg);
  renderChatLog();

  const lastBodyEl = $("#chatLog").querySelector(".msg:last-child .msg-body");
  const filter = createDeltaStreamFilter();
  appState.isStreaming = true;
  appState.abortCtrl = new AbortController();
  $("#btnSend").classList.add("hidden");
  $("#btnStopStream").classList.remove("hidden");
  $("#activeModelStatus").textContent = `Đang viết (${model})...`;

  try {
    const pack = await ensureActPack(slot.ledger.world_state.act_mode || "ACT_1");
    const contextSlot = { ...slot, messages: slot.messages.slice(0, -2) };
    const requestBody = compileGmRequest(pack, contextSlot, trimmed, options);
    let visibleSoFar = "";

    await streamGemini({
      apiKey: vault.data.apiKey,
      model,
      requestBody,
      signal: appState.abortCtrl.signal,
      onChunk: (chunk) => {
        const clean = filter.push(chunk);
        if (clean) {
          visibleSoFar += clean;
          aiMsg.text = visibleSoFar;
          if (lastBodyEl) lastBodyEl.innerHTML = formatNarrativeHtml(visibleSoFar);
          $("#chatLog").scrollTop = $("#chatLog").scrollHeight;
        }
      },
    });

    const fin = filter.finalize();
    aiMsg.text = fin.prose || visibleSoFar;
    aiMsg.parseWarning = fin.parseWarning;

    const updatedLedger = applyLedgerDelta(snapshotBefore, fin.delta);
    slot.ledger = updatedLedger;
    aiMsg.ledgerSnapshot = deepClone(updatedLedger);
    autoCompressRollingSummary(slot);

    const suggestedAct = suggestActMode(updatedLedger);
    if (suggestedAct !== updatedLedger.world_state.act_mode && !slot.actUpgradePrompted) {
      slot.actUpgradePrompted = true;
      slot.ledger.world_state.act_mode = suggestedAct;
      await ensureActPack(suggestedAct);
      toast(`Câu chuyện đã mở khóa gói ${suggestedAct}!`, "ok");
    }
    await vault.persist();
  } catch (err) {
    if (err.name === "AbortError") {
      aiMsg.text = aiMsg.text || "*[Đã dừng phản hồi]*";
      aiMsg.parseWarning = "Lượt bị dừng giữa chừng — trạng thái giữ nguyên trước lượt này.";
    } else {
      slot.messages.pop();
      if (!options.skipPushUser) slot.messages.pop();
      if (!$("#chatInput").value.trim()) $("#chatInput").value = trimmed;
      toast(err.message, "err");
      if (err.code === "SAFETY_BLOCK") {
        if (confirm(`${err.message}\n\nThử gửi lại với văn phong ẩn dụ điện ảnh tiết chế?`)) {
          appState.isStreaming = false;
          $("#btnSend").classList.remove("hidden");
          $("#btnStopStream").classList.add("hidden");
          $("#activeModelStatus").textContent = "";
          return sendNarrativeTurn(trimmed, { softenTone: true });
        }
      }
    }
  } finally {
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
  const lastGm = slot.messages[slot.messages.length - 1];
  const lastUser = slot.messages[slot.messages.length - 2];
  if (lastGm.role !== "model" || lastUser.role !== "user") return;
  slot.ledger = deepClone(lastUser.ledgerSnapshot || slot.ledger);
  slot.messages.pop();
  await vault.persist();
  await sendNarrativeTurn(lastUser.text, { skipPushUser: true });
}

async function handleRewind(msgIdx) {
  const slot = getActiveSlot();
  if (!slot || appState.isStreaming) return;
  const target = slot.messages[msgIdx];
  if (!target) return;
  if (!confirm(`Quay lui về trước lượt #${msgIdx + 1}? Toàn bộ Credits, 5D, Heat và hội thoại từ đó trở đi sẽ hoàn tác sạch.`)) return;
  if (target.ledgerSnapshot) slot.ledger = deepClone(target.ledgerSnapshot);
  slot.messages = slot.messages.slice(0, msgIdx);
  await vault.persist();
  renderTopBar();
  renderHud();
  renderChatLog();
  toast("Đã quay lui trạng thái về đúng checkpoint.", "ok");
}

async function handleEditAndReplay(msgIdx) {
  const slot = getActiveSlot();
  if (!slot || appState.isStreaming) return;
  const target = slot.messages[msgIdx];
  if (!target) return;
  const edited = target.text;
  if (target.ledgerSnapshot) slot.ledger = deepClone(target.ledgerSnapshot);
  slot.messages = slot.messages.slice(0, msgIdx);
  $("#chatInput").value = edited;
  $("#chatInput").focus();
  await vault.persist();
  renderTopBar();
  renderHud();
  renderChatLog();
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

function renderAdvisorLog() {
  const log = $("#advisorLog");
  const list = getAdvisorMessages();
  if (!list.length) {
    log.innerHTML = `<div class="adv-msg">Xin chào! Mình là <strong>Trợ lý Thế giới OOC</strong> (khóa sạch spoiler Hồi II–III). Bạn có thể hỏi về 5 đặc khu, luật Neural Link, gợi ý tạo MC hoặc kiểm tra độ khả thi của bất kỳ ý tưởng nào.</div>`;
    return;
  }
  log.innerHTML = list
    .map((m) => `<div class="adv-msg ${m.role === "user" ? "user" : ""}">${escapeHtml(m.text)}</div>`)
    .join("");
  log.scrollTop = log.scrollHeight;
}

async function sendAdvisorQuestion(question) {
  const q = String(question || "").trim();
  if (!q || appState.advisorStreaming) return;
  if (!vault.data.apiKey) {
    toast("Thêm Gemini API Key trong Cài đặt để trò chuyện với Trợ lý Thế giới OOC.", "err");
    $("#settingsModal").classList.remove("hidden");
    return;
  }
  const list = getAdvisorMessages();
  const prevHistory = list.slice();
  list.push({ role: "user", text: q });
  const reply = { role: "model", text: "..." };
  list.push(reply);
  renderAdvisorLog();

  appState.advisorStreaming = true;
  try {
    const act1 = await ensureActPack("ACT_1");
    const slot = getActiveSlot();
    const requestBody = compileAdvisorRequest(act1, slot ? slot.ledger : null, prevHistory, q);
    let acc = "";
    await streamGemini({
      apiKey: vault.data.apiKey,
      model: "gemini-2.5-flash",
      requestBody,
      temperature: 0.65,
      maxOutputTokens: 1200,
      onChunk: (chunk) => {
        acc += chunk;
        reply.text = acc;
        renderAdvisorLog();
      },
    });
    if (!acc) reply.text = "Mình chưa nhận được phản hồi — thử hỏi lại ngắn gọn hơn nhé.";
    await vault.persist();
  } catch (err) {
    reply.text = `Lỗi: ${err.message}`;
  } finally {
    appState.advisorStreaming = false;
    renderAdvisorLog();
  }
}

function openAdvisorOverlay() {
  const panel = $("#advisorPanel");
  if (appState.currentScreen !== "play") {
    document.body.appendChild(panel);
    panel.style.position = "fixed";
    panel.style.top = "0";
    panel.style.bottom = "0";
    panel.style.right = "0";
    panel.style.zIndex = "70";
  } else {
    const body = $(".workspace-body");
    if (panel.parentElement !== body) {
      body.appendChild(panel);
      panel.style = "";
    }
  }
  panel.classList.remove("closed");
  renderAdvisorLog();
}

function wireEvents() {
  $("#gateForm").addEventListener("submit", handleGateSubmit);
  $("#btnEphemeral").onclick = async () => {
    const key = $("#gateApiKey").value.trim();
    vault.startEphemeral(key);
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
  $("#btnSlotsWelcome").onclick = openWorldGuide;
  $("#btnSlotsDemo").onclick = createQuickPreviewSlot;
  $("#btnSlotsNew").onclick = openNewOnboarding;
  $("#btnSlotsImport").onclick = () => $("#slotsImportFile").click();
  $("#slotsImportFile").onchange = (e) => {
    handleImportFile(e.target.files?.[0], false);
    e.target.value = "";
  };
  $("#btnSlotsSettings").onclick = openSettingsModal;

  // Onboarding
  $("#btnObCancel").onclick = () => {
    renderSlotList();
    showScreen("slots");
  };
  $("#btnObOoc").onclick = openAdvisorOverlay;
  $("#btnObPrev").onclick = () => setOnboardingStep(Math.max(1, appState.obStep - 1));
  $("#btnObNext").onclick = () => {
    if (appState.obStep === 1 && !$("#obName").value.trim()) {
      toast("Hãy nhập tên công dân trước khi qua bước tiếp theo.", "err");
      return;
    }
    setOnboardingStep(Math.min(3, appState.obStep + 1));
  };
  $("#obForm").addEventListener("submit", handleOnboardingSubmit);

  // Workspace
  $("#btnToggleHud").onclick = () => $("#hudPanel").classList.toggle("closed");
  $("#btnToggleAdvisor").onclick = () => {
    if ($("#advisorPanel").classList.contains("closed")) openAdvisorOverlay();
    else $("#advisorPanel").classList.add("closed");
  };
  $("#btnCloseAdvisor").onclick = () => $("#advisorPanel").classList.add("closed");
  $("#btnPlaySlots").onclick = () => {
    $("#advisorPanel").classList.add("closed");
    renderSlotList();
    showScreen("slots");
  };
  $("#btnPlaySettings").onclick = openSettingsModal;

  $$(".hud-tab").forEach((tab) => {
    tab.onclick = () => {
      appState.activeHudTab = tab.dataset.tab;
      renderHud();
    };
  });

  // Composer
  $$("[data-insert]").forEach((btn) => {
    btn.onclick = () => {
      const inp = $("#chatInput");
      inp.value = `${inp.value}${inp.value ? " " : ""}${btn.dataset.insert}`;
      inp.focus();
    };
  });
  $("#chatInput").addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      $("#chatForm").requestSubmit();
    }
  });
  $("#chatForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const txt = $("#chatInput").value;
    $("#chatInput").value = "";
    sendNarrativeTurn(txt);
  });
  $("#btnStopStream").onclick = () => {
    if (appState.abortCtrl) appState.abortCtrl.abort();
  };
  $("#modelSelect").onchange = async () => {
    vault.data.prefs.defaultModel = $("#modelSelect").value;
    await vault.persist();
  };

  // Advisor
  $$("[data-ooc]").forEach((btn) => {
    btn.onclick = () => sendAdvisorQuestion(btn.dataset.ooc);
  });
  $("#advisorForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const inp = $("#advisorInput");
    const q = inp.value;
    inp.value = "";
    sendAdvisorQuestion(q);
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
      closeIdCardModal();
    }
  });

  // Settings
  $("#btnCloseSettings").onclick = () => $("#settingsModal").classList.add("hidden");
  $("#settingsModal").querySelector("[data-close-modal]").onclick = () =>
    $("#settingsModal").classList.add("hidden");
  $("#btnSaveSettings").onclick = async () => {
    vault.data.apiKey = $("#cfgApiKey").value.trim();
    vault.data.prefs.defaultModel = $("#cfgDefaultModel").value;
    $("#modelSelect").value = vault.data.prefs.defaultModel;
    await vault.persist();
    $("#settingsModal").classList.add("hidden");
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
  $("#btnLockVault").onclick = () => {
    $("#settingsModal").classList.add("hidden");
    $("#advisorPanel").classList.add("closed");
    vault.lock();
    appState.activeSlotId = null;
    initGate();
    showScreen("gate");
    toast("Đã khóa kho dữ liệu khỏi RAM.", "info");
  };
}

function openSettingsModal() {
  $("#cfgApiKey").value = vault.data.apiKey || "";
  $("#cfgDefaultModel").value = vault.data.prefs.defaultModel || "gemini-2.5-flash";
  $("#settingsModal").classList.remove("hidden");
}

// Boot
initOnboardingControls();
wireEvents();
initGate();

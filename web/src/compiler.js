/**
 * NOCTURNE (2189) — Progressive Context Compiler (Option A · Client-Side)
 * - Chỉ nạp đúng địa điểm, hook liên quan & lớp mô-đun 01..04 của 1-2 nhân vật đang ở trong cảnh.
 * - Ghép Bộ nhớ 3 lớp: Pinned State Ledger + Rolling Summary + 10 lượt hội thoại gần nhất.
 * - Lọc sạch 100% đại từ qua pronoun_gender_engine.js trước khi gọi Gemini API.
 */

import { applyPronouns, buildIdentityLockBlock } from "./pronoun_gender_engine.js";

function getDistrictPackHints(packPayload, district, locationId, activeSideGigs) {
  const hookList = packPayload?.hooks_index?.hooks || [];
  const activeHooks = hookList.filter((h) => {
    const matchLoc =
      h.entity_id === locationId ||
      h.origin_location_id === locationId ||
      h.destination_location_id === locationId;
    const matchGig = Array.isArray(activeSideGigs) && activeSideGigs.includes(h.entity_id);
    return matchLoc || matchGig;
  });

  const districtBlocks = [];
  for (const p of packPayload?.world_packs || []) {
    const subs = (p.sub_locations || []).filter((s) => s.district === district || s.id === locationId);
    const gigs = (p.side_gigs || []).filter(
      (g) => g.origin_location_id === locationId || (activeSideGigs || []).includes(g.id),
    );
    if (subs.length || gigs.length) {
      districtBlocks.push({
        pack_id: p.pack_id,
        sub_locations: subs.map((s) => ({ id: s.id, name: s.name, atmosphere: s.atmosphere, key_features: s.key_features })),
        side_gigs: gigs.map((g) => ({ id: g.id, title: g.title, objective: g.objective, rewards: g.rewards })),
      });
    }
  }

  return {
    activeHooks: activeHooks.map((h) => ({
      entity_id: h.entity_id,
      trigger_rule: h.trigger_rule,
      payload: h.private_hook_payload,
    })),
    districtBlocks,
  };
}

function sliceCastModules(packPayload, ledger, activeIds) {
  const castModules = packPayload?.cast_modules || {};
  const actMode = ledger?.world_state?.act_mode || "ACT_1";
  const sections = [];

  for (const npcId of activeIds) {
    const mods = castModules[npcId];
    if (!mods) continue;
    const rel = ledger?.relationships_5d?.[npcId] || { anchors: { T: 0, R: 0, EC: 0, BC: 0, UT: 0 }, intimate_stage: 1 };
    const { T, EC, UT } = rel.anchors;
    const parts = [`## NHÂN VẬT ĐANG CÓ MẶT: ${npcId}`];
    if (mods.core_daily) parts.push(`### [01_core_daily]\n${mods.core_daily}`);
    if (mods.past_formative && T >= 2.0) parts.push(`### [02_past_formative]\n${mods.past_formative}`);
    if (mods.psychology_arcs && (actMode !== "ACT_1" || EC >= 2.5 || UT >= 3.0)) {
      parts.push(`### [03_psychology_arcs]\n${mods.psychology_arcs}`);
    }
    if (mods.intimate_paradox && (EC >= 2.5 || rel.intimate_stage >= 3 || rel.intimate_archive_unlocked)) {
      parts.push(`### [04_intimate_paradox]\n${mods.intimate_paradox}`);
    }
    const rawBlock = parts.join("\n\n");
    sections.push(applyPronouns(rawBlock, ledger.mc_profile, rel, EC >= 2.5));
  }

  // Nếu chưa có nhân vật nào khóa trong cảnh, nạp tóm tắt ngắn cả 5 người để GM tự nhiên cho gặp 1 người phù hợp nếu bối cảnh khớp
  if (!sections.length) {
    sections.push(
      "## DÀN NHÂN VẬT NÒNG CỐT (CHƯA KHÓA TRONG CẢNH)\n" +
        "Mặc định ưu tiên Slice-of-Life với cư dân nền đa văn hóa hoặc 10 NPC nòng cốt; chỉ đưa tối đa 1 nam chính vào cảnh khi đúng địa bàn/bối cảnh tự nhiên.",
    );
  }
  return sections.join("\n\n---\n\n");
}

export function compileGmRequest(packPayload, slot, userMessage, options = {}) {
  const ledger = slot.ledger;
  const ws = ledger.world_state;
  const activeIds = (ws.active_characters_in_scene || []).slice(0, 2);
  const mcProfile = ledger.mc_profile;

  const identityLock = buildIdentityLockBlock(mcProfile, ledger.relationships_5d, activeIds);
  const gmPrompt = packPayload?.prompts?.gm_master_runtime || "";
  const rulesText = Object.entries(packPayload?.rules || {})
    .map(([k, v]) => `### [RULE: ${k}]\n${v}`)
    .join("\n\n");

  const worldContext = [
    packPayload?.distilled_world?.["00_World_Politics_Tech_Core"] || "",
    packPayload?.distilled_world?.["01_Factions_SubProjects_&_Threats"] || "",
    packPayload?.distilled_world?.["00_World_Clock_&_Side_NPCs"] || "",
  ]
    .filter(Boolean)
    .join("\n\n---\n\n");

  const castSlice = sliceCastModules(packPayload, ledger, activeIds);
  const { activeHooks, districtBlocks } = getDistrictPackHints(
    packPayload,
    ws.district,
    ws.location_id,
    ws.active_side_gigs,
  );

  const coreInfluential = (packPayload?.side_npcs?.core_influential_npcs || [])
    .filter((n) => n.district === ws.district)
    .map((n) => `- ${n.name} (${n.cultural_origin}, ${n.anchor_location_id}): ${n.role} — ${n.surface_persona}`);

  const ledgerSnapshot = {
    act_mode: ws.act_mode,
    week: ws.week,
    day: ws.day,
    time_24h: ws.time_24h,
    district: ws.district,
    location_id: ws.location_id,
    credits: ws.credits,
    neural_load: ws.neural_load,
    daily_life_focus: ws.daily_life_focus,
    world_ticker: ws.world_ticker,
    inventory: ws.inventory,
    butterfly_ripples: ws.butterfly_ripples,
    epistemic_ledger: ledger.epistemic_ledger,
    investigation_state: ledger.investigation_state,
    relationships_5d: ledger.relationships_5d,
  };

  const rolling = ledger.memory_layers?.rolling_summary || [];
  const safetyHint = options.softenTone
    ? "\n\n### GHI CHÚ VĂN PHONG LƯỢT NÀY\nHãy thể hiện bằng ngôn từ ẩn dụ điện ảnh tinh tế, giữ trọn sức căng tâm lý và cảm xúc nhưng tiết chế mô tả bạo lực/thể xác trực diện."
    : "";

  const systemText = applyPronouns(
    [
      gmPrompt,
      identityLock,
      rulesText,
      `### BỐI CẢNH ĐẶC KHU HIỆN TẠI (${ws.district} / ${ws.location_id})\n${JSON.stringify(districtBlocks, null, 0)}`,
      activeHooks.length
        ? `### ACTIVE HIDDEN HOOKS (CHỈ MỞ KHI HÀNH ĐỘNG MC KHỚP TRIGGER_RULE)\n${JSON.stringify(activeHooks, null, 0)}`
        : "",
      coreInfluential.length ? `### NPC NÒNG CỐT TRONG ĐẶC KHU HIỆN TẠI\n${coreInfluential.join("\n")}` : "",
      castSlice,
      `### THẾ GIỚI & TỔ CHỨC (${ws.act_mode})\n${worldContext}`,
      rolling.length ? `### TÓM TẮT CUỘN (ROLLING SUMMARY)\n${rolling.map((r) => `- ${r}`).join("\n")}` : "",
      `### STATE_LEDGER HIỆN TẠI\n${JSON.stringify(ledgerSnapshot)}`,
      safetyHint,
    ]
      .filter(Boolean)
      .join("\n\n---\n\n"),
    mcProfile,
  );

  const recentMsgs = (slot.messages || []).slice(-10);
  const contents = [];
  for (const m of recentMsgs) {
    if (!m?.text) continue;
    contents.push({
      role: m.role === "user" ? "user" : "model",
      parts: [{ text: m.text }],
    });
  }
  contents.push({
    role: "user",
    parts: [{ text: userMessage }],
  });

  return {
    systemInstruction: { parts: [{ text: systemText }] },
    contents,
  };
}

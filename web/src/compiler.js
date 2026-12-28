/**
 * NOCTURNE (2189) — Progressive Context Compiler (Option A · Client-Side)
 * - Chỉ nạp đúng địa điểm, hook liên quan & lớp mô-đun 01..04 của 1-2 nhân vật đang ở trong cảnh.
 * - Ghép Bộ nhớ 3 lớp: Pinned State Ledger + Rolling Summary + 10 lượt hội thoại gần nhất.
 * - Lọc sạch 100% đại từ qua pronoun_gender_engine.js trước khi gọi Gemini API.
 */

import { applyPronouns, buildIdentityLockBlock } from "./pronoun_gender_engine.js";
import { ensureWeatherState, getGameCalendar, getWeatherDisplay } from "./state_engine.js";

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
    .join("\n\n---\n\n")
    .replace(/\n{3,}/g, "\n\n");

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

  const wsClone = ensureWeatherState({
    ...ws,
    weather: ws.weather ? { ...ws.weather } : undefined,
    weather_forecast: ws.weather_forecast ? { ...ws.weather_forecast } : undefined,
  });
  const cal = getGameCalendar(wsClone, 0);
  const wx = getWeatherDisplay(wsClone.district, wsClone);

  const ledgerSnapshot = {
    act_mode: ws.act_mode,
    week: ws.week,
    day: ws.day,
    calendar_date: `${cal.weekdayFull}, ${cal.dateStr} (${cal.seasonLabel})`,
    time_24h: ws.time_24h,
    district: ws.district,
    location_id: ws.location_id,
    weather_today: wx.isVirtual ? wx.label : `${wx.mode} (${wx.label})`,
    weather_tomorrow: wx.isVirtual ? wx.forecastLabel : `${wx.forecastMode} (${wx.forecastLabel})`,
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

  function compactLedgerSnapshot(val) {
    if (val === null || val === undefined || val === "") return undefined;
    if (Array.isArray(val)) {
      const cleaned = val
        .map((item) => compactLedgerSnapshot(item))
        .filter((item) => item !== undefined);
      return cleaned.length ? cleaned : undefined;
    }
    if (typeof val === "object") {
      const entries = Object.entries(val);
      if (entries.length && entries.every(([, v]) => v === 0)) {
        return undefined;
      }
      const out = {};
      for (const [k, v] of entries) {
        const cleaned = compactLedgerSnapshot(v);
        if (cleaned !== undefined) {
          out[k] = cleaned;
        }
      }
      return Object.keys(out).length ? out : undefined;
    }
    return val;
  }

  const compactLedger = compactLedgerSnapshot(ledgerSnapshot) || {};
  const ml = ledger.memory_layers || {};
  const rolling = Array.isArray(ml.rolling_summary) ? ml.rolling_summary : [];
  const episodic = Array.isArray(ml.episodic_summaries) ? ml.episodic_summaries : [];
  const pinnedNotes = Array.isArray(ml.pinned_notes) ? ml.pinned_notes : [];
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
      pinnedNotes.length ? `### KÝ ỨC GHIM BẮT BUỘC NHỚ\n${pinnedNotes.map((r) => `- ${r}`).join("\n")}` : "",
      episodic.length ? `### TÓM TẮT CỐT TRUYỆN ĐÃ QUA\n${episodic.map((r) => `- ${r}`).join("\n")}` : "",
      rolling.length ? `### TÓM TẮT CUỘN (ROLLING SUMMARY)\n${rolling.map((r) => `- ${r}`).join("\n")}` : "",
      "### CHỈ DẪN VIẾT npc_hypothesis (CHO JSON DELTA)\nTrong `relationship_patches`, luôn viết `npc_hypothesis` theo mẫu `\"Nhãn gọi ngắn | 1 câu nhận xét trực tiếp của nhân vật về MC\"` (VD: `\"Đồ phiền phức đáng để tâm | Trẻ con hết sức, vậy mà bảo đuổi đi lại chẳng đành.\"` hoặc `\"Thỏ nhỏ thích đi đêm | Cứ tự chuốc rắc rối, nhưng lại khiến người ta không yên tâm nổi.\"`). Giọng tự nhiên đúng tính cách từng người — hơi trách cứ, trêu chọc hoặc cảnh giác bề ngoài nhưng giấu sự để tâm bên trong; không viết câu thơ ẩn dụ xa cách, không ghi điểm số hay tên biến kỹ thuật.",
      `### STATE_LEDGER HIỆN TẠI\n${JSON.stringify(compactLedger)}`,
      "### NHẮC NHỞ BẮT BUỘC CUỐI MỖI PHẢN HỒI (JSON DELTA)\nKhi miêu tả thời tiết hoặc khi MC xem dự báo thời tiết, giữ đúng `weather_today` và `weather_tomorrow` trong `STATE_LEDGER` (chỉ đổi thời tiết khi diễn biến cảnh thực sự thay đổi).\nLuôn kết thúc MỌI phản hồi bằng đúng thẻ `<!-- NOCTURNE_LEDGER_DELTA -->` kèm 1 khối ```json ... ``` chỉ chứa các trường thay đổi:\n- `world_patch`: `district` (`\"Aurelia\"|\"Midtown\"|\"Underline\"|\"Zero District\"|\"The Ether\"`), `location_id` (VD `\"UND-01\"`), `time_24h` (`\"HH:MM\"`), `day_advance` (số ngày trôi qua nếu qua đêm), `weather` (`\"dry\"` hoặc `\"rain\"` nếu trời đổi mưa/tạnh), `active_characters_in_scene` (tối đa 2 ID nhân vật đang có mặt), `credits_delta`, `add_inventory`, `world_ticker`.\n- `memory_note` (tùy chọn): 1 câu ≤ 160 ký tự tóm tắt lời hứa, biến cố hoặc manh mối quan trọng vừa xảy ra — bỏ qua nếu là hội thoại thường.\n- `relationship_patches`: khi MC tương tác với nam chính (`NPC-CORE-ADRIAN-VOSS`, `NPC-CORE-KAEL`, `NPC-CORE-LUCIEN-ARDENT`, `NPC-CORE-VINCENT-HALE`, `NPC-CORE-SOREN-VALE`), luôn đặt `met_in_game: true` và cập nhật `npc_hypothesis` theo mẫu `\"Nhãn gọi | 1 câu nhận xét\"`.",
      safetyHint,
    ]
      .filter(Boolean)
      .join("\n\n---\n\n"),
    mcProfile,
  );

  const recentMsgs = (slot.messages || []).slice(-14);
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

export function compileCallRequest(
  packPayload,
  slot,
  npcId,
  callHistory = [],
  userUtterance = "",
  options = {},
) {
  const ledger = slot.ledger;
  const ws = ledger.world_state || {};
  const mcProfile = ledger.mc_profile || {};
  const rel = ledger.relationships_5d?.[npcId] || {
    anchors: { T: 0, R: 0, EC: 0, BC: 0, UT: 0 },
    intimate_stage: 1,
    active_pronoun_pair: mcProfile.pronouns_public || "tôi - cậu",
  };

  const identityLock = buildIdentityLockBlock(mcProfile, ledger.relationships_5d, [npcId]);
  const castSlice = sliceCastModules(packPayload, ledger, [npcId]);

  const wsClone = ensureWeatherState({
    ...ws,
    weather: ws.weather ? { ...ws.weather } : undefined,
    weather_forecast: ws.weather_forecast ? { ...ws.weather_forecast } : undefined,
  });
  const cal = getGameCalendar(wsClone, 0);
  const wx = getWeatherDisplay(wsClone.district, wsClone);

  const heatVals = Object.values(ledger.investigation_state?.heat_levels || {}).map((v) => Number(v) || 0);
  const maxHeat = heatVals.length ? Math.max(...heatVals) : 0;
  const heatAlert = maxHeat >= 4
    ? `### CẢNH BÁO ĐƯỜNG TRUYỀN (HEAT ${maxHeat}/5)\nĐường truyền Comm-Link có nguy cơ bị giám sát hoặc nghe lén. Nhân vật phải nói chuyện dè chừng, úp mở, tránh nêu thẳng tên mật hoặc địa điểm nhạy cảm.`
    : "";

  const ml = ledger.memory_layers || {};
  const pinnedNotes = Array.isArray(ml.pinned_notes) ? ml.pinned_notes : [];
  const episodic = Array.isArray(ml.episodic_summaries) ? ml.episodic_summaries.slice(-4) : [];
  const rolling = Array.isArray(ml.rolling_summary) ? ml.rolling_summary.slice(-8) : [];

  const mainRecent = (slot.messages || [])
    .filter((m) => m?.text)
    .slice(-6)
    .map((m) => `${m.role === "user" ? "MC" : "GM"}: ${String(m.text).replace(/\s+/g, " ").trim().slice(0, 260)}`)
    .join("\n");

  const isOpening = Boolean(options.isOpening);
  const callRoleInstruction = [
    "### CHẾ ĐỘ CUỘC GỌI THOẠI (COMM-LINK CALL — KHÔNG PHẢI VĂN XUÔI KỂ CHUYỆN)",
    "Bạn đang nhập vai trực tiếp nhân vật mục tiêu nghe điện thoại từ MC trong thế giới Nocturne (2189). Viết như lời nói thật qua đường dây thoại: ngắn gọn, tự nhiên, có nhịp thở, đúng cá tính, KHÔNG viết đoạn văn tả cảnh dài dòng hay dấu ngoặc kép thừa quanh câu thoại.",
    `Bối cảnh hiện tại: ${cal.weekdayFull}, ${cal.dateStr} · ${wsClone.time_24h || "19:30"} | MC đang ở ${wsClone.district} (${wsClone.location_id}) | Thời tiết: ${wx.label} | Đường truyền: ${mcProfile.neural_link_status === "Unlinked" ? "Điện thoại Analog / mã hóa thô" : "Comm-Link Neural"}.`,
    `Xưng hô hiện hành với MC: "${rel.active_pronoun_pair || mcProfile.pronouns_public || "tôi - cậu"}".`,
    isOpening
      ? "Lượt này: MC VỪA GỌI TỚI. Dựa vào giờ giấc, mức độ thân thiết, Heat và tính cách của nhân vật, quyết định có bắt máy (`should_answer: true`) hay từ chối/đang bận (`should_answer: false` kèm `decline_reason` ngắn)."
      : "Lượt này: Hai người ĐANG trong cuộc gọi. Đáp trực tiếp lời MC vừa nói; chỉ đặt `hang_up: true` khi MC chào tạm biệt hoặc nhân vật thực sự cần cúp máy gấp.",
    "TRẢ VỀ DUY NHẤT 1 KHỐI JSON HỢP LỆ THEO ĐÚNG MẪU (không thêm giải thích ngoài JSON):\n```json\n{\n  \"should_answer\": true,\n  \"decline_reason\": \"\",\n  \"voice_state\": \"hoàn cảnh & âm thanh nền ngắn gọn (<= 100 ký tự)\",\n  \"lines\": [\"1 đến 3 câu nói tự nhiên\"],\n  \"tone\": \"sắc giọng ngắn gọn\",\n  \"if_silent\": \"1 câu ngắn nói thêm nếu MC im lặng lâu (hoặc chuỗi rỗng)\",\n  \"hang_up\": false,\n  \"call_summary\": \"1 câu <= 160 ký tự tóm tắt nội dung cuộc gọi tính đến lúc này\"\n}\n```",
  ].join("\n\n");

  const systemText = applyPronouns(
    [
      callRoleInstruction,
      identityLock,
      heatAlert,
      castSlice,
      pinnedNotes.length ? `### KÝ ỨC GHIM BẮT BUỘC NHỚ\n${pinnedNotes.map((r) => `- ${r}`).join("\n")}` : "",
      episodic.length ? `### TÓM TẮT CỐT TRUYỆN ĐÃ QUA\n${episodic.map((r) => `- ${r}`).join("\n")}` : "",
      rolling.length ? `### SỰ KIỆN GẦN ĐÂY\n${rolling.map((r) => `- ${r}`).join("\n")}` : "",
      mainRecent ? `### DIỄN BIẾN MẠCH TRUYỆN CHÍNH GẦN NHẤT\n${mainRecent}` : "",
    ]
      .filter(Boolean)
      .join("\n\n---\n\n"),
    mcProfile,
    rel,
    (Number(rel?.anchors?.EC) || 0) >= 2.5,
  );

  const contents = [];
  for (const t of (callHistory || []).slice(-12)) {
    if (!t?.text) continue;
    contents.push({
      role: t.role === "user" ? "user" : "model",
      parts: [{ text: t.text }],
    });
  }
  contents.push({
    role: "user",
    parts: [
      {
        text: isOpening
          ? "(Đang đổ chuông — MC vừa gọi đến cho bạn.)"
          : String(userUtterance || "").trim(),
      },
    ],
  });

  return {
    systemInstruction: { parts: [{ text: systemText }] },
    contents,
  };
}

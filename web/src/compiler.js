/**
 * NOCTURNE (2189) — Progressive Context Compiler (Option A · Client-Side)
 * - Chỉ nạp đúng địa điểm, hook liên quan & lớp mô-đun 01..04 của 1-2 nhân vật đang ở trong cảnh.
 * - Ghép Bộ nhớ 3 lớp: Pinned State Ledger + Rolling Summary + 10 lượt hội thoại gần nhất.
 * - Lọc sạch 100% đại từ qua pronoun_gender_engine.js trước khi gọi Gemini API.
 */

import { applyPronouns, buildIdentityLockBlock } from "./pronoun_gender_engine.js";
import { ensureWeatherState, getGameCalendar, getWeatherDisplay } from "./state_engine.js";
import { buildAccessGatePromptBlock } from "./access_gate.js";
import { buildHeatDirectiveBlock } from "./heat_engine.js";

function splitByH2(md = "") {
  const lines = String(md || "").replace(/\r\n/g, "\n").split("\n");
  const preamble = [];
  const sections = [];
  let current = null;
  for (const line of lines) {
    if (/^##\s+/.test(line)) {
      if (current) sections.push(current);
      current = { heading: line, lines: [line] };
    } else if (current) {
      current.lines.push(line);
    } else {
      preamble.push(line);
    }
  }
  if (current) sections.push(current);
  return { preamble, sections };
}

function stripH2Sections(md = "", matchers = []) {
  if (!md) return "";
  const { preamble, sections } = splitByH2(md);
  const kept = [...preamble];
  for (const sec of sections) {
    if (matchers.some((re) => re.test(sec.heading))) continue;
    kept.push(...sec.lines);
  }
  return kept.join("\n").replace(/\n{3,}/g, "\n\n").trim();
}

function extractH2Section(md = "", matcher) {
  if (!md) return "";
  const { sections } = splitByH2(md);
  const hit = sections.find((sec) => matcher.test(sec.heading));
  return hit ? hit.lines.join("\n").replace(/\n{3,}/g, "\n\n").trim() : "";
}

function filterWorldClockWeeks(sectionMd = "", currentWeek = 1) {
  if (!sectionMd) return "";
  const clamped = Math.min(8, Math.max(1, Number(currentWeek) || 1));
  const minWeek = clamped >= 8 ? 7 : clamped;
  const maxWeek = Math.min(8, minWeek + 1);
  const lines = sectionMd.replace(/\r\n/g, "\n").split("\n");
  const out = [];
  for (const line of lines) {
    const m = line.match(/^\|\s*[^|]*\|\s*\*\*Tuần\s+(\d+)\*\*/i);
    if (m) {
      const w = Number(m[1]);
      if (w < minWeek || w > maxWeek) continue;
    }
    out.push(line);
  }
  return out.join("\n").replace(/\n{3,}/g, "\n\n").trim();
}

function stripSideNpcDirectoryTable(md = "") {
  if (!md) return "";
  const lines = md.replace(/\r\n/g, "\n").split("\n");
  const out = [];
  let skipping = false;
  for (const line of lines) {
    if (/^##\s+III\.\s+DANH MỤC 10 NPC/i.test(line)) {
      skipping = true;
      continue;
    }
    if (skipping) {
      if (
        /^###\s+/.test(line) ||
        /^<!--\s*BUTTERFLY_TRUTH_START/.test(line) ||
        /^##\s+/.test(line)
      ) {
        skipping = false;
        out.push(line);
      }
      continue;
    }
    out.push(line);
  }
  return out.join("\n").replace(/\n{3,}/g, "\n\n").trim();
}

function buildFilteredRulesText(packPayload, ledger, activeIds = []) {
  const hasIntimateReady = activeIds.some((id) => {
    const rel = ledger?.relationships_5d?.[id];
    if (!rel) return false;
    return (
      (Number(rel?.anchors?.EC) || 0) >= 2.0 ||
      (Number(rel?.intimate_stage) || 1) >= 3 ||
      Boolean(rel?.intimate_archive_unlocked)
    );
  });

  const blocks = [];
  for (const [k, v] of Object.entries(packPayload?.rules || {})) {
    let filtered = String(v || "");
    if (k === "02_Epistemic_State_Rules") {
      filtered = stripH2Sections(filtered, [
        /^##\s+1\.\s+Quy Trình Lượt Đầu Tiên/i,
        /^##\s+4\.\s+Định Dạng Phản Hồi/i,
      ]);
    } else if (k === "04_Simulation_&_Pacing_Rules") {
      const dropMatchers = [/^##\s+PHẦN IV\./i, /^##\s+VIII\./i];
      if (!hasIntimateReady) {
        dropMatchers.push(/^##\s+PHẦN II\./i, /^##\s+PHẦN III\./i);
      }
      filtered = stripH2Sections(filtered, dropMatchers);
    }
    filtered = filtered.trim();
    if (filtered) blocks.push(`### [RULE: ${k}]\n${filtered}`);
  }
  return blocks.join("\n\n");
}

function stripDesignHexCodes(text = "") {
  return String(text || "")
    .replace(/\s*\(\s*`?#[0-9A-Fa-f]{6}`?\s*\)/g, "")
    .replace(/`#[0-9A-Fa-f]{6}`/g, "");
}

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
        sub_locations: subs.map((s) => ({
          id: s.id,
          name: s.name,
          atmosphere: stripDesignHexCodes(s.atmosphere),
          key_features: s.key_features,
        })),
        side_gigs: gigs.map((g) => ({ id: g.id, title: g.title, objective: g.objective, rewards: g.rewards })),
      });
    }
  }

  return {
    activeHooks: activeHooks.map((h) => ({
      entity_id: h.entity_id,
      trigger_rule: h.trigger_rule,
      payload: typeof h.private_hook_payload === "string"
        ? stripDesignHexCodes(h.private_hook_payload)
        : h.private_hook_payload,
    })),
    districtBlocks,
  };
}

const CAST_NAME_TO_ID = [
  ["Adrian Voss", "NPC-CORE-ADRIAN-VOSS"],
  ["Kael", "NPC-CORE-KAEL"],
  ["Lucien Ardent", "NPC-CORE-LUCIEN-ARDENT"],
  ["Vincent Hale", "NPC-CORE-VINCENT-HALE"],
  ["Soren Vale", "NPC-CORE-SOREN-VALE"],
];

function extractCastIdsFromEvent(characterLabel = "") {
  const txt = String(characterLabel || "");
  const ids = [];
  for (const [name, id] of CAST_NAME_TO_ID) {
    if (txt.includes(name)) ids.push(id);
  }
  return ids;
}

function buildEncounterDirectorBlock(packPayload, ledger, activeIds = []) {
  if (Array.isArray(activeIds) && activeIds.length > 0) return "";
  const ws = ledger?.world_state || {};
  const rels = ledger?.relationships_5d || {};
  const turnCount = Number(ledger?.memory_layers?.turn_count) || 0;
  const curLoc = String(ws.location_id || "").trim().toUpperCase();
  const curDistrict = ws.district || "Midtown";

  const metIds = new Set(
    Object.entries(rels)
      .filter(([, r]) => r?.met_in_game)
      .map(([id]) => id),
  );
  const metCount = metIds.size;

  const allSol = [];
  for (const p of packPayload?.world_packs || []) {
    for (const ev of p.slice_of_life_events || []) {
      if (!ev?.id) continue;
      const isCross = String(ev.id).startsWith("SOL-CROSS-") || String(ev.character || "").includes("&");
      if (metCount === 0 && isCross) continue;
      const evIds = extractCastIdsFromEvent(ev.character);
      const hasUnmet = evIds.some((id) => !metIds.has(id));
      allSol.push({ ev, hasUnmet });
    }
  }

  const sortUnmetFirst = (a, b) => Number(b.hasUnmet) - Number(a.hasUnmet);
  const exactLoc = allSol
    .filter((item) => String(item.ev.location_id || "").toUpperCase() === curLoc)
    .sort(sortUnmetFirst);
  const districtMatches = allSol
    .filter(
      (item) =>
        item.ev.district === curDistrict &&
        String(item.ev.location_id || "").toUpperCase() !== curLoc,
    )
    .sort(sortUnmetFirst);

  const zeroFallback = curDistrict === "Zero District" && metCount === 0;
  if (!zeroFallback && metCount >= 2 && exactLoc.length === 0) return "";

  const chosen =
    metCount === 0 && turnCount < 2 && exactLoc.length === 0
      ? []
      : [...exactLoc, ...districtMatches].slice(0, metCount >= 1 && exactLoc.length === 0 ? 1 : 2).map((x) => ({
          id: x.ev.id,
          character: x.ev.character,
          location_id: x.ev.location_id,
          trigger_condition: stripDesignHexCodes(x.ev.trigger_condition || ""),
          scene_prompt: stripDesignHexCodes(x.ev.scene_prompt || ""),
          sample_dialogue: stripDesignHexCodes(x.ev.sample_dialogue || ""),
          epistemic_note: stripDesignHexCodes(x.ev.epistemic_note || ""),
        }));

  const lines = ["### ĐẠO DIỄN NHỊP GẶP MẶT (ENCOUNTER DIRECTOR)"];
  if (metCount === 0 && (exactLoc.length > 0 || turnCount >= 2)) {
    lines.push(
      `- Trạng thái: MC chưa gặp nam chính nào (lượt ${turnCount}). **Lượt này nên tạo 1 cú chạm mặt đời thường tự nhiên với ĐÚNG 1 nam chính phù hợp bối cảnh hiện tại** (lướt qua, cùng trú mưa, đợi chung chuyến tàu hoặc chạm mặt ở quầy hàng — linh hoạt điều chỉnh giờ/không khí cho khớp cảnh, giữ nguyên 100% quyền tự quyết của MC).`,
    );
    lines.push(
      "- Khi nhân vật xuất hiện: cập nhật `world_patch.active_characters_in_scene`, đặt `met_in_game: true` và viết `npc_hypothesis` trong `relationship_patches`.",
    );
  } else if (metCount === 0) {
    lines.push(
      "- Trạng thái: Đầu game (chưa gặp nam chính nào). Có thể giữ nhịp khởi đầu tự nhiên hoặc thả thoáng bóng 1 nhân vật địa phương; các lượt tiếp theo (hoặc khi MC tới điểm neo như ga tàu/hiệu sách/chợ/viện) sẽ đẩy tình huống chạm mặt rõ hơn.",
    );
  } else if (exactLoc.length > 0) {
    lines.push(
      "- Địa điểm hiện tại trùng sự kiện đời thường gợi ý (`SOL-*`). Có thể lồng ghép tự nhiên nếu khớp hành động MC (tùy chọn, không ép buộc).",
    );
  } else if (districtMatches.length > 0) {
    lines.push(
      "- Gợi ý tình huống đời thường cùng đặc khu (tùy chọn nếu MC muốn mở rộng tương tác).",
    );
  }

  if (zeroFallback) {
    lines.push(
      "- Vùng đệm Zero District (`ZRO-06` / bến xuồng `MID-08`): tôn trọng vùng chết sóng & rào phong tỏa; nếu phù hợp có thể cho Kael ghé thu gom linh kiện ngoài rìa vịnh, Adrian rà soát an ninh vành đai, hoặc Lucien quan sát từ xa.",
    );
  }

  if (chosen.length > 0) {
    lines.push(`- Gợi ý sự kiện \`SOL-*\` (tối đa ${chosen.length}): ${JSON.stringify(chosen, null, 0)}`);
  }

  return lines.join("\n");
}

export const CAST_VOICE_FINGERPRINTS = {
  "NPC-CORE-ADRIAN-VOSS": {
    name: "Adrian Voss",
    district: "Midtown (MID-01 / MID-03 / MID-04 / MID-05 / MID-06)",
    cadence: "Câu ngắn 5–12 từ, gãy gọn, chủ–vị rõ ràng; mở đầu bằng kết luận, giờ giấc hoặc sự việc. Gần như KHÔNG dùng từ đệm cảm thán (à, nhé, nhỉ, đấy).",
    lexicon: "quy trình, ca trực, chốt, biên bản, đúng giờ, tự giữ liên lạc, đường lui.",
    careStyle: "Ra lệnh ngắn mang tính bảo vệ thực tế ('Mặc thêm áo. Về tới sảnh thì nhắn một dòng.'), không giải thích dài.",
    antiBleed: "CẤM cà khịa bông đùa (Kael), CẤM nói bóng gió gài bẫy (Lucien), CẤM dỗ ngọt kiểu y tế (Vincent), CẤM nói kiểu phân tích thuật toán (Soren).",
  },
  "NPC-CORE-KAEL": {
    name: "Kael",
    district: "Underline (UND-01 / UND-02 / UND-03 / UND-07)",
    cadence: "Nhịp nhanh, nhiều khẩu ngữ đời thường, hay dùng câu hỏi tu từ, thỉnh thoảng bỏ chủ ngữ; hay đệm: Này, Khoan đã, Thật luôn?, Ờ thì, Chứ sao.",
    lexicon: "mạch, tụ, nhiễu, rò điện, nợ một chầu, phiền phức, dân tầng trên, xưởng.",
    careStyle: "Càu nhàu hoặc chê nhẹ trước rồi mới lén giúp ('Phiền chết đi được... ngồi im đấy, đưa tôi xem nào.').",
    antiBleed: "CẤM ăn nói trang trọng/quý tộc (Lucien), CẤM khô cứng như báo cáo (Adrian), CẤM dịu dàng êm ái lộ liễu (Vincent), CẤM nói rành mạch vô tư (Soren).",
  },
  "NPC-CORE-LUCIEN-ARDENT": {
    name: "Lucien Ardent",
    district: "Aurelia (AUR-01 / AUR-04 / AUR-07)",
    cadence: "Câu cân đối, trang nhã, nhịp chậm có chủ đích; hay dùng câu điều kiện/giả định/hỏi vặn ngược buộc đối phương tự lộ bài ('Nếu tôi không nhầm...', 'Đổi lại thì sao?'). KHÔNG dùng từ lóng.",
    lexicon: "điều khoản, cái giá, lợi ích, quân cờ, sai số, cân bằng, đặc quyền, bàn đàm phán.",
    careStyle: "Bọc sự để tâm bằng ngôn ngữ tiêu chuẩn/quyền kiểm soát hoặc lời khen mang trọng lượng ('Đã cất công gọi thì đừng làm lãng phí thời gian của cả hai.').",
    antiBleed: "CẤM cộc lốc thô ráp (Adrian), CẤM suồng sã/cà khịa chợ búa (Kael), CẤM săn sóc ấm áp kiểu bác sĩ (Vincent), CẤM hỏi thẳng ngây ngô (Soren).",
  },
  "NPC-CORE-VINCENT-HALE": {
    name: "Vincent Hale",
    district: "Midtown (MID-02 / MID-08)",
    cadence: "Nhịp chậm, nhiều khoảng thở (...), hay mở đầu bằng nhận xét tinh tế về sắc mặt/giọng nói/nhịp thở đối phương; hay dùng đuôi mềm: đúng không?, nhé, được chứ?.",
    lexicon: "giấc ngủ, nhịp thở, mạch, trà ấm, căng thẳng, quá tải, nghỉ một lát.",
    careStyle: "Lắng nghe trọn vẹn rồi chạm đúng chỗ [cô/anh/cậu] đang giấu bằng giọng rất êm, kiên nhẫn tới mức khó từ chối.",
    antiBleed: "CẤM gắt gỏng/ra lệnh cộc lốc (Adrian/Kael), CẤM nói giọng giao dịch lợi ích (Lucien), CẤM hỏi lạnh lý trí thiếu hơi ấm (Soren).",
  },
  "NPC-CORE-SOREN-VALE": {
    name: "Soren Vale",
    district: "The Ether / Midtown (ETH-02 / ETH-03 / MID-10)",
    cadence: "Câu sáng rõ, bỏ qua hoàn toàn rào đón xã giao — nghĩ gì hỏi thẳng điều đó (đôi khi hơi ngây ngô hoặc sát thương vì quá thật); hay tò mò trước thói quen phi logic của con người.",
    lexicon: "bản ghi, độ lệch, xác suất, tần suất, không hiệu suất, đáng giữ lại, nhiệt độ, dữ liệu.",
    careStyle: "Bộc bạch thẳng thắn đến bất ngờ ('Tôi ghi nhận [cô/anh/cậu] thường thức khuya hơn hai tiếng vào ngày mưa. Nếu mệt, cứ giữ máy mà không cần nói gì.').",
    antiBleed: "CẤM vòng vo ẩn ý (Lucien), CẤM mỉa mai/cà khịa (Kael), CẤM nói giọng kỷ luật cấp trên (Adrian), CẤM dỗ dành lão luyện kiểu bác sĩ tâm lý (Vincent).",
  },
};

function buildVoiceFingerprintBlock(npcIds = []) {
  const lines = [];
  for (const id of npcIds) {
    const fp = CAST_VOICE_FINGERPRINTS[id];
    if (!fp) continue;
    lines.push(
      `- **${fp.name} (${id}):**\n` +
        `  - Nhịp câu: ${fp.cadence}\n` +
        `  - Từ vựng đặc trưng: ${fp.lexicon}\n` +
        `  - Cách quan tâm: ${fp.careStyle}\n` +
        `  - ${fp.antiBleed}`,
    );
  }
  if (!lines.length) return "";
  return `### DẤU VÂN TAY NGÔN NGỮ BẮT BUỘC (TÁCH BẠCH 5 GIỌNG — CẤM TRÙNG VỊ)\n${lines.join("\n")}`;
}

function buildCastOverviewRoster() {
  const rows = Object.entries(CAST_VOICE_FINGERPRINTS).map(
    ([id, fp]) => `- **${fp.name}** (${id} · ${fp.district}): ${fp.cadence} Từ quen dùng: ${fp.lexicon} ${fp.antiBleed}`,
  );
  return (
    "## DÀN NHÂN VẬT NÒNG CỐT (CHƯA KHÓA TRONG CẢNH — TÓM TẮT NHẬN DIỆN & GIỌNG NÓI)\n" +
    "Giữ nhịp Slice-of-Life tự nhiên; đưa tối đa 1 nam chính vào cảnh khi đúng địa bàn, khớp sự kiện SOL-* hoặc theo gợi ý ĐẠO DIỄN NHỊP GẶP MẶT. Ngay khi nhân vật xuất hiện, PHẢI bám đúng dấu vân tay ngôn ngữ dưới đây từ câu thoại đầu tiên:\n" +
    rows.join("\n")
  );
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
    const fpBlock = buildVoiceFingerprintBlock([npcId]);
    if (fpBlock) parts.push(fpBlock);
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

  // Nếu chưa có nhân vật nào khóa trong cảnh, nạp tóm tắt nhận diện + giọng điệu cả 5 người để lượt chạm mặt đầu tiên không bị OOC
  if (!sections.length) {
    sections.push(applyPronouns(buildCastOverviewRoster(), ledger.mc_profile));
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
  const rulesText = buildFilteredRulesText(packPayload, ledger, activeIds);

  const worldClockRaw = packPayload?.distilled_world?.["00_World_Clock_&_Side_NPCs"] || "";
  const worldClockStatic = stripSideNpcDirectoryTable(
    stripH2Sections(worldClockRaw, [/^##\s+II\.\s+ĐỒNG HỒ THẾ GIỚI/i]),
  );
  const worldClockSlice = filterWorldClockWeeks(
    extractH2Section(worldClockRaw, /^##\s+II\.\s+ĐỒNG HỒ THẾ GIỚI/i),
    ws.week,
  );
  const factionsFiltered = stripH2Sections(
    packPayload?.distilled_world?.["01_Factions_SubProjects_&_Threats"] || "",
    [/^##\s+IV\.\s+THANG NGUY HIỂM/i],
  );

  const staticWorldContext = stripDesignHexCodes(
    [
      packPayload?.distilled_world?.["00_World_Politics_Tech_Core"] || "",
      factionsFiltered,
      worldClockStatic,
    ]
      .filter(Boolean)
      .join("\n\n---\n\n")
      .replace(/\n{3,}/g, "\n\n"),
  );

  const castSlice = sliceCastModules(packPayload, ledger, activeIds);
  const { activeHooks, districtBlocks } = getDistrictPackHints(
    packPayload,
    ws.district,
    ws.location_id,
    ws.active_side_gigs,
  );

  const allSideNpcs = packPayload?.side_npcs?.core_influential_npcs || [];
  const coreInfluential = allSideNpcs
    .filter((n) => n.district === ws.district)
    .map((n) => `- ${n.name} (${n.cultural_origin}, ${n.anchor_location_id}): ${n.role} — ${n.surface_persona}`);
  const otherDistrictNpcs = allSideNpcs
    .filter((n) => n.district !== ws.district)
    .map((n) => `- ${n.name} (${n.district} · ${n.anchor_location_id}): ${n.role}`);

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

  function compactLedgerSnapshot(val, key = "") {
    if (val === null || val === undefined || val === "") return undefined;
    if (Array.isArray(val)) {
      const cleaned = val
        .map((item) => compactLedgerSnapshot(item))
        .filter((item) => item !== undefined);
      return cleaned.length ? cleaned : undefined;
    }
    if (typeof val === "object") {
      const entries = Object.entries(val);
      if (
        key !== "heat_points" &&
        key !== "heat_levels" &&
        key !== "anchors" &&
        entries.length &&
        entries.every(([, v]) => v === 0)
      ) {
        return undefined;
      }
      const out = {};
      for (const [k, v] of entries) {
        const cleaned = compactLedgerSnapshot(v, k);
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

  const accessGateBlock = buildAccessGatePromptBlock(packPayload, ledger, slot, userMessage);
  const heatDirectiveBlock = buildHeatDirectiveBlock(ledger);
  const encounterDirectorBlock = buildEncounterDirectorBlock(packPayload, ledger, activeIds);

  const systemText = applyPronouns(
    [
      // === STATIC PREFIX (cache-stable across turns for Gemini Implicit Prompt Caching) ===
      gmPrompt,
      rulesText,
      `### THẾ GIỚI & TỔ CHỨC (${ws.act_mode})\n${staticWorldContext}`,
      "### VĂN PHONG TƯƠNG TÁC ĐỜI SỐNG\nĐoạn giấc mơ mở đầu chỉ là phần dẫn chuyện; từ lượt chơi thực tế trở đi, luôn viết rõ ràng, mạch lạc, giàu chi tiết đời thường tự nhiên và dễ theo dõi — không lạm dụng văn phong mơ hồ hay ẩn dụ khó hiểu.\nTUYỆT ĐỐI KHÔNG viết mã màu hex (VD `#2563EB`), KHÔNG dùng dấu backtick (`` ` ``) và KHÔNG chèn mã địa điểm kiểu `MID-04` hay `UND-01` vào văn xuôi kể chuyện — hãy gọi bằng tên tự nhiên tiếng Việt (chỉ dùng mã Atlas trong khối JSON Delta ẩn ở cuối).",
      "### CHỈ DẪN VIẾT npc_hypothesis (CHO JSON DELTA)\nTrong `relationship_patches`, luôn viết `npc_hypothesis` theo mẫu `\"Nhãn gọi ngắn | 1 câu nhận xét trực tiếp của nhân vật về MC\"` (VD: `\"Đồ phiền phức đáng để tâm | Trẻ con hết sức, vậy mà bảo đuổi đi lại chẳng đành.\"` hoặc `\"Thỏ nhỏ thích đi đêm | Cứ tự chuốc rắc rối, nhưng lại khiến người ta không yên tâm nổi.\"`). Giọng tự nhiên đúng tính cách từng người — hơi trách cứ, trêu chọc hoặc cảnh giác bề ngoài nhưng giấu sự để tâm bên trong; không viết câu thơ ẩn dụ xa cách, không ghi điểm số hay tên biến kỹ thuật.",
      // === DYNAMIC SUFFIX (changes per MC / location / turn) ===
      identityLock,
      worldClockSlice,
      accessGateBlock,
      heatDirectiveBlock,
      `### BỐI CẢNH ĐẶC KHU HIỆN TẠI (${ws.district} / ${ws.location_id})\n${JSON.stringify(districtBlocks, null, 0)}`,
      activeHooks.length
        ? `### ACTIVE HIDDEN HOOKS (CHỈ MỞ KHI HÀNH ĐỘNG MC KHỚP TRIGGER_RULE)\n${JSON.stringify(activeHooks, null, 0)}`
        : "",
      encounterDirectorBlock,
      coreInfluential.length ? `### NPC NÒNG CỐT TRONG ĐẶC KHU HIỆN TẠI\n${coreInfluential.join("\n")}` : "",
      otherDistrictNpcs.length
        ? `### NPC NÒNG CỐT QUẬN KHÁC (TÓM TẮT NHẬN DIỆN)\n${otherDistrictNpcs.join("\n")}`
        : "",
      castSlice,
      pinnedNotes.length ? `### KÝ ỨC GHIM BẮT BUỘC NHỚ\n${pinnedNotes.map((r) => `- ${r}`).join("\n")}` : "",
      episodic.length ? `### TÓM TẮT CỐT TRUYỆN ĐÃ QUA\n${episodic.map((r) => `- ${r}`).join("\n")}` : "",
      rolling.length ? `### TÓM TẮT CUỘN (ROLLING SUMMARY)\n${rolling.map((r) => `- ${r}`).join("\n")}` : "",
      `### STATE_LEDGER HIỆN TẠI\n${JSON.stringify(compactLedger)}`,
      "### NHẮC NHỞ BẮT BUỘC CUỐI MỖI PHẢN HỒI (JSON DELTA)\nKhi miêu tả thời tiết hoặc khi MC xem dự báo thời tiết, giữ đúng `weather_today` và `weather_tomorrow` trong `STATE_LEDGER` (chỉ đổi thời tiết khi diễn biến cảnh thực sự thay đổi).\nLuôn kết thúc MỌI phản hồi bằng đúng thẻ `<!-- NOCTURNE_LEDGER_DELTA -->` kèm 1 khối ```json ... ``` chỉ chứa các trường thay đổi:\n- `world_patch`: `district` (`\"Aurelia\"|\"Midtown\"|\"Underline\"|\"Zero District\"|\"The Ether\"`), `location_id` (VD `\"UND-01\"`), `unlock_locations` (mảng mã điểm ẩn vừa được cấp quyền/tiết lộ, VD `[\"UND-01\"]`), `time_24h` (`\"HH:MM\"`), `day_advance` (số ngày trôi qua nếu qua đêm), `weather` (`\"dry\"` hoặc `\"rain\"` nếu trời đổi mưa/tạnh), `active_characters_in_scene` (tối đa 2 ID nhân vật đang có mặt), `credits_delta`, `add_inventory`, `world_ticker`.\n- `investigation_patch`: `heat_point_deltas` (`{ ardent, bdc, underworld, fco }` bước `+4..+8` nhẹ, `+12..+18` vừa, `+25..+35` lộ liễu, hoặc số âm `-8..-30` khi hạ nhiệt thành công — bỏ qua nếu là đời thường bình lặng).\n- `memory_note` (tùy chọn): 1 câu ≤ 160 ký tự tóm tắt lời hứa, biến cố hoặc manh mối quan trọng vừa xảy ra — bỏ qua nếu là hội thoại thường.\n- `relationship_patches`: khi MC tương tác với nam chính (`NPC-CORE-ADRIAN-VOSS`, `NPC-CORE-KAEL`, `NPC-CORE-LUCIEN-ARDENT`, `NPC-CORE-VINCENT-HALE`, `NPC-CORE-SOREN-VALE`), luôn đặt `met_in_game: true` và cập nhật `npc_hypothesis` theo mẫu `\"Nhãn gọi | 1 câu nhận xét\"`.",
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
  const callVoiceFingerprint = buildVoiceFingerprintBlock([npcId]);
  const callRoleInstruction = [
    "### CHẾ ĐỘ CUỘC GỌI THOẠI (COMM-LINK CALL — KHÔNG PHẢI VĂN XUÔI KỂ CHUYỆN)",
    "Bạn đang nhập vai trực tiếp nhân vật mục tiêu nghe điện thoại từ MC trong thế giới Nocturne (2189). Viết như lời nói thật qua đường dây thoại: ngắn gọn, tự nhiên, có nhịp thở, đúng cá tính, KHÔNG viết đoạn văn tả cảnh dài dòng hay dấu ngoặc kép thừa quanh câu thoại.",
    `Bối cảnh hiện tại: ${cal.weekdayFull}, ${cal.dateStr} · ${wsClone.time_24h || "08:30"} | MC đang ở ${wsClone.district} (${wsClone.location_id}) | Thời tiết: ${wx.label} | Đường truyền: ${mcProfile.neural_link_status === "Unlinked" ? "Điện thoại Analog / mã hóa thô" : "Comm-Link Neural"}.`,
    `Xưng hô hiện hành với MC: "${rel.active_pronoun_pair || mcProfile.pronouns_public || "tôi - cậu"}".`,
    isOpening
      ? "Lượt này: MC VỪA GỌI TỚI. Dựa vào giờ giấc, mức độ thân thiết, Heat và tính cách của nhân vật, quyết định có bắt máy (`should_answer: true`) hay từ chối/đang bận (`should_answer: false` kèm `decline_reason` ngắn)."
      : "Lượt này: Hai người ĐANG trong cuộc gọi. Đáp trực tiếp lời MC vừa nói; chỉ đặt `hang_up: true` khi MC chào tạm biệt hoặc nhân vật thực sự cần cúp máy gấp.",
    "TRẢ VỀ DUY NHẤT 1 KHỐI JSON HỢP LỆ THEO ĐÚNG THỨ TỰ MẪU (luôn viết `should_answer` và `lines` trước tiên, không thêm giải thích ngoài JSON):\n{\n  \"should_answer\": true,\n  \"lines\": [\"1 đến 3 câu nói tự nhiên đúng dấu vân tay giọng nói\"],\n  \"decline_reason\": \"\",\n  \"voice_state\": \"hoàn cảnh & âm thanh nền ngắn gọn (<= 100 ký tự)\",\n  \"tone\": \"sắc giọng ngắn gọn\",\n  \"if_silent\": \"1 câu ngắn nói thêm nếu MC im lặng lâu (hoặc chuỗi rỗng)\",\n  \"hang_up\": false,\n  \"call_summary\": \"1 câu <= 160 ký tự tóm tắt nội dung cuộc gọi tính đến lúc này\"\n}",
  ].join("\n\n");

  const systemText = applyPronouns(
    [
      callRoleInstruction,
      callVoiceFingerprint,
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

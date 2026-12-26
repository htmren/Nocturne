/**
 * NOCTURNE (2189) — State Ledger Engine (v2.5)
 * Quản lý khởi tạo State Ledger, ánh xạ T/R/EC/BC/UT -> 5D,
 * cập nhật delta an toàn (Heat 0..5, Case Board, Credits, Unlinked lock),
 * khe mở rộng extensions (comm_link, device_peeks, love_diary),
 * và Snapshot Rollback tuyệt đối từng lượt cho Reroll / Edit / Rewind.
 */

export const CORE_CAST = [
  {
    id: "NPC-CORE-ADRIAN-VOSS",
    name: "Adrian Voss",
    role: "Điều tra viên cấp cao BDC",
    axis: "WHEN",
    district: "Midtown",
    homeId: "MID-01",
    color: "#2563EB",
    tagline: "Kỷ luật sắt, kiệm lời, đồng hồ cơ chậm 1 giây và nỗi ám ảnh với sự thật trên giấy mực.",
  },
  {
    id: "NPC-CORE-KAEL",
    name: "Kael",
    role: "Kỹ thuật viên & môi giới ký ức ngầm",
    axis: "WHERE",
    district: "Underline",
    homeId: "UND-01",
    color: "#FF6B2B",
    tagline: "Bướng bỉnh, lém lỉnh, ghét ràng buộc và đôi tay lắp ghép giữa những vùng chết sóng tầng đáy.",
  },
  {
    id: "NPC-CORE-LUCIEN-ARDENT",
    name: "Lucien Ardent",
    role: "Giám đốc Chiến lược Ardent Corp",
    axis: "POWER",
    district: "Aurelia",
    homeId: "AUR-01",
    color: "#F59E0B",
    tagline: "Phong thái quý tộc sắc lạnh, chán ngấy sự nịnh bợ và chỉ hứng thú với những 'sai số' dám cãi thắng mình.",
  },
  {
    id: "NPC-CORE-VINCENT-HALE",
    name: "Vincent Hale",
    role: "Bác sĩ thần kinh Viện Hale",
    axis: "WHAT",
    district: "Midtown",
    homeId: "MID-02",
    color: "#10B981",
    tagline: "Nụ cười ấm áp, mê tiểu thuyết trinh thám giấy, hay pha trà thảo mộc kỳ quặc và che giấu bàn tay lạnh buốt.",
  },
  {
    id: "NPC-CORE-SOREN-VALE",
    name: "Soren Vale",
    role: "ECHO độc lập (11/11/2184)",
    axis: "WHO",
    district: "The Ether",
    homeId: "ETH-02",
    color: "#8B5CF6",
    tagline: "Trong trẻo, thẳng thắn đến ngô nghê, lưu giữ mọi điều 'vô dụng' chứng minh một bản ngã đang sống.",
  },
];

export const DISTRICT_START_LOCATION = {
  Aurelia: "AUR-04",
  Midtown: "MID-05",
  Underline: "UND-03",
  "Zero District": "ZRO-06",
  "The Ether": "ETH-03",
};

export const DISTRICT_START_CREDITS = {
  Aurelia: 2800,
  Midtown: 1200,
  Underline: 550,
  "Zero District": 650,
  "The Ether": 900,
};

export const UNRESOLVED_LINK_OPTIONS = [
  { id: "Memory", label: "Memory Link", desc: "Thỉnh thoảng thoáng nhớ một chi tiết lạ không khớp hồ sơ cá nhân." },
  { id: "Identity", label: "Identity Link", desc: "Cổng sinh trắc thỉnh thoảng khựng 0,5s khi đối chiếu mã định danh." },
  { id: "Temporal", label: "Temporal Link", desc: "Đồng hồ số gần bạn đôi khi khựng lại đúng mốc 00:00:00." },
  { id: "Relational", label: "Relational Link", desc: "Một vài ECHO dân sự vô thức gọi bạn bằng âm điệu hoặc mã quen thuộc." },
  { id: "System", label: "System Link", desc: "Đầu cuối cũ tầng hầm tự sáng khi bạn đứng cạnh trong bán kính gần." },
  { id: "Independent", label: "Independent Link", desc: "Không phụ thuộc tín hiệu lạ — bạn bước vào câu chuyện hoàn toàn bằng lựa chọn thực tế." },
];

export function deepClone(obj) {
  if (typeof structuredClone === "function") {
    return structuredClone(obj);
  }
  return JSON.parse(JSON.stringify(obj));
}

export function roundHalf(val) {
  return Math.round(val * 2) / 2;
}

export function clamp(val, min, max) {
  return Math.min(max, Math.max(min, val));
}

export function computeDerived5D(anchors) {
  const T = Number(anchors?.T) || 0;
  const R = Number(anchors?.R) || 0;
  const EC = Number(anchors?.EC) || 0;
  const BC = Number(anchors?.BC) || 0;
  const UT = Number(anchors?.UT) || 0;
  return {
    affection: Math.round(clamp(((EC + R) / 10) * 100, 0, 100)),
    trust: Math.round(clamp((T / 5) * 100, 0, 100)),
    attachment: Math.round(clamp(((EC + T) / 10) * 100, 0, 100)),
    desire: Math.round(clamp(((UT + (EC >= 2 ? EC : 0)) / 10) * 100, 0, 100)),
    love_depth: Math.round(clamp(((T + R + EC + BC) / 20) * 100, 0, 100)),
  };
}

export function createInitialLedger(mcInput) {
  const now = new Date().toISOString();
  const district = mcInput.residence_district || "Midtown";
  const slotId = `SLOT-${Date.now().toString(36).toUpperCase()}`;
  const mcId = `MC-${Math.random().toString(36).slice(2, 7).toUpperCase()}`;
  const linkStatus = mcInput.neural_link_status || "Standard";
  const pronounsPublic = mcInput.pronouns_public || "tôi - cậu";

  const relationships5d = {};
  for (const c of CORE_CAST) {
    const anchors = { T: 0.0, R: 0.0, EC: 0.0, BC: 0.0, UT: 0.0 };
    relationships5d[c.id] = {
      met_in_game: false,
      anchors,
      derived_5d: computeDerived5D(anchors),
      power_balance: "balanced",
      intimate_stage: 1,
      realization_shift_state: "pre_realization",
      intimate_archive_unlocked: false,
      active_pronoun_pair: pronounsPublic,
      npc_hypothesis: "Chưa từng chạm mặt trực tiếp.",
    };
  }

  return {
    schema_version: "2.5.0",
    session_meta: {
      slot_id: slotId,
      slot_title: `${mcInput.name} — ${district}`,
      created_at: now,
      updated_at: now,
      transport_mode: "DIRECT_STATIC_BYOK",
    },
    mc_profile: {
      mc_id: mcId,
      name: mcInput.name.trim(),
      gender_identity: mcInput.gender_identity || "Female",
      ...(mcInput.gender_custom_label ? { gender_custom_label: mcInput.gender_custom_label.trim() } : {}),
      social_presentation: (mcInput.social_presentation || "").trim() || "Phong thái kín đáo, dễ hòa nhập giữa nhịp đô thị 24/24.",
      age: clamp(Number(mcInput.age) || 24, 18, 99),
      pronouns_public: pronounsPublic,
      pronouns_intimate_pref: mcInput.pronouns_intimate_pref || "auto",
      residence_district: district,
      occupation: (mcInput.occupation || "").trim() || "Cư dân tự do Nocturne",
      neural_link_status: linkStatus,
      unresolved_link: {
        category: mcInput.link_category || "System",
        manifestation:
          (mcInput.link_manifestation || "").trim() ||
          "Đôi khi thiết bị cũ cạnh bạn khựng lại đúng mốc 00:00:00 trong 1 giây.",
        player_hypothesis:
          (mcInput.link_hypothesis || "").trim() ||
          "Có thể chỉ là lỗi nhiễu hạ tầng cục bộ.",
      },
    },
    world_state: {
      act_mode: "ACT_1",
      week: 1,
      day: 1,
      time_24h: "19:30",
      district,
      location_id: DISTRICT_START_LOCATION[district] || "MID-05",
      active_characters_in_scene: [],
      credits: DISTRICT_START_CREDITS[district] ?? 900,
      neural_load: linkStatus === "Unlinked" ? "N/A (Unlinked)" : 1,
      inventory: [
        linkStatus === "Unlinked" ? "Thẻ căn cước vật lý NSAT" : "Thẻ định danh & ví Credits liên kết",
        "Sổ tay nhỏ không mã vạch",
      ],
      active_side_gigs: [],
      completed_side_gigs: [],
      daily_life_focus: "Nhịp sống thường ngày buổi tối tại khu vực khởi đầu",
      world_consequence_vector: "Open / Emergent (Slice-of-Life Baseline)",
      world_ticker:
        "Ardent Corp công bố lịch nâng cấp hạ tầng mạng quý mới; một vài cư dân Midtown than mất ngủ nhẹ.",
      butterfly_ripples: [],
    },
    epistemic_ledger: {
      verified_evidence: [],
      unverified_clues: [
        (mcInput.link_manifestation || "").trim() || "Dấu hiệu bất thường nhẹ quanh mốc 00:00:00.",
      ],
      irreversible_flags: [],
    },
    relationships_5d: relationships5d,
    memory_layers: {
      turn_count: 0,
      rolling_summary: [],
      last_ooc_audit_turn: 0,
    },
    investigation_state: {
      heat_levels: {
        ardent: 0,
        bdc: 0,
        underworld: 0,
        fco: 0,
      },
      faction_standings: {
        helios_kuroda: 0,
        somnus_aegis: 0,
        the_unsynced: 0,
        zero_clock: 0,
        fco_audit: 0,
      },
      active_cases: [
        {
          case_id: "CASE-ORIGIN-01",
          title: "Dấu vết bất thường quanh bản thân",
          status: "open",
          evidence_tags: ["Physical"],
          summary:
            (mcInput.link_manifestation || "").trim() ||
            "Kiểm chứng nguồn gốc hiện tượng lạ xuất hiện quanh mình trong nhịp sống Nocturne.",
        },
      ],
    },
    extensions: {
      comm_link: [],
      device_peeks: [],
      love_diary: [],
    },
  };
}

export function createNewSlot(mcInput) {
  const ledger = createInitialLedger(mcInput);
  return {
    id: ledger.session_meta.slot_id,
    ledger,
    mcAvatar: mcInput.avatarDataUrl || null,
    messages: [],
    advisorMessages: [],
    actUpgradePrompted: false,
  };
}

function appendUnique(arr, item, maxLen = 40) {
  if (!item || typeof item !== "string") return;
  const trimmed = item.trim();
  if (!trimmed || arr.includes(trimmed)) return;
  arr.push(trimmed);
  if (arr.length > maxLen) {
    arr.splice(0, arr.length - maxLen);
  }
}

export function applyLedgerDelta(prevLedger, delta) {
  const next = deepClone(prevLedger);
  next.session_meta.updated_at = new Date().toISOString();
  next.memory_layers.turn_count += 1;

  if (!delta || typeof delta !== "object") {
    return next;
  }

  // 1. world_patch
  const wp = delta.world_patch;
  if (wp && typeof wp === "object") {
    if (Number.isFinite(wp.day_advance) && wp.day_advance > 0) {
      let totalDays = (next.world_state.week - 1) * 7 + (next.world_state.day - 1) + Math.floor(wp.day_advance);
      next.world_state.week = clamp(Math.floor(totalDays / 7) + 1, 1, 52);
      next.world_state.day = (totalDays % 7) + 1;
    }
    if (typeof wp.time_24h === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(wp.time_24h)) {
      next.world_state.time_24h = wp.time_24h;
    }
    if (["Aurelia", "Midtown", "Underline", "Zero District", "The Ether"].includes(wp.district)) {
      next.world_state.district = wp.district;
    }
    if (typeof wp.location_id === "string" && /^(AUR|MID|UND|ZRO|ETH|SUB-(AUR|MID|UND|ZRO|ETH))-\d{2}$/.test(wp.location_id)) {
      next.world_state.location_id = wp.location_id;
    }
    if (Array.isArray(wp.active_characters_in_scene)) {
      next.world_state.active_characters_in_scene = wp.active_characters_in_scene
        .filter((x) => typeof x === "string")
        .slice(0, 2);
    }
    if (Number.isFinite(wp.credits_delta)) {
      next.world_state.credits = Math.max(0, Math.round(next.world_state.credits + wp.credits_delta));
    }
    if (next.mc_profile.neural_link_status === "Unlinked") {
      next.world_state.neural_load = "N/A (Unlinked)";
    } else if (Number.isFinite(wp.neural_load)) {
      next.world_state.neural_load = clamp(Math.round(wp.neural_load), 0, 5);
    }
    if (typeof wp.daily_life_focus === "string" && wp.daily_life_focus.trim()) {
      next.world_state.daily_life_focus = wp.daily_life_focus.trim().slice(0, 240);
    }
    if (typeof wp.world_ticker === "string" && wp.world_ticker.trim()) {
      next.world_state.world_ticker = wp.world_ticker.trim().slice(0, 300);
    }
    if (Array.isArray(wp.add_inventory)) {
      for (const item of wp.add_inventory) appendUnique(next.world_state.inventory, item, 30);
    }
  }

  // 2. epistemic_patch
  const ep = delta.epistemic_patch;
  if (ep && typeof ep === "object") {
    if (Array.isArray(ep.add_unverified_clues)) {
      for (const c of ep.add_unverified_clues) appendUnique(next.epistemic_ledger.unverified_clues, c, 40);
    }
    if (Array.isArray(ep.add_verified_evidence)) {
      for (const ev of ep.add_verified_evidence) appendUnique(next.epistemic_ledger.verified_evidence, ev, 40);
    }
    if (Array.isArray(ep.add_irreversible_flags)) {
      for (const fl of ep.add_irreversible_flags) appendUnique(next.epistemic_ledger.irreversible_flags, fl, 30);
    }
    if (typeof ep.add_butterfly_ripple === "string" && ep.add_butterfly_ripple.trim()) {
      appendUnique(next.world_state.butterfly_ripples, ep.add_butterfly_ripple.trim().slice(0, 240), 5);
    }
  }

  // 3. investigation_patch
  const ip = delta.investigation_patch;
  if (ip && typeof ip === "object") {
    if (!next.investigation_state) {
      next.investigation_state = {
        heat_levels: { ardent: 0, bdc: 0, underworld: 0, fco: 0 },
        faction_standings: { helios_kuroda: 0, somnus_aegis: 0, the_unsynced: 0, zero_clock: 0, fco_audit: 0 },
        active_cases: [],
      };
    }
    if (ip.heat_deltas && typeof ip.heat_deltas === "object") {
      for (const k of ["ardent", "bdc", "underworld", "fco"]) {
        if (Number.isFinite(ip.heat_deltas[k])) {
          next.investigation_state.heat_levels[k] = clamp(
            Math.round((next.investigation_state.heat_levels[k] || 0) + ip.heat_deltas[k]),
            0,
            5,
          );
        }
      }
    }
    if (ip.faction_deltas && typeof ip.faction_deltas === "object") {
      for (const k of ["helios_kuroda", "somnus_aegis", "the_unsynced", "zero_clock", "fco_audit"]) {
        if (Number.isFinite(ip.faction_deltas[k])) {
          next.investigation_state.faction_standings[k] = clamp(
            Math.round((next.investigation_state.faction_standings[k] || 0) + ip.faction_deltas[k]),
            -5,
            5,
          );
        }
      }
    }
    if (ip.upsert_case && typeof ip.upsert_case === "object" && ip.upsert_case.case_id && ip.upsert_case.title) {
      const validTags = ["Physical", "Digital", "Medical", "Political"];
      const validStatus = ["open", "cross_checking", "verified", "resolved"];
      const incoming = {
        case_id: String(ip.upsert_case.case_id).trim(),
        title: String(ip.upsert_case.title).trim().slice(0, 120),
        status: validStatus.includes(ip.upsert_case.status) ? ip.upsert_case.status : "open",
        evidence_tags: Array.isArray(ip.upsert_case.evidence_tags)
          ? [...new Set(ip.upsert_case.evidence_tags.filter((t) => validTags.includes(t)))]
          : [],
        summary: String(ip.upsert_case.summary || "").trim().slice(0, 300),
      };
      const idx = next.investigation_state.active_cases.findIndex((c) => c.case_id === incoming.case_id);
      if (idx >= 0) next.investigation_state.active_cases[idx] = incoming;
      else next.investigation_state.active_cases.push(incoming);
    }
  }

  // 4. relationship_patches
  const rps = delta.relationship_patches;
  if (rps && typeof rps === "object") {
    for (const [npcId, patch] of Object.entries(rps)) {
      if (!next.relationships_5d[npcId] || !patch || typeof patch !== "object") continue;
      const rel = next.relationships_5d[npcId];
      if (patch.met_in_game === true) rel.met_in_game = true;
      if (patch.anchor_deltas && typeof patch.anchor_deltas === "object") {
        for (const k of ["T", "R", "EC", "BC", "UT"]) {
          if (Number.isFinite(patch.anchor_deltas[k])) {
            const d = clamp(patch.anchor_deltas[k], -1.0, 1.0);
            rel.anchors[k] = roundHalf(clamp((rel.anchors[k] || 0) + d, 0.0, 5.0));
          }
        }
      }
      rel.derived_5d = computeDerived5D(rel.anchors);
      rel.intimate_archive_unlocked = rel.anchors.EC >= 2.5 || rel.intimate_stage >= 3;
      if (["npc_leaning", "balanced", "mc_leaning", "contested"].includes(patch.power_balance)) {
        rel.power_balance = patch.power_balance;
      }
      if (Number.isFinite(patch.intimate_stage)) {
        rel.intimate_stage = clamp(Math.round(patch.intimate_stage), 1, 6);
      }
      if (["pre_realization", "realization_friction", "acknowledged"].includes(patch.realization_shift_state)) {
        rel.realization_shift_state = patch.realization_shift_state;
      } else if (
        next.mc_profile.gender_identity === "Male" &&
        rel.realization_shift_state === "pre_realization" &&
        rel.anchors.EC >= 2.0 &&
        rel.anchors.UT >= 2.0
      ) {
        rel.realization_shift_state = "realization_friction";
      }
      if (typeof patch.active_pronoun_pair === "string" && patch.active_pronoun_pair.trim().length >= 3) {
        rel.active_pronoun_pair = patch.active_pronoun_pair.trim().slice(0, 40);
      }
      if (typeof patch.npc_hypothesis === "string" && patch.npc_hypothesis.trim()) {
        rel.npc_hypothesis = patch.npc_hypothesis.trim().slice(0, 300);
      }
    }
  }

  return next;
}

export function suggestActMode(ledger) {
  const week = ledger?.world_state?.week || 1;
  const verified = ledger?.epistemic_ledger?.verified_evidence?.length || 0;
  const flags = ledger?.epistemic_ledger?.irreversible_flags?.length || 0;
  const maxHeat = Math.max(...Object.values(ledger?.investigation_state?.heat_levels || { a: 0 }));
  if (week >= 6 || verified >= 5 || flags >= 2) return "ACT_3";
  if (week >= 3 || verified >= 2 || maxHeat >= 3) return "ACT_2";
  return "ACT_1";
}

export function autoCompressRollingSummary(slot) {
  const msgs = slot?.messages || [];
  if (msgs.length <= 16) return;
  const old = msgs.slice(0, msgs.length - 12);
  const existing = slot.ledger.memory_layers.rolling_summary || [];
  if (old.length >= 6 && slot.ledger.memory_layers.turn_count % 12 === 0) {
    const snippet = old
      .slice(-4)
      .map((m) => `${m.role === "user" ? "MC" : "GM"}: ${String(m.text || "").replace(/\s+/g, " ").slice(0, 58)}`)
      .join(" | ")
      .slice(0, 275);
    if (snippet && !existing.includes(snippet)) {
      existing.push(snippet);
      if (existing.length > 10) existing.splice(0, existing.length - 10);
      slot.ledger.memory_layers.rolling_summary = existing;
    }
  }
}

export function buildAnonymizedDiagnostic(ledger) {
  return {
    schema_version: ledger.schema_version,
    act_mode: ledger.world_state.act_mode,
    week: ledger.world_state.week,
    day: ledger.world_state.day,
    district: ledger.world_state.district,
    location_id: ledger.world_state.location_id,
    gender_identity: ledger.mc_profile.gender_identity,
    neural_link_status: ledger.mc_profile.neural_link_status,
    turn_count: ledger.memory_layers.turn_count,
    heat_levels: ledger.investigation_state?.heat_levels || {},
    met_cast: Object.entries(ledger.relationships_5d)
      .filter(([, r]) => r.met_in_game)
      .map(([id, r]) => ({ id, anchors: r.anchors, shift: r.realization_shift_state })),
  };
}

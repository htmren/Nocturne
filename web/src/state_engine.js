/**
 * NOCTURNE (2189) — State Ledger Engine (v2.5)
 * Quản lý khởi tạo State Ledger, ánh xạ T/R/EC/BC/UT -> 5D,
 * cập nhật delta an toàn (Heat 0..5, Case Board, Credits, Unlinked lock),
 * khe mở rộng extensions (comm_link, device_peeks, love_diary),
 * và Snapshot Rollback tuyệt đối từng lượt cho Reroll / Edit / Rewind.
 */

import { USER_TRAVEL_RE, guardHardLocationTransition } from "./access_gate.js";
import { applyHeatUpdates, ensureHeatPoints } from "./heat_engine.js";
import { parsePronounPair } from "./pronoun_gender_engine.js";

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
  Aurelia: "AUR-07",
  Midtown: "MID-06",
  Underline: "UND-08",
  "Zero District": "ZRO-06",
  "The Ether": "ETH-07",
};

export const DISTRICT_START_CREDITS = {
  Aurelia: 2800,
  Midtown: 1200,
  Underline: 550,
  "Zero District": 650,
  "The Ether": 900,
};

export const PHYSICAL_DISTRICTS = ["Aurelia", "Midtown", "Underline", "Zero District"];

export const DISTRICT_CLIMATE = {
  Aurelia: {
    baseRain: 0.15,
    dryLabel: "Trời quang tầng cao",
    rainLabel: "Mưa mảnh ánh bạc",
  },
  Midtown: {
    baseRain: 0.55,
    dryLabel: "Đêm quang ven vịnh",
    rainLabel: "Mưa đêm neon",
  },
  Underline: {
    baseRain: 0.65,
    dryLabel: "Hơi ấm tầng ngầm",
    rainLabel: "Mưa axit rỉ nhẹ",
  },
  "Zero District": {
    baseRain: 0.40,
    dryLabel: "Tro bụi tĩnh lặng",
    rainLabel: "Mưa bụi lạnh",
  },
};

export const SEASON_RAIN_MOD = {
  spring: 0.05,
  summer: 0.15,
  autumn: 0.0,
  winter: -0.10,
};

const BASE_DATE_UTC = Date.UTC(2189, 2, 2); // Monday, 02/03/2189 (week 1, day 1)
const DAY_MS = 86400000;
const WEEKDAYS_FULL = ["Chủ Nhật", "Thứ 2", "Thứ 3", "Thứ 4", "Thứ 5", "Thứ 6", "Thứ 7"];
const WEEKDAYS_SHORT = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"];

export function getGameCalendar(ws, dayOffset = 0) {
  const week = Math.max(1, Number(ws?.week) || 1);
  const day = Math.max(1, Number(ws?.day) || 1);
  const totalDays = (week - 1) * 7 + (day - 1) + Math.floor(Number(dayOffset) || 0);
  const dt = new Date(BASE_DATE_UTC + totalDays * DAY_MS);
  const dd = String(dt.getUTCDate()).padStart(2, "0");
  const mm = String(dt.getUTCMonth() + 1).padStart(2, "0");
  const yyyy = dt.getUTCFullYear();
  const dow = dt.getUTCDay();
  const month = dt.getUTCMonth() + 1;

  let seasonId = "winter";
  let seasonLabel = "Mùa Đông";
  if (month >= 3 && month <= 5) {
    seasonId = "spring";
    seasonLabel = "Mùa Xuân";
  } else if (month >= 6 && month <= 8) {
    seasonId = "summer";
    seasonLabel = "Mùa Hạ";
  } else if (month >= 9 && month <= 11) {
    seasonId = "autumn";
    seasonLabel = "Mùa Thu";
  }

  return {
    dateStr: `${dd}/${mm}/${yyyy}`,
    weekdayFull: WEEKDAYS_FULL[dow],
    weekdayShort: WEEKDAYS_SHORT[dow],
    month,
    seasonId,
    seasonLabel,
  };
}

export function formatGameDate(ws, { shortWeekday = true, includeTime = true, dayOffset = 0 } = {}) {
  const cal = getGameCalendar(ws, dayOffset);
  const wk = shortWeekday ? cal.weekdayShort : cal.weekdayFull;
  const datePart = `${wk}, ${cal.dateStr}`;
  if (!includeTime) return datePart;
  const timeStr = ws?.time_24h || "19:30";
  return `${datePart} · ${timeStr}`;
}

export function normalizeDistrictName(raw) {
  const key = String(raw || "").trim().toLowerCase().replace(/\s+/g, " ");
  if (!key) return null;
  if (key === "aurelia") return "Aurelia";
  if (key === "midtown") return "Midtown";
  if (key === "underline" || key === "the underline") return "Underline";
  if (key === "zero district" || key === "zero") return "Zero District";
  if (key === "the ether" || key === "ether") return "The Ether";
  return null;
}

export function inferDistrictFromLocationId(locId) {
  const upper = String(locId || "").trim().toUpperCase();
  const m = upper.match(/^(?:SUB-)?(AUR|MID|UND|ZRO|ETH)-\d{2}$/);
  if (!m) return null;
  const prefixMap = {
    AUR: "Aurelia",
    MID: "Midtown",
    UND: "Underline",
    ZRO: "Zero District",
    ETH: "The Ether",
  };
  return prefixMap[m[1]] || null;
}

export function normalizeWeatherMode(raw) {
  const val = String(raw || "").trim().toLowerCase();
  if (!val) return null;
  if (/(rain|storm|acid_rain|acid rain|wet|drizzle|mưa|bão)/.test(val)) return "rain";
  if (/(dry|clear|sunny|calm|khô|tạnh|quang)/.test(val)) return "dry";
  return null;
}

export function rollDistrictWeather(district, seasonId, rng = Math.random) {
  const cfg = DISTRICT_CLIMATE[district];
  if (!cfg) return "dry";
  const mod = SEASON_RAIN_MOD[seasonId] ?? 0;
  const prob = clamp(cfg.baseRain + mod, 0.08, 0.88);
  return rng() < prob ? "rain" : "dry";
}

export function rollAllDistrictWeather(seasonId, rng = Math.random) {
  const out = {};
  for (const d of PHYSICAL_DISTRICTS) {
    out[d] = rollDistrictWeather(d, seasonId, rng);
  }
  return out;
}

export function ensureWeatherState(ws) {
  if (!ws || typeof ws !== "object") return ws;
  const todayCal = getGameCalendar(ws, 0);
  const tomorrowCal = getGameCalendar(ws, 1);

  if (!ws.weather || typeof ws.weather !== "object" || Array.isArray(ws.weather)) {
    ws.weather = rollAllDistrictWeather(todayCal.seasonId);
  } else {
    for (const d of PHYSICAL_DISTRICTS) {
      if (ws.weather[d] !== "dry" && ws.weather[d] !== "rain") {
        ws.weather[d] = rollDistrictWeather(d, todayCal.seasonId);
      }
    }
  }

  if (!ws.weather_forecast || typeof ws.weather_forecast !== "object" || Array.isArray(ws.weather_forecast)) {
    ws.weather_forecast = rollAllDistrictWeather(tomorrowCal.seasonId);
  } else {
    for (const d of PHYSICAL_DISTRICTS) {
      if (ws.weather_forecast[d] !== "dry" && ws.weather_forecast[d] !== "rain") {
        ws.weather_forecast[d] = rollDistrictWeather(d, tomorrowCal.seasonId);
      }
    }
  }
  return ws;
}

export function getWeatherDisplay(district, ws) {
  const canonical = normalizeDistrictName(district) || "Midtown";
  if (canonical === "The Ether" || !DISTRICT_CLIMATE[canonical]) {
    return {
      mode: "dry",
      label: "Mạng ảo ổn định",
      forecastMode: "dry",
      forecastLabel: "Không áp dụng khí tượng vật lý",
      isVirtual: true,
    };
  }
  const safeWs = ws ? ensureWeatherState({ ...ws, weather: ws.weather ? { ...ws.weather } : undefined, weather_forecast: ws.weather_forecast ? { ...ws.weather_forecast } : undefined }) : null;
  const cfg = DISTRICT_CLIMATE[canonical];
  const mode = safeWs?.weather?.[canonical] === "rain" ? "rain" : "dry";
  const forecastMode = safeWs?.weather_forecast?.[canonical] === "rain" ? "rain" : "dry";
  return {
    mode,
    label: mode === "rain" ? cfg.rainLabel : cfg.dryLabel,
    forecastMode,
    forecastLabel: forecastMode === "rain" ? cfg.rainLabel : cfg.dryLabel,
    isVirtual: false,
  };
}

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
      social_presentation:
        (mcInput.social_presentation || "").trim().slice(0, 450) ||
        "Phong thái kín đáo, dễ hòa nhập giữa nhịp đô thị 24/24.",
      age: clamp(Number(mcInput.age) || 24, 18, 99),
      pronouns_public: pronounsPublic,
      pronouns_intimate_pref: mcInput.pronouns_intimate_pref || "auto",
      residence_district: district,
      occupation: (mcInput.occupation || "").trim().slice(0, 200) || "Cư dân tự do Nocturne",
      neural_link_status: linkStatus,
      ...(String(mcInput.appearance_notes || "").trim()
        ? { appearance_notes: String(mcInput.appearance_notes).trim().slice(0, 2600) }
        : {}),
      ...(String(mcInput.identifying_marks || "").trim()
        ? { identifying_marks: String(mcInput.identifying_marks).trim().slice(0, 240) }
        : {}),
      ...(String(mcInput.personality_notes || "").trim()
        ? { personality_notes: String(mcInput.personality_notes).trim().slice(0, 1800) }
        : {}),
      ...(String(mcInput.background_notes || "").trim()
        ? { background_notes: String(mcInput.background_notes).trim().slice(0, 2000) }
        : {}),
      ...(String(mcInput.custom_tech_name || "").trim() || String(mcInput.custom_tech_desc || "").trim()
        ? {
            custom_tech: {
              name: String(mcInput.custom_tech_name || "Thiết bị tự chế").trim().slice(0, 100),
              description: String(mcInput.custom_tech_desc || "").trim().slice(0, 750),
              limitation: String(mcInput.custom_tech_limit || "").trim().slice(0, 750),
            },
          }
        : {}),
      unresolved_link: {
        category: mcInput.link_category || "System",
        manifestation:
          (mcInput.link_manifestation || "").trim().slice(0, 600) ||
          "Đôi khi thiết bị cũ cạnh bạn khựng lại đúng mốc 00:00:00 trong 1 giây.",
        player_hypothesis:
          (mcInput.link_hypothesis || "").trim().slice(0, 600) ||
          "Có thể chỉ là lỗi nhiễu hạ tầng cục bộ.",
      },
    },
    world_state: {
      act_mode: "ACT_1",
      week: 1,
      day: 1,
      time_24h: "08:30",
      district: district === "The Ether" && linkStatus === "Unlinked" ? "Midtown" : district,
      location_id:
        district === "The Ether" && linkStatus === "Unlinked"
          ? "MID-06"
          : DISTRICT_START_LOCATION[district] || "MID-06",
      unlocked_locations: [],
      weather: rollAllDistrictWeather(getGameCalendar({ week: 1, day: 1 }, 0).seasonId),
      weather_forecast: rollAllDistrictWeather(getGameCalendar({ week: 1, day: 1 }, 1).seasonId),
      active_characters_in_scene: [],
      credits: DISTRICT_START_CREDITS[district] ?? 900,
      neural_load: linkStatus === "Unlinked" ? "N/A (Unlinked)" : 1,
      inventory: [
        linkStatus === "Unlinked" ? "Thẻ căn cước vật lý NSAT" : "Thẻ định danh & ví Credits liên kết",
        "Sổ tay nhỏ không mã vạch",
      ],
      active_side_gigs: [],
      completed_side_gigs: [],
      daily_life_focus: "Khởi đầu ngày đầu tiên tại khu vực sinh sống",
      world_consequence_vector: "Open / Emergent (Slice-of-Life Baseline)",
      world_ticker:
        "Ardent Corp công bố lịch nâng cấp hạ tầng mạng quý mới; một vài cư dân Midtown than mất ngủ nhẹ.",
      butterfly_ripples: [],
    },
    epistemic_ledger: {
      verified_evidence: [],
      unverified_clues: [],
      irreversible_flags: [],
    },
    relationships_5d: relationships5d,
    memory_layers: {
      turn_count: 0,
      rolling_summary: [],
      episodic_summaries: [],
      pinned_notes: [],
      last_summary_turn: 0,
      last_export_turn: 0,
      last_ooc_audit_turn: 0,
    },
    investigation_state: {
      heat_points: {
        ardent: 0,
        bdc: 0,
        underworld: 0,
        fco: 0,
      },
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
      active_cases: [],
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
    visitedLocations: [ledger.world_state.location_id],
    tickerArchive: [
      {
        time: formatGameDate(ledger.world_state, { shortWeekday: true, includeTime: true }),
        text: ledger.world_state.world_ticker,
      },
    ],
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

export function ensureMemoryLayers(ledger) {
  if (!ledger || typeof ledger !== "object") return null;
  if (!ledger.memory_layers || typeof ledger.memory_layers !== "object") {
    ledger.memory_layers = {};
  }
  const ml = ledger.memory_layers;
  if (!Number.isFinite(ml.turn_count)) ml.turn_count = 0;
  if (!Array.isArray(ml.rolling_summary)) ml.rolling_summary = [];
  if (!Array.isArray(ml.episodic_summaries)) ml.episodic_summaries = [];
  if (!Array.isArray(ml.pinned_notes)) ml.pinned_notes = [];
  if (!Number.isFinite(ml.last_summary_turn)) ml.last_summary_turn = 0;
  if (!Number.isFinite(ml.last_export_turn)) ml.last_export_turn = 0;
  if (!Number.isFinite(ml.last_ooc_audit_turn)) ml.last_ooc_audit_turn = 0;
  return ml;
}

const TIME_SKIP_RE =
  /(ngủ|chợp mắt|nghỉ qua đêm|đến tối|tới tối|đến đêm|tới đêm|đến chiều|tới chiều|đến sáng|tới sáng|hôm sau|ngày mai|chờ tới|đợi tới|chờ đến|đợi đến|tua thời gian|vài tiếng|mấy tiếng|cả ngày|buổi tối|khuya|sleep|nap|wait until|skip time)/i;

function parseTimeToMinutes(str = "08:30") {
  const m = String(str || "").match(/^([01]\d|2[0-3]):([0-5]\d)$/);
  if (!m) return null;
  return Number(m[1]) * 60 + Number(m[2]);
}

function formatMinutesToTime(totalMin) {
  const wrapped = ((Math.round(totalMin) % 1440) + 1440) % 1440;
  const hh = String(Math.floor(wrapped / 60)).padStart(2, "0");
  const mm = String(wrapped % 60).padStart(2, "0");
  return `${hh}:${mm}`;
}

function guardTimeTransition(
  prevTime24h,
  nextTime24h,
  { dayAdvance = 0, locationChanged = false, districtChanged = false, userText = "" } = {},
) {
  if (dayAdvance >= 1) return nextTime24h;
  const prevMin = parseTimeToMinutes(prevTime24h);
  const nextMin = parseTimeToMinutes(nextTime24h);
  if (prevMin === null || nextMin === null) return prevTime24h;
  const diff = nextMin - prevMin;
  if (diff < -5) return prevTime24h;
  if (diff > 240 && !TIME_SKIP_RE.test(String(userText || ""))) {
    const cap = districtChanged ? 90 : locationChanged ? 60 : 45;
    return formatMinutesToTime(prevMin + cap);
  }
  return nextTime24h;
}

export function applyLedgerDelta(prevLedger, delta, options = {}) {
  const next = deepClone(prevLedger);
  next.session_meta.updated_at = new Date().toISOString();
  const ml = ensureMemoryLayers(next);
  ml.turn_count += 1;
  ensureWeatherState(next.world_state);

  if (!next.investigation_state || typeof next.investigation_state !== "object") {
    next.investigation_state = {
      heat_points: { ardent: 0, bdc: 0, underworld: 0, fco: 0 },
      heat_levels: { ardent: 0, bdc: 0, underworld: 0, fco: 0 },
      faction_standings: { helios_kuroda: 0, somnus_aegis: 0, the_unsynced: 0, zero_clock: 0, fco_audit: 0 },
      active_cases: [],
    };
  }
  ensureHeatPoints(next.investigation_state);

  if (!delta || typeof delta !== "object") {
    return next;
  }

  const memNoteRaw = typeof delta.memory_note === "string"
    ? delta.memory_note
    : typeof delta.world_patch?.memory_note === "string"
      ? delta.world_patch.memory_note
      : "";
  if (memNoteRaw && memNoteRaw.trim()) {
    appendUnique(ml.rolling_summary, memNoteRaw.trim().slice(0, 180), 25);
    ml._hasSemanticNoteThisTurn = true;
  } else if (ml._hasSemanticNoteThisTurn) {
    delete ml._hasSemanticNoteThisTurn;
  }

  // 1. world_patch
  let dayAdv = 0;
  const prevLocId = String(prevLedger?.world_state?.location_id || "").toUpperCase();
  const prevDistrict = prevLedger?.world_state?.district || "Midtown";
  const prevTime24h = prevLedger?.world_state?.time_24h || "08:30";
  const wp = delta.world_patch;
  if (wp && typeof wp === "object") {
    if (Number.isFinite(wp.day_advance) && wp.day_advance > 0) {
      dayAdv = clamp(Math.floor(wp.day_advance), 0, 7);
      const prevForecast = { ...(next.world_state.weather_forecast || {}) };
      let totalDays = (next.world_state.week - 1) * 7 + (next.world_state.day - 1) + dayAdv;
      next.world_state.week = clamp(Math.floor(totalDays / 7) + 1, 1, 52);
      next.world_state.day = (totalDays % 7) + 1;

      const newTodayCal = getGameCalendar(next.world_state, 0);
      const newTomorrowCal = getGameCalendar(next.world_state, 1);
      if (dayAdv === 1) {
        const adopted = {};
        for (const d of PHYSICAL_DISTRICTS) {
          const fc = prevForecast[d] === "rain" ? "rain" : "dry";
          // 88% khớp dự báo hôm qua, 12% sai lệch nhẹ tự nhiên
          adopted[d] = Math.random() < 0.88 ? fc : (fc === "rain" ? "dry" : "rain");
        }
        next.world_state.weather = adopted;
      } else {
        next.world_state.weather = rollAllDistrictWeather(newTodayCal.seasonId);
      }
      next.world_state.weather_forecast = rollAllDistrictWeather(newTomorrowCal.seasonId);
    }

    if (Array.isArray(wp.unlock_locations)) {
      if (!Array.isArray(next.world_state.unlocked_locations)) {
        next.world_state.unlocked_locations = [];
      }
      for (const rawId of wp.unlock_locations) {
        if (typeof rawId !== "string") continue;
        const cleanUnlock = rawId.trim().toUpperCase();
        if (/^(AUR|MID|UND|ZRO|ETH|SUB-(AUR|MID|UND|ZRO|ETH))-\d{2}$/.test(cleanUnlock)) {
          appendUnique(next.world_state.unlocked_locations, cleanUnlock, 20);
        }
      }
    }

    const normalizedDistrict = normalizeDistrictName(wp.district);
    let updatedLocDistrict = null;
    if (typeof wp.location_id === "string") {
      const cleanLoc = wp.location_id.trim().toUpperCase();
      if (/^(AUR|MID|UND|ZRO|ETH|SUB-(AUR|MID|UND|ZRO|ETH))-\d{2}$/.test(cleanLoc)) {
        const guarded = guardHardLocationTransition(prevLedger, cleanLoc, delta, options);
        const finalLoc = guarded.locationId || cleanLoc;
        next.world_state.location_id = finalLoc;
        updatedLocDistrict = inferDistrictFromLocationId(finalLoc);
      }
    }
    if (updatedLocDistrict) {
      next.world_state.district = updatedLocDistrict;
    } else if (normalizedDistrict) {
      const userText = String(options?.userText || "").trim();
      const hasCompanion = (
        Array.isArray(wp.active_characters_in_scene)
          ? wp.active_characters_in_scene
          : next.world_state.active_characters_in_scene || []
      ).some((id) => CORE_CAST.some((c) => c.id === id));
      const hasUnlockThisTurn = Array.isArray(wp.unlock_locations) && wp.unlock_locations.length > 0;
      const allowDistrictSwitch =
        normalizedDistrict === prevDistrict ||
        !userText ||
        hasCompanion ||
        hasUnlockThisTurn ||
        USER_TRAVEL_RE.test(userText);
      if (allowDistrictSwitch) {
        next.world_state.district = normalizedDistrict;
      }
    }

    if (typeof wp.time_24h === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(wp.time_24h)) {
      const finalLocId = String(next.world_state.location_id || "").toUpperCase();
      const finalDistrict = next.world_state.district || prevDistrict;
      next.world_state.time_24h = guardTimeTransition(prevTime24h, wp.time_24h, {
        dayAdvance: dayAdv,
        locationChanged: finalLocId !== prevLocId,
        districtChanged: finalDistrict !== prevDistrict,
        userText: options?.userText || "",
      });
    }

    const nextWeatherMode = normalizeWeatherMode(wp.weather);
    if (nextWeatherMode && PHYSICAL_DISTRICTS.includes(next.world_state.district)) {
      next.world_state.weather[next.world_state.district] = nextWeatherMode;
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

  // 3. investigation_patch (Heat always runs even if ip is omitted so passive daily cooldown triggers)
  const ip = delta.investigation_patch && typeof delta.investigation_patch === "object" ? delta.investigation_patch : null;
  applyHeatUpdates(next.investigation_state, ip, {
    dayAdvance: dayAdv,
    mcProfile: next.mc_profile,
    district: next.world_state.district,
  });
  if (ip) {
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
        const nextPair = patch.active_pronoun_pair.trim().slice(0, 40);
        const pubTarget = parsePronounPair(next.mc_profile?.pronouns_public || "tôi - cậu").target.toLowerCase();
        const intPrefRaw = String(next.mc_profile?.pronouns_intimate_pref || "auto").toLowerCase();
        const mcAllowsCo = pubTarget === "cô" || /(?:^|[-–\s])cô(?:$|\s)/.test(intPrefRaw);
        const incomingTarget = parsePronounPair(nextPair).target.toLowerCase();
        const isFemaleDrift = !mcAllowsCo && /^(cô|cô ấy|nàng)$/.test(incomingTarget);
        if (!isFemaleDrift) {
          rel.active_pronoun_pair = nextPair;
        }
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
  const ml = ensureMemoryLayers(slot.ledger);
  if (!ml) return;
  if (ml._hasSemanticNoteThisTurn) {
    delete ml._hasSemanticNoteThisTurn;
    return;
  }
  const old = msgs.slice(0, msgs.length - 12);
  const existing = ml.rolling_summary;
  if (old.length >= 6 && ml.turn_count % 12 === 0) {
    const snippet = old
      .slice(-4)
      .map((m) => `${m.role === "user" ? "MC" : "GM"}: ${String(m.text || "").replace(/\s+/g, " ").slice(0, 58)}`)
      .join(" | ")
      .slice(0, 275);
    if (snippet && !existing.includes(snippet)) {
      existing.push(snippet);
      if (existing.length > 25) existing.splice(0, existing.length - 25);
      ml.rolling_summary = existing;
    }
  }
}

export function pruneOldLedgerSnapshots(slot, keepLast = 20) {
  const msgs = slot?.messages;
  if (!Array.isArray(msgs) || msgs.length <= keepLast) return 0;
  const cutoff = msgs.length - keepLast;
  let pruned = 0;
  for (let i = 0; i < cutoff; i += 1) {
    if (msgs[i] && Object.prototype.hasOwnProperty.call(msgs[i], "ledgerSnapshot")) {
      delete msgs[i].ledgerSnapshot;
      pruned += 1;
    }
  }
  return pruned;
}

export function capAdvisorMessages(list, maxLen = 60) {
  if (!Array.isArray(list) || list.length <= maxLen) return 0;
  const removed = list.length - maxLen;
  list.splice(0, removed);
  return removed;
}

export function ensureCommLink(ledger) {
  if (!ledger || typeof ledger !== "object") return [];
  if (!ledger.extensions || typeof ledger.extensions !== "object") {
    ledger.extensions = {};
  }
  if (!Array.isArray(ledger.extensions.comm_link)) {
    ledger.extensions.comm_link = [];
  }
  return ledger.extensions.comm_link;
}

export function advanceGameMinutes(ws, minutes) {
  if (!ws || typeof ws !== "object") return ws;
  const addMin = Math.max(0, Math.round(Number(minutes) || 0));
  if (!addMin) return ws;
  ensureWeatherState(ws);

  const match = String(ws.time_24h || "08:30").match(/^(\d{1,2}):(\d{2})$/);
  const curH = match ? clamp(Number(match[1]), 0, 23) : 8;
  const curM = match ? clamp(Number(match[2]), 0, 59) : 30;
  const totalMin = curH * 60 + curM + addMin;
  const dayAdv = Math.floor(totalMin / 1440);
  const remMin = totalMin % 1440;
  const nextH = String(Math.floor(remMin / 60)).padStart(2, "0");
  const nextM = String(remMin % 60).padStart(2, "0");
  ws.time_24h = `${nextH}:${nextM}`;

  if (dayAdv > 0) {
    const prevForecast = { ...(ws.weather_forecast || {}) };
    const totalDays = (Math.max(1, Number(ws.week) || 1) - 1) * 7 + (Math.max(1, Number(ws.day) || 1) - 1) + dayAdv;
    ws.week = clamp(Math.floor(totalDays / 7) + 1, 1, 52);
    ws.day = (totalDays % 7) + 1;

    const newTodayCal = getGameCalendar(ws, 0);
    const newTomorrowCal = getGameCalendar(ws, 1);
    if (dayAdv === 1) {
      const adopted = {};
      for (const d of PHYSICAL_DISTRICTS) {
        const fc = prevForecast[d] === "rain" ? "rain" : "dry";
        adopted[d] = Math.random() < 0.88 ? fc : (fc === "rain" ? "dry" : "rain");
      }
      ws.weather = adopted;
    } else {
      ws.weather = rollAllDistrictWeather(newTodayCal.seasonId);
    }
    ws.weather_forecast = rollAllDistrictWeather(newTomorrowCal.seasonId);
  }
  return ws;
}

export function appendCallRecord(ledger, record, maxRecords = 15) {
  if (!ledger || !record || typeof record !== "object") return null;
  const list = ensureCommLink(ledger);
  const ml = ensureMemoryLayers(ledger);

  const cleanStr = (s, maxLen) => String(s || "").replace(/\s+/g, " ").trim().slice(0, maxLen);
  const transcript = Array.isArray(record.transcript)
    ? record.transcript
        .filter((t) => t && t.role !== "sys" && typeof t.text === "string" && t.text.trim())
        .slice(-20)
        .map((t) => ({
          role: t.role === "user" ? "user" : "npc",
          text: cleanStr(t.text, 240),
        }))
    : [];

  const normalized = {
    id: cleanStr(record.id || `CALL-${Date.now()}`, 64),
    npc_id: cleanStr(record.npc_id || "", 64),
    npc_name: cleanStr(record.npc_name || "Không rõ", 80),
    started_at: cleanStr(record.started_at || ledger.world_state?.time_24h || "08:30", 40),
    duration_sec: Math.max(0, Math.round(Number(record.duration_sec) || 0)),
    status: ["connected", "missed", "cancelled", "error"].includes(record.status) ? record.status : "connected",
    summary: cleanStr(record.summary || "", 220),
    transcript,
  };

  list.unshift(normalized);
  if (list.length > maxRecords) {
    list.length = maxRecords;
  }

  if (ml && (normalized.status === "connected" || normalized.summary)) {
    const label = normalized.summary
      || (normalized.status === "missed" ? "Không nhấc máy." : "Đã trao đổi ngắn qua Comm-Link.");
    appendUnique(
      ml.rolling_summary,
      `[Cuộc gọi với ${normalized.npc_name} lúc ${normalized.started_at}] ${label}`.slice(0, 180),
      25,
    );
  }
  return normalized;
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

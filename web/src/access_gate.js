/**
 * NOCTURNE (2189) — Context-Aware Access Gate & Fog-of-Discovery Engine
 * - Not just "block everywhere": grants smooth access when MC holds the right
 *   residence/occupation, Neural Link, inventory pass/invitation, companion escort,
 *   earned clue/unlock flag, or act progression.
 * - Keeps hidden locations off the civilian Map until discovered/shared.
 * - Feeds exact Atlas access rules to GM and enforces hard physical/act invariants
 *   in applyLedgerDelta without breaking valid roleplay routes or infiltrations.
 */

import { parseAtlasLocations } from "./nocpack_loader.js";

const NPC_NAMES = {
  "NPC-CORE-ADRIAN-VOSS": "Adrian Voss",
  "NPC-CORE-KAEL": "Kael",
  "NPC-CORE-LUCIEN-ARDENT": "Lucien Ardent",
  "NPC-CORE-VINCENT-HALE": "Vincent Hale",
  "NPC-CORE-SOREN-VALE": "Soren Vale",
};

const LOC_ID_RE = /\b((?:AUR|MID|UND|ZRO|ETH|SUB-(?:AUR|MID|UND|ZRO|ETH))-\d{2})\b/gi;
const VALID_LOC_ID_RE = /^(AUR|MID|UND|ZRO|ETH|SUB-(AUR|MID|UND|ZRO|ETH))-\d{2}$/;

const ACT_RANK = { ACT_1: 1, ACT_2: 2, ACT_3: 3 };

/**
 * Location-level access rules aligned 1:1 with 00_Atlas_40_Locations_Index.md.
 */
export const LOCATION_ACCESS_RULES = {
  // === HIDDEN / FOG-OF-DISCOVERY ===
  "ETH-01": {
    tier: "locked",
    hiddenByDefault: true,
    minAct: "ACT_3",
    fallbackLoc: "ETH-04",
    companionUnlock: ["NPC-CORE-SOREN-VALE"],
    inventoryKeywords: ["chìa khóa lõi eve", "mã lõi eve", "lệnh lõi eve", "eve core"],
    gateNote: "Lõi mạng lưới EVE khóa tuyệt đối sau tường lửa ETH-04 (chỉ mở ở Hồi III khi đủ chứng cứ).",
  },
  "ETH-02": {
    tier: "hidden",
    hiddenByDefault: true,
    companionUnlock: ["NPC-CORE-SOREN-VALE"],
    trustUnlock: { npcId: "NPC-CORE-SOREN-VALE", minT: 2.0 },
    inventoryKeywords: ["tọa độ eth-02", "mã định tuyến soren", "thẻ eth-02"],
    gateNote: "Phân vùng ẩn riêng của Soren Vale — không có trên bản đồ công khai; chỉ vào khi Soren dẫn lối hoặc tiết lộ tọa độ.",
  },
  "UND-01": {
    tier: "hidden",
    hiddenByDefault: true,
    companionUnlock: ["NPC-CORE-KAEL"],
    metUnlock: "NPC-CORE-KAEL",
    inventoryKeywords: ["nhịp gõ", "giấy giới thiệu kael", "địa chỉ xưởng kael", "thẻ und-01"],
    gateNote: "Xưởng không biển hiệu của Kael — cần người quen tại UND-02 giới thiệu, nhịp gõ cửa, hoặc đi cùng Kael.",
  },
  "UND-05": {
    tier: "hidden",
    hiddenByDefault: true,
    companionUnlock: ["NPC-CORE-KAEL", "NPC-CORE-ADRIAN-VOSS"],
    inventoryKeywords: ["sơ đồ sector-4", "bản đồ hầm", "bản vẽ hầm", "und-05", "sector-4"],
    gateNote: "Trạm chuyển tiếp bỏ hoang Sector-4 ẩn sau hầm bảo trì ngập nước — cần sơ đồ từ MID-03 hoặc người dẫn lối.",
  },
  "ZRO-01": {
    tier: "locked",
    hiddenByDefault: true,
    minAct: "ACT_2",
    fallbackLoc: "ZRO-02",
    inventoryKeywords: ["bản vẽ 2179", "hồ sơ 2179", "chìa khóa zro-01", "sơ đồ tháp 2179"],
    gateNote: "Hố sập tháp lưu trữ 2179 nằm sâu trong vùng phong tỏa (chỉ mở từ Hồi II–III khi có bản vẽ từ AUR-06/MID-03).",
  },
  "ZRO-04": {
    tier: "hidden",
    hiddenByDefault: true,
    fallbackLoc: "ZRO-02",
    companionUnlock: ["NPC-CORE-ADRIAN-VOSS", "NPC-CORE-KAEL", "NPC-CORE-LUCIEN-ARDENT"],
    inventoryKeywords: ["thẻ vượt rào", "giấy phép zro", "sơ đồ vùng cấm", "bản đồ zro-04"],
    gateNote: "Cánh đồng cỏ phát quang nằm BÊN TRONG hàng rào phong tỏa ZRO-02 (có drone quét nhiệt mỗi 40 phút) — cấm vào kể cả với cư dân vùng đệm.",
  },
  "ZRO-03": {
    tier: "hidden",
    hiddenByDefault: true,
    originVisible: ["Zero District"],
    residenceUnlock: ["Zero District"],
    companionUnlock: ["NPC-CORE-KAEL", "NPC-CORE-ADRIAN-VOSS"],
    inventoryKeywords: ["bản đồ bến gió", "xuồng", "thuyền", "zro-03", "vé xuồng"],
    gateNote: "Bến tàu gió bỏ hoang ngoài tầm sóng EVE — cần biết đường mòn ven biển từ vùng đệm ZRO-06 hoặc đi cùng người dẫn đường.",
  },
  "ZRO-05": {
    tier: "hidden",
    hiddenByDefault: true,
    originVisible: ["Zero District"],
    tideRestricted: true,
    companionUnlock: ["NPC-CORE-KAEL", "NPC-CORE-ADRIAN-VOSS"],
    inventoryKeywords: ["xuồng", "thuyền", "bản đồ đảo đá", "zro-05"],
    gateNote: "Tàn tích trạm biến áp nằm ngoài đảo đá — chỉ qua được lúc triều rút (03:00–07:00 hoặc 15:00–19:00) hoặc bằng xuồng nhỏ.",
  },
  "ZRO-07": {
    tier: "hidden",
    hiddenByDefault: true,
    originVisible: ["Zero District"],
    companionUnlock: ["NPC-CORE-ADRIAN-VOSS", "NPC-CORE-KAEL", "NPC-CORE-LUCIEN-ARDENT", "NPC-CORE-VINCENT-HALE"],
    inventoryKeywords: ["đèn pin", "sơ đồ hải đăng", "zro-07"],
    gateNote: "Ngọn hải đăng tắt sóng nằm trên dốc đá rìa Tây Nam (nhìn sang vùng cấm ZRO-04) — đường tối, cần đèn pin hoặc người đi cùng.",
  },
  "ZRO-06": {
    tier: "buffer",
    residenceUnlock: ["Zero District"],
    inventoryKeywords: ["vé xuồng", "xuồng", "thuyền", "thẻ sinh thái", "giấy phép vùng đệm"],
    gateNote: "Vùng đệm hợp pháp duy nhất ở NGOÀI rào phong tỏa (06:00–20:00) — người từ đất liền phải thuê xuồng rìa vịnh (80–150 Cr).",
  },
  "AUR-08": {
    tier: "hidden",
    hiddenByDefault: true,
    companionUnlock: ["NPC-CORE-LUCIEN-ARDENT"],
    occupationKeywords: ["kỹ thuật", "bảo trì", "kỹ sư", "khí quyển", "cáp treo", "trụ khiên"],
    inventoryKeywords: ["thẻ kỹ thuật", "thẻ bảo trì", "mã aur-08", "lệnh bảo trì"],
    gateNote: "Trạm cáp bảo trì hạn chế (06:00–18:00, đêm niêm phong) — cần thẻ kỹ thuật, lệnh bảo trì hoặc đi cùng Lucien.",
  },

  // === RESTRICTED (VISIBLE AS "Cần thẻ" / "Tới cổng") ===
  "AUR-01": {
    tier: "restricted",
    companionUnlock: ["NPC-CORE-LUCIEN-ARDENT"],
    inventoryKeywords: ["thư mời ardent", "thẻ ardent", "vé triển lãm", "giấy mời aur-01", "ủy quyền ardent", "thẻ sinh trắc"],
    occupationKeywords: ["ardent", "chiến lược", "điều phối công nghệ", "phân tích doanh nghiệp"],
    gateNote: "Sảnh Tháp Kính Ardent cần thư mời hoặc thông hành; tầng cao phải có hẹn sinh trắc hoặc Lucien bảo lãnh.",
  },
  "AUR-02": {
    tier: "restricted",
    companionUnlock: ["NPC-CORE-LUCIEN-ARDENT", "NPC-CORE-ADRIAN-VOSS"],
    inventoryKeywords: ["giấy triệu tập", "thẻ ncc", "thẻ fco", "ủy quyền nsat", "lệnh công vụ", "giấy thông hành"],
    occupationKeywords: ["ncc", "fco", "nsat", "công chức", "luật sư", "thanh tra", "chính quyền"],
    gateNote: "Đại Sảnh Hiến Chương yêu cầu giấy thông hành; phòng mật NCC/FCO bắt buộc có giấy triệu tập hoặc công vụ.",
  },
  "AUR-07": {
    tier: "restricted",
    residenceUnlock: ["Aurelia"],
    companionUnlock: ["NPC-CORE-LUCIEN-ARDENT"],
    inventoryKeywords: ["thẻ bậc a", "thẻ cư trú aurelia", "khách bảo lãnh", "thư mời tư dinh"],
    gateNote: "Khu biệt thự kính tầng mây chỉ cho cư dân bậc A hoặc khách có người bảo lãnh.",
  },
  "MID-01": {
    tier: "restricted",
    companionUnlock: ["NPC-CORE-ADRIAN-VOSS"],
    inventoryKeywords: ["giấy mời bdc", "thẻ bdc", "thẻ điều tra", "lệnh triệu tập", "ủy quyền bdc"],
    occupationKeywords: ["bdc", "điều tra", "an ninh", "nsat", "lưu trữ viên"],
    gateNote: "Tầng trệt BDC HQ công khai (quét sinh trắc); tầng điều tra cần giấy mời, thẻ BDC hoặc Adrian đi cùng.",
  },
  "MID-02": {
    tier: "restricted",
    companionUnlock: ["NPC-CORE-VINCENT-HALE"],
    inventoryKeywords: ["lịch hẹn hale", "phiếu khám", "giấy hẹn trị liệu", "thẻ y tế", "thẻ viện hale"],
    occupationKeywords: ["bác sĩ", "y tế", "thần kinh", "điều dưỡng", "nghiên cứu viên", "dược"],
    gateNote: "Sảnh Viện Hale mở công khai; phòng trị liệu và kho hồ sơ cần lịch hẹn, thẻ y tế hoặc Vincent cho phép.",
  },
  "MID-03": {
    tier: "restricted",
    companionUnlock: ["NPC-CORE-ADRIAN-VOSS"],
    inventoryKeywords: ["thẻ nhân sự", "thẻ kho lưu trữ", "giấy phép lưu trữ", "ủy quyền mid-03", "thẻ thủ thư"],
    occupationKeywords: ["lưu trữ", "phục chế", "thủ thư", "bdc", "nhà báo", "học giả"],
    gateNote: "Tầng 1–2 Kho Lưu Trữ công khai; hầm B1–B3 bắt buộc có thẻ nhân sự hoặc giấy phép truy xuất.",
  },
  "ETH-04": {
    tier: "restricted",
    companionUnlock: ["NPC-CORE-SOREN-VALE", "NPC-CORE-VINCENT-HALE", "NPC-CORE-ADRIAN-VOSS"],
    inventoryKeywords: ["mã nghiên cứu", "ủy quyền y khoa", "thẻ bdc", "quyền truy cập eth-04", "mã dữ liệu"],
    occupationKeywords: ["nghiên cứu", "dữ liệu", "kỹ sư", "bdc", "bác sĩ", "thư viện", "học giả"],
    gateNote: "Hành lang dữ liệu tầng trung cần mã nghiên cứu, ủy quyền y khoa hoặc quyền BDC (bảo trì 03:00–03:15).",
  },
  "ETH-05": {
    tier: "restricted",
    linkUnlock: ["Modified"],
    companionUnlock: ["NPC-CORE-KAEL", "NPC-CORE-SOREN-VALE"],
    inventoryKeywords: ["mã mời", "khóa định tuyến", "mã eth-05", "token chợ xám"],
    gateNote: "Chợ dữ liệu xám ẩn đòi hỏi mã mời, chip Modified, đường hầm mã hóa hoặc Kael/Soren dẫn đường.",
  },
  "ETH-06": {
    tier: "restricted",
    companionUnlock: ["NPC-CORE-SOREN-VALE", "NPC-CORE-ADRIAN-VOSS", "NPC-CORE-LUCIEN-ARDENT"],
    inventoryKeywords: ["quyền nsat", "thẻ bdc", "lệnh thẩm định", "ủy quyền echo"],
    occupationKeywords: ["nsat", "bdc", "echo", "kiểm duyệt", "xác minh"],
    gateNote: "Sảnh xác minh ECHO mở công khai; kho lệnh thẩm định cần quyền NSAT/BDC.",
  },
  "ZRO-02": {
    tier: "restricted",
    companionUnlock: ["NPC-CORE-ADRIAN-VOSS", "NPC-CORE-KAEL"],
    inventoryKeywords: ["giấy phép vùng đệm", "thẻ vượt rào", "lệnh tuần tra", "thẻ sinh thái"],
    gateNote: "Mép ngoài vành đai ZRO-02 công khai; vượt rào vào vùng cấm trái phép có drone quét nhiệt mỗi 40 phút.",
  },
};

function normalizeText(val) {
  return String(val || "").toLowerCase().trim();
}

function findInventoryMatch(inventory = [], keywords = []) {
  if (!Array.isArray(inventory) || !Array.isArray(keywords) || !keywords.length) return "";
  for (const item of inventory) {
    const low = normalizeText(item);
    for (const kw of keywords) {
      if (low.includes(normalizeText(kw))) return String(item).trim();
    }
  }
  return "";
}

function findOccupationMatch(mcProfile = {}, keywords = []) {
  if (!Array.isArray(keywords) || !keywords.length) return "";
  const haystack = `${mcProfile.occupation || ""} ${mcProfile.background_notes || ""}`.toLowerCase();
  for (const kw of keywords) {
    if (haystack.includes(normalizeText(kw))) return kw;
  }
  return "";
}

function findCompanionMatch(ledger = {}, allowedIds = []) {
  if (!Array.isArray(allowedIds) || !allowedIds.length) return "";
  const active = Array.isArray(ledger?.world_state?.active_characters_in_scene)
    ? ledger.world_state.active_characters_in_scene
    : [];
  for (const id of allowedIds) {
    if (active.includes(id)) return NPC_NAMES[id] || id;
  }
  return "";
}

function hasClueMentioning(ledger = {}, locId = "") {
  const upper = String(locId || "").toUpperCase();
  if (!upper) return false;
  const ep = ledger?.epistemic_ledger || {};
  const texts = [
    ...(Array.isArray(ep.verified_evidence) ? ep.verified_evidence : []),
    ...(Array.isArray(ep.unverified_clues) ? ep.unverified_clues : []),
    ...(Array.isArray(ledger?.memory_layers?.pinned_notes) ? ledger.memory_layers.pinned_notes : []),
  ];
  return texts.some((t) => String(t || "").toUpperCase().includes(upper));
}

function getHourFromTime(timeStr = "08:30") {
  const m = String(timeStr || "08:30").match(/^(\d{1,2}):(\d{2})$/);
  return m ? Number(m[1]) : 8;
}

function hasAureliaPass(inventory = []) {
  return Boolean(
    findInventoryMatch(inventory, [
      "thông hành",
      "vé lên aurelia",
      "thẻ bậc a",
      "thư mời ardent",
      "giấy triệu tập",
      "thẻ cư trú aurelia",
      "khách bảo lãnh",
      "thẻ bdc",
      "ủy quyền nsat",
    ]),
  );
}

function hasOpticalEtherPass(inventory = []) {
  return Boolean(
    findInventoryMatch(inventory, [
      "vé buồng quang",
      "pass mid-10",
      "mũ quang học",
      "vòng quang học",
      "mã mid-10",
      "thẻ optical",
      "buồng quang",
    ]),
  );
}

export function getUnlockedHiddenLocations(ledger = {}, slot = null) {
  const unlocked = new Set();
  const ws = ledger?.world_state || {};
  const explicit = Array.isArray(ws.unlocked_locations) ? ws.unlocked_locations : [];
  for (const id of explicit) unlocked.add(String(id).toUpperCase());

  const visited = Array.isArray(slot?.visitedLocations) ? slot.visitedLocations : [];
  for (const id of visited) unlocked.add(String(id).toUpperCase());

  const actMode = ws.act_mode || "ACT_1";
  const curRank = ACT_RANK[actMode] || 1;
  const inventory = Array.isArray(ws.inventory) ? ws.inventory : [];
  const mc = ledger?.mc_profile || {};
  const rels = ledger?.relationships_5d || {};

  for (const [locId, rule] of Object.entries(LOCATION_ACCESS_RULES)) {
    if (!rule.hiddenByDefault) continue;
    const minRank = rule.minAct ? ACT_RANK[rule.minAct] || 1 : 1;
    if (curRank < minRank && rule.tier === "locked") {
      continue;
    }
    if (findCompanionMatch(ledger, rule.companionUnlock)) {
      unlocked.add(locId);
      continue;
    }
    if (rule.metUnlock && rels[rule.metUnlock]?.met_in_game) {
      unlocked.add(locId);
      continue;
    }
    if (rule.trustUnlock && (Number(rels[rule.trustUnlock.npcId]?.anchors?.T) || 0) >= rule.trustUnlock.minT) {
      unlocked.add(locId);
      continue;
    }
    if (hasClueMentioning(ledger, locId)) {
      unlocked.add(locId);
      continue;
    }
    if (findInventoryMatch(inventory, rule.inventoryKeywords)) {
      unlocked.add(locId);
      continue;
    }
    if (findOccupationMatch(mc, rule.occupationKeywords)) {
      unlocked.add(locId);
      continue;
    }
  }
  return unlocked;
}

export function isLocationVisibleOnMap(locId, ledger = {}, slot = null) {
  const clean = String(locId || "").trim().toUpperCase();
  const rule = LOCATION_ACCESS_RULES[clean];
  if (!rule || !rule.hiddenByDefault) return true;
  if (Array.isArray(rule.originVisible) && rule.originVisible.includes(ledger?.mc_profile?.residence_district)) {
    return true;
  }
  return getUnlockedHiddenLocations(ledger, slot).has(clean);
}

function getOriginClearanceLabel(originDistrict = "Midtown") {
  if (originDistrict === "Aurelia") return "TIER-A (Miễn giới nghiêm Aurelia 23:00; vẫn khóa tầng lõi AUR-01/02/08)";
  if (originDistrict === "Zero District") return "TEMP-0 (Sống tại vùng đệm ZRO-06 ngoài rào; cấm vượt rào ZRO-01/04; hạn chế lên Aurelia)";
  if (originDistrict === "Underline") return "CIV-3 (Quen mặt tầng ngầm công khai; chốt MID-07 soi gắt 21:00–05:00)";
  if (originDistrict === "The Ether") return "CIV-2 / VIRTUAL (Mở ETH-03/07 & nhà vật lý MID-06; vẫn khóa ETH-01/02/04/05/06)";
  return "CIV-2 / METRO (Công khai Midtown & Underline; cần thông hành lên Aurelia)";
}

function isLowTideWindow(hour) {
  return (hour >= 3 && hour < 7) || (hour >= 15 && hour < 19);
}

function hasBoatPass(inventory = []) {
  return Boolean(findInventoryMatch(inventory, ["vé xuồng", "xuồng", "thuyền", "thẻ sinh thái", "giấy phép vùng đệm"]));
}

function getDistrictOfLoc(locId = "") {
  const clean = String(locId || "").toUpperCase();
  if (clean.startsWith("AUR-") || clean.startsWith("SUB-AUR-")) return "Aurelia";
  if (clean.startsWith("MID-") || clean.startsWith("SUB-MID-")) return "Midtown";
  if (clean.startsWith("UND-") || clean.startsWith("SUB-UND-")) return "Underline";
  if (clean.startsWith("ZRO-") || clean.startsWith("SUB-ZRO-")) return "Zero District";
  if (clean.startsWith("ETH-") || clean.startsWith("SUB-ETH-")) return "The Ether";
  return "Midtown";
}

export function evaluateLocationAccess(locId, ledger = {}, slot = null) {
  const clean = String(locId || "").trim().toUpperCase();
  const rule = LOCATION_ACCESS_RULES[clean] || null;
  const ws = ledger?.world_state || {};
  const mc = ledger?.mc_profile || {};
  const inv = Array.isArray(ws.inventory) ? ws.inventory : [];
  const targetDistrict = getDistrictOfLoc(clean);
  const currentDistrict = ws.district || "Midtown";
  const currentLoc = String(ws.location_id || "").toUpperCase();
  const linkStatus = mc.neural_link_status || "Standard";
  const actMode = ws.act_mode || "ACT_1";
  const curRank = ACT_RANK[actMode] || 1;
  const hour = getHourFromTime(ws.time_24h);
  const explicitUnlocked = Array.isArray(ws.unlocked_locations)
    ? ws.unlocked_locations.map((x) => String(x).toUpperCase()).includes(clean)
    : false;
  const labelWithId = clean;

  // 1. Hard Act-locked core zones
  if (rule?.tier === "locked" && rule.minAct && curRank < (ACT_RANK[rule.minAct] || 1)) {
    return {
      status: "locked",
      badge: `Khóa ${rule.minAct.replace("_", " ")}`,
      buttonLabel: "Quan sát",
      reason: rule.gateNote,
      travelPrompt: `*Mình thử tiếp cận ranh giới gần ${labelWithId} nhưng quan sát từ bên ngoài cổng/tường lửa.*`,
      gateBoundary: rule.fallbackLoc,
      grantedBy: "",
    };
  }

  // 1b. High Heat (>= 4) security lockdown on Aurelia & MID-01 unless explicitly unlocked or escorted
  const heatLevels = ledger?.investigation_state?.heat_levels || {};
  const ardentHeat = Number(heatLevels.ardent) || 0;
  const bdcHeat = Number(heatLevels.bdc) || 0;
  if (
    targetDistrict === "Aurelia" &&
    (ardentHeat >= 4 || bdcHeat >= 4) &&
    !explicitUnlocked &&
    !findCompanionMatch(ledger, ["NPC-CORE-LUCIEN-ARDENT"])
  ) {
    return {
      status: "blocked_clearance",
      badge: "Báo động Heat",
      buttonLabel: "Quan sát",
      reason: "Mức truy vết Ardent/BDC đang ở báo động cao (≥ 4) — cổng Aurelia siết chặt kiểm tra, cần Lucien bảo lãnh hoặc hạ nhiệt trước.",
      travelPrompt: `*Mình dừng xa chốt kiểm soát Aurelia (${labelWithId}) để quan sát lực lượng an ninh đang tăng cường vì báo động truy vết.*`,
      gateBoundary: "AUR-05",
      grantedBy: "",
    };
  }
  if (
    clean === "MID-01" &&
    bdcHeat >= 4 &&
    !explicitUnlocked &&
    !findCompanionMatch(ledger, ["NPC-CORE-ADRIAN-VOSS"])
  ) {
    return {
      status: "blocked_clearance",
      badge: "Báo động Heat",
      buttonLabel: "Quan sát",
      reason: "Mức truy vết BDC đang ở báo động cao (≥ 4) — sảnh MID-01 bị phong tỏa kiểm tra đối chiếu sinh trắc, cần Adrian bảo lãnh hoặc hạ nhiệt trước.",
      travelPrompt: `*Mình dừng đối diện sảnh BDC (${labelWithId}) quan sát lớp an ninh vừa được tăng cường do báo động truy vết.*`,
      gateBoundary: "MID-06",
      grantedBy: "",
    };
  }

  // 2. District-level physical / chip laws
  if (targetDistrict === "The Ether" && currentDistrict === "Zero District") {
    return {
      status: "blocked_zone",
      badge: "Mất sóng",
      buttonLabel: "Rời ZRO",
      reason: "Zero District là vùng chết sóng hoàn toàn — không thể kết nối vào The Ether tại đây.",
      travelPrompt: `*Mình kiểm tra tín hiệu để vào ${labelWithId}, nhưng nhận ra Zero District mất sóng hoàn toàn.*`,
      gateBoundary: currentLoc,
      grantedBy: "",
    };
  }

  if (
    targetDistrict === "The Ether" &&
    linkStatus === "Unlinked" &&
    currentDistrict !== "The Ether" &&
    currentLoc !== "MID-10" &&
    !hasOpticalEtherPass(inv)
  ) {
    return {
      status: "requires_booth",
      badge: "Qua MID-10",
      buttonLabel: "Qua MID-10",
      reason: "Unlinked bắt buộc thuê buồng quang học MID-10 (15 Cr/15p) để vào The Ether.",
      travelPrompt: `*Vì không cấy Neural Link, mình ghé Buồng Quang Học Công Cộng (MID-10) để thuê kết nối vào ${labelWithId}.*`,
      gateBoundary: "MID-10",
      grantedBy: "",
    };
  }

  if (targetDistrict === "Aurelia" && linkStatus === "Modified" && !explicitUnlocked) {
    const escort = findCompanionMatch(ledger, ["NPC-CORE-LUCIEN-ARDENT"]);
    if (!escort) {
      if (clean === "AUR-07" && mc.residence_district === "Aurelia" && currentDistrict === "Aurelia") {
        return {
          status: "open",
          badge: "Rủi ro quét",
          buttonLabel: "Đi",
          reason: "Tư dinh riêng ở Aurelia — cần che nhiễu cẩn thận vì Modified Link bị cấm tại đây.",
          travelPrompt: `*Mình trở về tư dinh ${labelWithId} và kiểm tra bộ che nhiễu cho chip Modified.*`,
          gateBoundary: "",
          grantedBy: "Cư trú Aurelia (rủi ro quét)",
        };
      }
      return {
        status: "blocked_link",
        badge: "Cấm chip Mod",
        buttonLabel: "Tới chốt",
        reason: "Cổng AUR-05 cấm tuyệt đối Modified Link — dễ kích hoạt báo động nếu cố qua.",
        travelPrompt: `*Mình tiến tới chốt thang máy Bắc–Trung (AUR-05) hướng lên ${labelWithId}, thận trọng giữ khoảng cách trước máy quét.*`,
        gateBoundary: "AUR-05",
        grantedBy: "",
      };
    }
  }

  // Zero District buffer zone (ZRO-06): open for Zero residents / already on peninsula; mainland needs boat 80-150 Cr (06:00-20:00)
  if (clean === "ZRO-06") {
    if (mc.residence_district === "Zero District" || currentDistrict === "Zero District" || explicitUnlocked) {
      return {
        status: "open",
        badge: mc.residence_district === "Zero District" ? "Vùng đệm" : "",
        buttonLabel: "Đi",
        reason: "",
        travelPrompt: `*Mình quay lại Lán Thu Hái Thực Vật (ZRO-06) ngoài rào phong tỏa.*`,
        gateBoundary: "",
        grantedBy: mc.residence_district === "Zero District" ? "Cư trú Zero District (TEMP-0)" : "Đã có mặt tại vùng đệm",
      };
    }
    const boatItem = findInventoryMatch(inv, rule.inventoryKeywords);
    if (boatItem) {
      return {
        status: "open",
        badge: "Có vé xuồng",
        buttonLabel: "Đi",
        reason: `Sử dụng: ${boatItem}`,
        travelPrompt: `*Mình dùng ${boatItem} đi sang vùng đệm ZRO-06.*`,
        gateBoundary: "",
        grantedBy: `Vật phẩm: ${boatItem}`,
      };
    }
    const bufferOpen = hour >= 6 && hour < 20;
    return {
      status: "pass_required",
      badge: bufferOpen ? "Xuồng 80–150 Cr" : "Ngoài giờ đệm",
      buttonLabel: "Thuê xuồng",
      reason: bufferOpen
        ? "Vùng đệm ngoài rào mở 06:00–20:00 — phải thuê xuồng rìa vịnh (80–150 Cr) từ MID-08/UND-04."
        : "Vùng đệm đóng cửa sau 20:00 — không có xuồng công khai sang ZRO-06 giờ này.",
      travelPrompt: `*Mình ra bến tìm xuồng rìa vịnh hỏi chuyến sang vùng đệm ZRO-06.*`,
      gateBoundary: "MID-08",
      grantedBy: "",
    };
  }

  // Zero District tidal outpost (ZRO-05): check low tide (03:00-07:00, 15:00-19:00) or boat
  if (clean === "ZRO-05" && rule?.tideRestricted && !explicitUnlocked) {
    const boatItem = findInventoryMatch(inv, ["xuồng", "thuyền"]);
    const lowTide = isLowTideWindow(hour);
    if (!lowTide && !boatItem) {
      return {
        status: "restricted",
        badge: "Chờ triều rút",
        buttonLabel: "Tới bờ đá",
        reason: "Chỉ qua được dải đá ngầm lúc triều rút (03:00–07:00, 15:00–19:00) hoặc cần xuồng nhỏ.",
        travelPrompt: `*Mình ra mép đá hướng ZRO-05 kiểm tra mực nước thủy triều và tìm cách sang đảo.*`,
        gateBoundary: "ZRO-03",
        grantedBy: "",
      };
    }
    if (mc.residence_district === "Zero District" || currentDistrict === "Zero District") {
      return {
        status: "open",
        badge: boatItem ? "Có xuồng" : "Triều rút",
        buttonLabel: "Đi",
        reason: boatItem ? `Sử dụng: ${boatItem}` : "Đang trong khung giờ triều rút — đi qua được dải đá ngầm.",
        travelPrompt: boatItem
          ? `*Mình dùng ${boatItem} chèo sang đảo đá ${labelWithId}.*`
          : `*Tranh thủ triều rút, mình men theo dải đá ngầm sang ${labelWithId}.*`,
        gateBoundary: "",
        grantedBy: boatItem ? `Vật phẩm: ${boatItem}` : "Khung giờ triều rút",
      };
    }
  }

  // Zero District lighthouse (ZRO-07): dark cliff path — allow cleanly with companion or flashlight
  if (clean === "ZRO-07" && !explicitUnlocked) {
    const companion = findCompanionMatch(ledger, rule.companionUnlock);
    const gear = findInventoryMatch(inv, rule.inventoryKeywords);
    if (!companion && !gear) {
      return {
        status: "restricted",
        badge: "Rìa cấm",
        buttonLabel: "Lên dốc đá",
        reason: rule.gateNote,
        travelPrompt: `*Mình men theo dốc đá Tây Nam tiến lên quan sát quanh Ngọn Hải Đăng Tắt Sóng (ZRO-07).*`,
        gateBoundary: "ZRO-03",
        grantedBy: "",
      };
    }
  }

  // Zero District TEMP-0 clearance cannot freely ascend to Aurelia without invitation/sponsor
  if (
    targetDistrict === "Aurelia" &&
    mc.residence_district === "Zero District" &&
    currentDistrict !== "Aurelia" &&
    !explicitUnlocked &&
    !hasAureliaPass(inv) &&
    !findCompanionMatch(ledger, ["NPC-CORE-LUCIEN-ARDENT"])
  ) {
    return {
      status: "blocked_clearance",
      badge: "Hạn chế TEMP-0",
      buttonLabel: "Tới chốt",
      reason: "Thẻ vùng đệm TEMP-0 không được mua vé thông hành thường lên Aurelia — cần giấy mời hoặc người bảo lãnh.",
      travelPrompt: `*Mình tới chốt thang máy Bắc–Trung (AUR-05) hỏi thủ tục xin vào ${labelWithId} bằng thẻ TEMP-0.*`,
      gateBoundary: "AUR-05",
      grantedBy: "",
    };
  }

  // 3. Explicit unlock or dynamic legitimate clearance
  if (explicitUnlocked) {
    return {
      status: "open",
      badge: "Đã mở",
      buttonLabel: "Đi",
      reason: "",
      travelPrompt: `*Mình di chuyển tới ${labelWithId}.*`,
      gateBoundary: "",
      grantedBy: "Quyền đã mở khóa trong phiên chơi",
    };
  }

  if (rule) {
    const companion = findCompanionMatch(ledger, rule.companionUnlock);
    if (companion) {
      return {
        status: "open",
        badge: "Có bảo lãnh",
        buttonLabel: "Đi",
        reason: `${companion} đang đi cùng bạn.`,
        travelPrompt: `*Mình cùng ${companion} tiến vào ${labelWithId}.*`,
        gateBoundary: "",
        grantedBy: `Đi cùng ${companion}`,
      };
    }
    const invItem = findInventoryMatch(inv, rule.inventoryKeywords);
    if (invItem) {
      return {
        status: "open",
        badge: "Có thẻ/giấy",
        buttonLabel: "Đi",
        reason: `Sử dụng: ${invItem}`,
        travelPrompt: `*Mình xuất trình ${invItem} để vào ${labelWithId}.*`,
        gateBoundary: "",
        grantedBy: `Vật phẩm: ${invItem}`,
      };
    }
    if (rule.residenceUnlock && rule.residenceUnlock.includes(mc.residence_district)) {
      return {
        status: "open",
        badge: "Cư dân",
        buttonLabel: "Đi",
        reason: "",
        travelPrompt: `*Mình quay về ${labelWithId}.*`,
        gateBoundary: "",
        grantedBy: `Cư trú ${mc.residence_district}`,
      };
    }
    if (rule.linkUnlock && rule.linkUnlock.includes(linkStatus)) {
      return {
        status: "open",
        badge: "Đủ điều kiện",
        buttonLabel: "Đi",
        reason: `Truy cập bằng ${linkStatus} Link.`,
        travelPrompt: `*Mình dùng kết nối ${linkStatus} Link để vào ${labelWithId}.*`,
        gateBoundary: "",
        grantedBy: `${linkStatus} Link`,
      };
    }
    const occHit = findOccupationMatch(mc, rule.occupationKeywords);
    if (occHit) {
      return {
        status: "open",
        badge: "Theo nghề",
        buttonLabel: "Đi",
        reason: `Phù hợp vai trò/nghề nghiệp (${mc.occupation}).`,
        travelPrompt: `*Mình xuất trình thẻ công việc (${mc.occupation}) để tới ${labelWithId}.*`,
        gateBoundary: "",
        grantedBy: `Nghề nghiệp: ${mc.occupation}`,
      };
    }
    if (rule.metUnlock && ledger?.relationships_5d?.[rule.metUnlock]?.met_in_game) {
      return {
        status: "open",
        badge: "Đã quen lối",
        buttonLabel: "Đi",
        reason: `Đã từng gặp ${NPC_NAMES[rule.metUnlock] || rule.metUnlock}.`,
        travelPrompt: `*Mình tìm đường tới ${labelWithId} theo lối đã biết.*`,
        gateBoundary: "",
        grantedBy: `Đã quen ${NPC_NAMES[rule.metUnlock] || rule.metUnlock}`,
      };
    }
    if (
      rule.trustUnlock &&
      (Number(ledger?.relationships_5d?.[rule.trustUnlock.npcId]?.anchors?.T) || 0) >= rule.trustUnlock.minT
    ) {
      return {
        status: "open",
        badge: "Được tin tưởng",
        buttonLabel: "Đi",
        reason: `${NPC_NAMES[rule.trustUnlock.npcId] || rule.trustUnlock.npcId} đã chia sẻ lối vào.`,
        travelPrompt: `*Mình tới ${labelWithId} theo lối ${NPC_NAMES[rule.trustUnlock.npcId] || "đối phương"} đã mở.*`,
        gateBoundary: "",
        grantedBy: `Tin tưởng từ ${NPC_NAMES[rule.trustUnlock.npcId] || rule.trustUnlock.npcId}`,
      };
    }

    return {
      status: rule.tier === "hidden" ? "hidden" : "restricted",
      badge: rule.tier === "hidden" ? "Điểm ẩn" : "Cần thẻ",
      buttonLabel: "Tới cổng",
      reason: rule.gateNote,
      travelPrompt: `*Mình đi tới khu vực sảnh/cổng ngoài của ${labelWithId} để dò xét lối vào và hỏi thủ tục.*`,
      gateBoundary: clean,
      grantedBy: "",
    };
  }

  // 4. Aurelia entry for non-residents (pass / curfew 23:00–06:00)
  if (targetDistrict === "Aurelia" && mc.residence_district !== "Aurelia" && currentDistrict !== "Aurelia") {
    const hasPass = hasAureliaPass(inv) || Boolean(findCompanionMatch(ledger, ["NPC-CORE-LUCIEN-ARDENT"]));
    if (!hasPass) {
      const curfew = hour >= 23 || hour < 6;
      return {
        status: "pass_required",
        badge: curfew ? "Giới nghiêm" : "Thông hành",
        buttonLabel: "Tới chốt",
        reason: curfew
          ? "Khách tạm phải rời Aurelia trước 23:00 (trừ khi có giấy mời hoặc bảo lãnh)."
          : "Cần vé thông hành / lý do công vụ hợp lệ tại thang máy AUR-05.",
        travelPrompt: `*Mình tới thang máy Bắc–Trung (AUR-05) hỏi thủ tục thông hành tạm để lên ${labelWithId}.*`,
        gateBoundary: "AUR-05",
        grantedBy: "",
      };
    }
  }

  return {
    status: "open",
    badge: "",
    buttonLabel: "Đi",
    reason: "",
    travelPrompt: `*Mình di chuyển tới ${labelWithId}.*`,
    gateBoundary: "",
    grantedBy: "",
  };
}

export const USER_TRAVEL_RE =
  /(đi|tới|đến|sang|xuống|lên|qua|rời|về|ghé|bước vào|bắt tàu|đi tàu|xuồng|thang máy|di chuyển|dạo|tìm đến|aurelia|midtown|underline|zero|ether|\b(?:SUB-)?(?:AUR|MID|UND|ZRO|ETH)-\d{2}\b|\b(?:go|head|walk|travel|move|visit)\b)/i;

const HIDDEN_FALLBACK_MAP = {
  "UND-01": "UND-02",
  "UND-05": "UND-04",
  "ETH-02": "ETH-03",
  "AUR-08": "AUR-05",
  "ZRO-03": "ZRO-06",
  "ZRO-04": "ZRO-02",
  "ZRO-05": "ZRO-06",
  "ZRO-07": "ZRO-06",
};

function buildMergedLedgerForGuard(prevLedger, delta = {}) {
  const prevWs = prevLedger?.world_state || {};
  const wp = delta?.world_patch || {};
  const rps = delta?.relationship_patches || {};
  const mergedActive = Array.isArray(wp.active_characters_in_scene)
    ? wp.active_characters_in_scene
    : Array.isArray(prevWs.active_characters_in_scene)
      ? prevWs.active_characters_in_scene
      : [];
  const prevRels = prevLedger?.relationships_5d || {};
  const mergedRels = { ...prevRels };
  for (const [npcId, patch] of Object.entries(rps)) {
    if (!patch || typeof patch !== "object") continue;
    const base = prevRels[npcId] || { met_in_game: false, anchors: { T: 0, R: 0, EC: 0, BC: 0, UT: 0 } };
    const nextAnchors = { ...(base.anchors || {}) };
    if (patch.anchor_deltas && typeof patch.anchor_deltas === "object") {
      for (const k of ["T", "R", "EC", "BC", "UT"]) {
        if (Number.isFinite(patch.anchor_deltas[k])) {
          const d = Math.max(-1, Math.min(1, patch.anchor_deltas[k]));
          nextAnchors[k] = Math.max(0, Math.min(5, (Number(nextAnchors[k]) || 0) + d));
        }
      }
    }
    mergedRels[npcId] = {
      ...base,
      met_in_game: base.met_in_game || patch.met_in_game === true,
      anchors: nextAnchors,
    };
  }
  return {
    ...prevLedger,
    world_state: {
      ...prevWs,
      active_characters_in_scene: mergedActive,
    },
    relationships_5d: mergedRels,
  };
}

/**
 * Hard physical/act/clearance guardrails inside applyLedgerDelta.
 * Valid narrative unlocks (escort, pass, invitation, unlocked_locations, explicit travel) pass through cleanly.
 */
export function guardHardLocationTransition(prevLedger, nextLocId, delta = {}, options = {}) {
  const clean = String(nextLocId || "").trim().toUpperCase();
  if (!VALID_LOC_ID_RE.test(clean)) return { locationId: null, redirectedFrom: null, reason: "" };

  const prevWs = prevLedger?.world_state || {};
  const mc = prevLedger?.mc_profile || {};
  const prevLoc = String(prevWs.location_id || "").toUpperCase();
  const prevDistrict = prevWs.district || "Midtown";
  const nextDistrict = getDistrictOfLoc(clean);
  const actMode = prevWs.act_mode || "ACT_1";
  const curRank = ACT_RANK[actMode] || 1;
  const inv = [
    ...(Array.isArray(prevWs.inventory) ? prevWs.inventory : []),
    ...(Array.isArray(delta?.world_patch?.add_inventory) ? delta.world_patch.add_inventory : []),
  ];
  const explicitUnlocks = new Set([
    ...(Array.isArray(prevWs.unlocked_locations) ? prevWs.unlocked_locations : []),
    ...(Array.isArray(delta?.world_patch?.unlock_locations) ? delta.world_patch.unlock_locations : []),
  ].map((x) => String(x).toUpperCase()));

  if (clean === prevLoc) return { locationId: clean, redirectedFrom: null, reason: "" };

  const mergedLedger = buildMergedLedgerForGuard(prevLedger, delta);

  // Zero District is a complete EVE dead-zone: cannot enter The Ether from inside Zero
  if (nextDistrict === "The Ether" && prevDistrict === "Zero District") {
    return { locationId: prevLoc || "ZRO-06", redirectedFrom: clean, reason: "Zero District dead-zone blocks The Ether" };
  }

  // Act-locked core zones cannot be teleported into early
  if (clean === "ETH-01" && curRank < 3) {
    return { locationId: "ETH-04", redirectedFrom: clean, reason: "ETH-01 locked before ACT_3" };
  }
  if (clean === "ZRO-01" && curRank < 2) {
    return { locationId: "ZRO-02", redirectedFrom: clean, reason: "ZRO-01 locked in ACT_1" };
  }

  // Hidden / fog-of-discovery locations (includes ZRO-04, UND-01, UND-05, ETH-02, AUR-08, ZRO-03/05/07)
  const rule = LOCATION_ACCESS_RULES[clean] || null;
  if (rule?.hiddenByDefault) {
    const allowedHidden =
      explicitUnlocks.has(clean) ||
      Boolean(rule.originVisible && rule.originVisible.includes(mc.residence_district)) ||
      Boolean(rule.companionUnlock && findCompanionMatch(mergedLedger, rule.companionUnlock)) ||
      Boolean(rule.inventoryKeywords && findInventoryMatch(inv, rule.inventoryKeywords)) ||
      Boolean(rule.metUnlock && mergedLedger.relationships_5d?.[rule.metUnlock]?.met_in_game) ||
      Boolean(
        rule.trustUnlock &&
          (Number(mergedLedger.relationships_5d?.[rule.trustUnlock.npcId]?.anchors?.T) || 0) >=
            rule.trustUnlock.minT,
      );
    if (!allowedHidden) {
      return {
        locationId: rule.fallbackLoc || HIDDEN_FALLBACK_MAP[clean] || prevLoc || "MID-06",
        redirectedFrom: clean,
        reason: `${clean} requires discovery/unlock`,
      };
    }
  }

  // Unlinked MC must use MID-10 optical booth (or possess optical pass) to enter The Ether
  if (
    nextDistrict === "The Ether" &&
    mc.neural_link_status === "Unlinked" &&
    prevDistrict !== "The Ether" &&
    prevLoc !== "MID-10" &&
    !hasOpticalEtherPass(inv) &&
    !explicitUnlocks.has(clean)
  ) {
    return { locationId: "MID-10", redirectedFrom: clean, reason: "Unlinked requires MID-10 booth" };
  }

  // High Heat (>= 4) lockdown on Aurelia & MID-01 unless explicitly unlocked or escorted
  const heatLevels = prevLedger?.investigation_state?.heat_levels || {};
  const ardentHeat = Number(heatLevels.ardent) || 0;
  const bdcHeat = Number(heatLevels.bdc) || 0;
  if (
    nextDistrict === "Aurelia" &&
    (ardentHeat >= 4 || bdcHeat >= 4) &&
    !explicitUnlocks.has(clean) &&
    !findCompanionMatch(mergedLedger, ["NPC-CORE-LUCIEN-ARDENT"])
  ) {
    return { locationId: "AUR-05", redirectedFrom: clean, reason: "High Heat locks Aurelia" };
  }
  if (
    clean === "MID-01" &&
    bdcHeat >= 4 &&
    !explicitUnlocks.has(clean) &&
    !findCompanionMatch(mergedLedger, ["NPC-CORE-ADRIAN-VOSS"])
  ) {
    return { locationId: "MID-06", redirectedFrom: clean, reason: "High Heat locks MID-01" };
  }

  // Aurelia hard link & TEMP-0 gates
  if (
    nextDistrict === "Aurelia" &&
    mc.neural_link_status === "Modified" &&
    !explicitUnlocks.has(clean) &&
    !(clean === "AUR-07" && mc.residence_district === "Aurelia" && prevDistrict === "Aurelia") &&
    !findCompanionMatch(mergedLedger, ["NPC-CORE-LUCIEN-ARDENT"])
  ) {
    return { locationId: "AUR-05", redirectedFrom: clean, reason: "Modified Link blocked from Aurelia" };
  }
  if (
    nextDistrict === "Aurelia" &&
    mc.residence_district === "Zero District" &&
    prevDistrict !== "Aurelia" &&
    !explicitUnlocks.has(clean) &&
    !hasAureliaPass(inv) &&
    !findCompanionMatch(mergedLedger, ["NPC-CORE-LUCIEN-ARDENT"])
  ) {
    return { locationId: "AUR-05", redirectedFrom: clean, reason: "TEMP-0 blocked from Aurelia" };
  }

  // Unprompted cross-district teleport check when userText is provided
  const userText = String(options?.userText || "").trim();
  const hasCoreCompanion = (mergedLedger.world_state?.active_characters_in_scene || []).some(
    (id) => Boolean(NPC_NAMES[id]),
  );
  if (
    userText &&
    nextDistrict !== prevDistrict &&
    !explicitUnlocks.has(clean) &&
    !hasCoreCompanion &&
    !USER_TRAVEL_RE.test(userText)
  ) {
    return {
      locationId: prevLoc || "MID-06",
      redirectedFrom: clean,
      reason: "Unprompted cross-district teleport blocked",
    };
  }

  return { locationId: clean, redirectedFrom: null, reason: "" };
}

export function buildAccessGatePromptBlock(packPayload, ledger = {}, slot = null, userMessage = "") {
  const ws = ledger?.world_state || {};
  const mc = ledger?.mc_profile || {};
  const inv = Array.isArray(ws.inventory) ? ws.inventory : [];
  const activeIds = Array.isArray(ws.active_characters_in_scene) ? ws.active_characters_in_scene : [];
  const curLoc = String(ws.location_id || "").toUpperCase();

  const mentioned = new Set([curLoc]);
  for (const m of String(userMessage || "").matchAll(LOC_ID_RE)) {
    mentioned.add(m[1].toUpperCase());
  }

  const atlas = parseAtlasLocations(packPayload);
  const byId = new Map(atlas.map((l) => [l.id, l]));
  const atlasLines = [];
  for (const id of mentioned) {
    const row = byId.get(id);
    const acc = evaluateLocationAccess(id, ledger, slot);
    if (row) {
      atlasLines.push(
        `- ${id} (${row.name}): Giờ & vai trò: ${row.role_hours} | Luật Atlas: ${row.access} | Trạng thái với MC hiện tại: **${acc.status}**${acc.grantedBy ? ` (Được phép nhờ: ${acc.grantedBy})` : acc.reason ? ` (Rào cản: ${acc.reason})` : ""}`,
      );
    } else if (LOCATION_ACCESS_RULES[id]) {
      atlasLines.push(
        `- ${id}: Trạng thái với MC hiện tại: **${acc.status}**${acc.grantedBy ? ` (Được phép nhờ: ${acc.grantedBy})` : ` (Rào cản: ${acc.reason})`}`,
      );
    }
  }

  const escortNames = activeIds.map((id) => NPC_NAMES[id] || id).join(", ") || "Không có (đi một mình)";
  const unlockedList = Array.from(getUnlockedHiddenLocations(ledger, slot)).join(", ") || "Chưa có";

  return [
    "### LUẬT TIẾP CẬN & PHÂN TẦNG ĐỊA ĐIỂM (BẮT BUỘC TUÂN THỦ — KHÔNG DỄ DÃI)",
    `- Hồ sơ hiện hành: Cư trú **${mc.residence_district || "Midtown"}** | Hạng thẻ: **${getOriginClearanceLabel(mc.residence_district)}** | Nghề: **${mc.occupation || "Chưa rõ"}** | Chip: **${mc.neural_link_status || "Standard"}** | Hồi: **${ws.act_mode || "ACT_1"}** | Giờ: **${ws.time_24h || "08:30"}**`,
    `- Người đang đi cùng MC: ${escortNames} | Vật phẩm/giấy tờ: ${inv.length ? inv.join("; ") : "Không có"}`,
    `- Điểm ẩn MC đã được mở khóa/biết lối: ${unlockedList}`,
    "- **PHONG TỎA ZERO DISTRICT:** `ZRO-06` là vùng đệm hợp pháp duy nhất NGOÀI rào (`06:00–20:00`, khách quận khác phải thuê xuồng `80–150 Cr`). `ZRO-02` là rào cấm. `ZRO-04` và `ZRO-01` nằm BÊN TRONG rào (drone quét mỗi 40p) — CẤM vào tự do **kể cả với MC xuất thân Zero District**. Toàn bộ `ZRO` mất sóng tuyệt đối nên không thể kết nối vào `The Ether`.",
    ...(atlasLines.length ? ["- Quy chiếu Atlas cho vị trí hiện tại & mục tiêu:", ...atlasLines] : []),
    "- **KHI MC CHƯA ĐỦ ĐIỀU KIỆN:** KHÔNG tự động cho bước thẳng vào khu hạn chế/bí mật (`AUR-01` tầng cao, `AUR-02` phòng mật, `AUR-07`, `MID-01` tầng điều tra, `MID-03` hầm B1–B3, `ETH-01/02/04/05/06`, `UND-01/05`, `ZRO-01/04`, `AUR-08`). Hãy dừng MC tại sảnh/chốt an ninh/giờ đóng cửa thật; miêu tả cổng sinh trắc, lễ tân, thẻ từ hoặc người gác chặn lại tự nhiên. Chỉ cho phép vào bằng đường vòng/đột nhập nếu MC chủ động lập kế hoạch hợp lý — và **PHẢI tính rủi ro thất bại thật hoặc tăng `Heat +1..+2`**.",
    "- **KHI ĐỦ ĐIỀU KIỆN HOẶC MỞ KHÓA ĐÚNG LÚC:** Không cấm máy móc! Nếu tình huống hợp lý dẫn tới giấy mời/ủy quyền, mua vé tạm/thuê xuồng (`credits_delta`), thuê buồng `MID-10` (cho `Unlinked`), được nam chính bảo lãnh/dẫn lối, hoặc đúng nghề nghiệp của MC → mở cửa mượt mà đúng nhịp truyện và ghi nhận qua `world_patch.add_inventory` hoặc `world_patch.unlock_locations` (VD: `[\"UND-01\"]`).",
  ].join("\n");
}

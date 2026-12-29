/**
 * NOCTURNE (2189) — 2-Layer Heat Tracking Engine (v2)
 * - Layer 1 (internal precision): `heat_points` (0–100 per faction)
 * - Layer 2 (derived tier): `heat_levels` (0–5 per faction)
 * - Anti-spike clamp: [-30, +35] per faction per turn
 * - Passive daily cooldown (only on factions that did NOT gain Heat that turn):
 *   - Tier 4–5 (>= 75): no passive decay (stays locked at >= 75)
 *   - Tier 3 (55–74): -3/day
 *   - Tier 1–2 (1–54): -6/day (-9/day if Unlinked or inside Zero District)
 * - Backfills legacy `.nocsave` files seamlessly from `heat_levels`.
 */

export const HEAT_FACTIONS = ["ardent", "bdc", "underworld", "fco"];

export const HEAT_FACTION_LABELS = {
  ardent: "Ardent",
  bdc: "BDC",
  underworld: "Tầng ngầm",
  fco: "FCO",
};

const DEFAULT_LEVEL_POINTS = [0, 20, 42, 62, 82, 95];

const LEVEL_STATUS_LINES = {
  0: "Đường phố yên ắng · chưa ai để mắt.",
  1: "Có ánh nhìn lướt qua · kiểm tra ngẫu nhiên hơi gắt hơn.",
  2: "Đang bị ghi chú hồ sơ · giao dịch và cửa kiểm soát dễ khựng lại.",
  3: "Tín hiệu bám sát · có người theo dõi từ xa, hạn chế lộ mặt.",
  4: "Báo động truy vết · cổng kiểm soát siết chặt, đường dây có thể bị nghe.",
  5: "Truy nã ngầm liên phân khu · nguy cơ cao ở mọi chốt công khai.",
};

function clampNum(val, min, max) {
  return Math.min(max, Math.max(min, val));
}

export function heatPointsToLevel(pts) {
  const n = clampNum(Math.round(Number(pts) || 0), 0, 100);
  if (n >= 92) return 5;
  if (n >= 75) return 4;
  if (n >= 55) return 3;
  if (n >= 35) return 2;
  if (n >= 15) return 1;
  return 0;
}

export function levelToDefaultPoints(lvl) {
  const idx = clampNum(Math.round(Number(lvl) || 0), 0, 5);
  return DEFAULT_LEVEL_POINTS[idx];
}

/**
 * Ensure both `heat_points` (0..100) and `heat_levels` (0..5) exist and stay synced.
 * Backfills `heat_points` from legacy `heat_levels` when loading older `.nocsave` files.
 */
export function ensureHeatPoints(invState) {
  if (!invState || typeof invState !== "object") return null;
  if (!invState.heat_levels || typeof invState.heat_levels !== "object") {
    invState.heat_levels = { ardent: 0, bdc: 0, underworld: 0, fco: 0 };
  }
  const hasPointsObj =
    invState.heat_points && typeof invState.heat_points === "object" && !Array.isArray(invState.heat_points);
  if (!hasPointsObj) {
    invState.heat_points = { ardent: 0, bdc: 0, underworld: 0, fco: 0 };
    for (const k of HEAT_FACTIONS) {
      const lvl = clampNum(Math.round(Number(invState.heat_levels[k]) || 0), 0, 5);
      invState.heat_points[k] = levelToDefaultPoints(lvl);
      invState.heat_levels[k] = heatPointsToLevel(invState.heat_points[k]);
    }
    return invState;
  }

  for (const k of HEAT_FACTIONS) {
    const rawPt = invState.heat_points[k];
    if (Number.isFinite(rawPt)) {
      invState.heat_points[k] = clampNum(Math.round(rawPt), 0, 100);
    } else {
      const lvl = clampNum(Math.round(Number(invState.heat_levels[k]) || 0), 0, 5);
      invState.heat_points[k] = levelToDefaultPoints(lvl);
    }
    invState.heat_levels[k] = heatPointsToLevel(invState.heat_points[k]);
  }
  return invState;
}

function legacyDeltaToPoints(rawVal) {
  const v = Number(rawVal);
  if (!Number.isFinite(v) || v === 0) return 0;
  // Values outside legacy [-5..+5] range are already point deltas.
  if (Math.abs(v) > 5) return Math.round(v);
  const rounded = Math.round(v);
  if (rounded === 1) return 10;
  if (rounded === 2) return 24;
  if (rounded >= 3) return 35;
  if (rounded === -1) return -12;
  if (rounded === -2) return -24;
  return -30;
}

/**
 * Apply incoming Heat deltas (preferring `heat_point_deltas`, falling back to legacy `heat_deltas`),
 * clamp anti-spike [-30, +35], run passive daily cooldown when `dayAdvance >= 1`,
 * and re-sync `heat_levels`.
 */
export function applyHeatUpdates(
  invState,
  investigationPatch = null,
  { dayAdvance = 0, mcProfile = {}, district = "" } = {},
) {
  if (!invState || typeof invState !== "object") return invState;
  ensureHeatPoints(invState);

  const patchPts =
    investigationPatch && typeof investigationPatch.heat_point_deltas === "object"
      ? investigationPatch.heat_point_deltas
      : null;
  const patchLegacy =
    investigationPatch && typeof investigationPatch.heat_deltas === "object"
      ? investigationPatch.heat_deltas
      : null;

  const isLowTrace =
    mcProfile?.neural_link_status === "Unlinked" || district === "Zero District";
  const safeDays = Number.isFinite(dayAdvance) && dayAdvance > 0 ? Math.floor(dayAdvance) : 0;

  for (const k of HEAT_FACTIONS) {
    let rawDelta = 0;
    if (patchPts && Number.isFinite(patchPts[k])) {
      rawDelta = Math.round(patchPts[k]);
    } else if (patchLegacy && Number.isFinite(patchLegacy[k])) {
      rawDelta = legacyDeltaToPoints(patchLegacy[k]);
    }

    const appliedDelta = clampNum(rawDelta, -30, 35);
    let pts = clampNum((Number(invState.heat_points[k]) || 0) + appliedDelta, 0, 100);

    // Passive daily cooldown only when the faction did NOT gain Heat this turn.
    if (safeDays >= 1 && appliedDelta <= 0 && pts > 0) {
      if (pts >= 75) {
        // Tier 4–5 stays locked at >= 75; sleeping alone cannot erase high Heat.
        pts = Math.max(75, pts);
      } else if (pts >= 55) {
        // Tier 3 decays slowly (-3/day).
        pts = Math.max(0, pts - 3 * safeDays);
      } else {
        // Tier 1–2 decays faster (-6/day, or -9/day when Unlinked / in Zero District).
        const rate = isLowTrace ? 9 : 6;
        pts = Math.max(0, pts - rate * safeDays);
      }
    }

    invState.heat_points[k] = clampNum(Math.round(pts), 0, 100);
    invState.heat_levels[k] = heatPointsToLevel(invState.heat_points[k]);
  }

  return invState;
}

/**
 * Compute diegetic summary for HUD without exposing raw `xx/100`.
 */
export function computeHeatSummary(invState) {
  const safe = invState && typeof invState === "object" ? invState : {};
  const tmp = {
    heat_levels: { ...(safe.heat_levels || {}) },
    heat_points: safe.heat_points ? { ...safe.heat_points } : undefined,
  };
  ensureHeatPoints(tmp);

  let maxPoints = 0;
  let topFaction = "";
  let totalPoints = 0;
  for (const k of HEAT_FACTIONS) {
    const pt = Number(tmp.heat_points[k]) || 0;
    totalPoints += pt;
    if (pt > maxPoints) {
      maxPoints = pt;
      topFaction = k;
    }
  }

  const otherPointsSum = Math.max(0, totalPoints - maxPoints);
  const percent =
    maxPoints <= 0 ? 0 : clampNum(Math.round(maxPoints + Math.min(otherPointsSum * 0.12, 8)), 0, 100);
  const maxLevel = heatPointsToLevel(maxPoints);
  const tension = maxLevel >= 4 ? "danger" : maxLevel >= 2 ? "alert" : maxLevel >= 1 ? "watch" : "calm";
  const topFactionLabel = topFaction ? HEAT_FACTION_LABELS[topFaction] || topFaction : "";

  return {
    maxPoints,
    maxLevel,
    topFaction,
    topFactionLabel,
    percent,
    tension,
    statusLine: LEVEL_STATUS_LINES[maxLevel] || LEVEL_STATUS_LINES[0],
  };
}

/**
 * Build prompt directive block for GM master compilation.
 */
export function buildHeatDirectiveBlock(ledger) {
  const invRaw = ledger?.investigation_state || {};
  const inv = {
    heat_levels: { ...(invRaw.heat_levels || {}) },
    heat_points: invRaw.heat_points ? { ...invRaw.heat_points } : undefined,
  };
  ensureHeatPoints(inv);

  const summary = computeHeatSummary(inv);
  const levelLine = HEAT_FACTIONS.map(
    (k) => `${HEAT_FACTION_LABELS[k]}: cấp ${inv.heat_levels[k]}/5 (${inv.heat_points[k]}đ)`,
  ).join(" · ");

  const tierConsequences = {
    0: "Cấp 0 (Yên ắng): Không có truy vết chủ động. Chỉ phản ứng bình thường theo luật đô thị.",
    1: "Cấp 1 (Bị để ý): Kiểm tra thẻ/camera đôi khi chậm lại 1 nhịp; có thể nghe tin đồn nhẹ quanh khu vực.",
    2: "Cấp 2 (Đưa vào sổ theo dõi): Dễ gặp chốt kiểm tra ngẫu nhiên, giao dịch số lớn bị rà soát hoặc đóng băng tạm 48h, giá dịch vụ ngầm tăng.",
    3: "Cấp 3 (Bám sát): Có bóng người/drone theo dõi gián tiếp; bắt đầu có bẫy gài hồ sơ BDC, lời mời 'khám ngủ tự nguyện' hoặc môi giới hai mang.",
    4: "Cấp 4 (Báo động truy vết): Cổng lên Aurelia và MID-01 bị khóa với người không có bảo lãnh trực tiếp; Comm-Link có nguy cơ bị nghe lén; không tự hạ khi ngủ qua đêm.",
    5: "Cấp 5 (Truy nã ngầm liên phân khu): Nguy hiểm sát sườn tại mọi chốt công khai, dễ bị dàn dựng tai nạn hoặc ép đánh đổi người thân; bắt buộc có hành động hạ nhiệt chủ động.",
  };

  return [
    "### HỆ THỐNG TRUY VẾT HEAT (2 LỚP · CHỐNG TĂNG VỌT)",
    `- Trạng thái hiện tại: ${levelLine}.`,
    `- Hệ quả bắt buộc (${tierConsequences[summary.maxLevel] || tierConsequences[0]})`,
    "- **Mức cộng `heat_point_deltas` mỗi lượt (client tự kẹp [-30, +35]):**",
    "  - `0`: Đời thường, ăn uống, trò chuyện kín đáo, hỏi bóng gió không để lại dấu vết.",
    "  - `+4..+8` (Nhẹ): Hỏi thẳng câu nhạy cảm nơi công cộng, lượn lờ gần chốt cấm, dùng chip lỗi để lại log nhỏ.",
    "  - `+12..+18` (Vừa): Mua tin chợ đen không che danh tính, truy cập trái phép nhẹ, cãi vã trước camera BDC/Ardent.",
    "  - `+25..+35` (Lộ liễu): Đột nhập bị phát hiện, bạo lực trước nhân chứng, phá máy quét, tung bằng chứng công khai.",
    "- **4 cách hạ nhiệt chủ động (trả số âm vào `heat_point_deltas`):**",
    "  - `-8..-14`: Ẩn mình đúng cách, tắt định vị, dùng tiền mặt, né tuyến camera quen thuộc.",
    "  - `-12..-22`: Chi Credits mua dịch vụ xóa log/dọn dấu vết tầng ngầm (có giá phải trả thực tế).",
    "  - `-18..-30`: Nhờ nam chính/NPC đủ tin tưởng (đúng phe) can thiệp, bảo lãnh hoặc ém hồ sơ.",
    "  - `-15..-25`: Đánh lạc hướng, tung tin giả hoặc đánh đổi lợi ích/một manh mối phụ.",
  ].join("\n");
}

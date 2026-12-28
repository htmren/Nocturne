/**
 * NOCTURNE (2189) — Dynamic Pronoun & Gendered Proximity Engine
 * Bảo đảm 100% không trượt đại từ nữ khi người chơi chọn MC Nam / Phi nhị nguyên / Tự định nghĩa,
 * đồng thời tiêm chỉ thị khoảng cách cơ thể 2 pha (pre_realization -> realization_friction).
 */

function capitalizeFirst(str) {
  if (!str) return "";
  return str.charAt(0).toUpperCase() + str.slice(1);
}

export function parsePronounPair(pairText = "tôi - cậu") {
  const parts = String(pairText || "tôi - cậu")
    .split(/[-–]/)
    .map((s) => s.trim())
    .filter(Boolean);
  if (parts.length >= 2) {
    return { self: parts[0], target: parts[1] };
  }
  return { self: "tôi", target: parts[0] || "cậu" };
}

export function resolveMcTargetPronoun(mcProfile, activeRel = null, isIntimateContext = false) {
  const pub = parsePronounPair(mcProfile?.pronouns_public || "tôi - cậu");
  if (!isIntimateContext) {
    return pub.target;
  }
  const activePair = activeRel?.active_pronoun_pair;
  if (activePair) {
    return parsePronounPair(activePair).target;
  }
  const pref = String(mcProfile?.pronouns_intimate_pref || "auto").trim();
  if (pref === "name_only") {
    return mcProfile?.name || pub.target;
  }
  if (pref === "auto") {
    return pub.target;
  }
  return parsePronounPair(pref).target;
}

export function applyPronouns(text, mcProfile, activeRel = null, isIntimateContext = false) {
  if (!text) return "";
  const target = resolveMcTargetPronoun(mcProfile, activeRel, isIntimateContext);
  const capTarget = capitalizeFirst(target);
  const gender = mcProfile?.gender_identity || "NonBinary";

  let out = String(text)
    .replaceAll("[cô/anh/cậu]", target)
    .replaceAll("[cô/cậu/anh]", target)
    .replaceAll("[cô/cậu/anh/ông bạn/nhóc/khách quý]", target)
    .replaceAll("[Cô/Anh/Cậu]", capTarget)
    .replaceAll("[em/cậu/cô]", target)
    .replaceAll("[cháu/cô/anh/cậu]", target)
    .replaceAll("[cậu/cô/anh]", target)
    .replaceAll("[bạn hiền/ông bạn/cậu/cô]", target);

  if (gender === "Male") {
    out = out.replaceAll("quý cô", "quý anh");
  } else if (gender === "NonBinary" || gender === "Custom") {
    out = out.replaceAll("quý cô", "quý khách");
  }
  return out;
}

export function buildIdentityLockBlock(mcProfile, relationships5d = {}, activeNpcIds = []) {
  const gender = mcProfile?.gender_identity || "NonBinary";
  const age = Number(mcProfile?.age) || 24;
  const customLabel = mcProfile?.gender_custom_label ? ` (${mcProfile.gender_custom_label})` : "";
  const pubPair = mcProfile?.pronouns_public || "tôi - cậu";
  const intPref = mcProfile?.pronouns_intimate_pref || "auto";
  const target = parsePronounPair(pubPair).target;

  const trajectoryLines = {
    Female:
      "QUỸ ĐẠO MC NỮ (Female): Ở EC < 2.5, các nam chính duy trì ranh giới lịch sự nam–nữ rõ rệt ngay từ đầu, hạn chế chạm tay tùy tiện và cẩn trọng khi ở riêng ban đêm. Tiến triển từ xa lại gần theo Trust & EC.",
    Male:
      "QUỸ ĐẠO MC NAM (Male — 2 PHA): Ở pre_realization (EC < 2.5), KHÔNG bật rào chắn khác giới — nam chính cư xử thoải mái, gần gũi kiểu đồng sự/chiến hữu/đối thủ đồng giới (dễ khoác vai, vỗ vai, ngồi sát, cởi vest uống rượu đêm). Khi chuyển sang realization_friction (EC 2.0–3.0 & UT >= 2.0), phải diễn tả cú khựng mất tự nhiên (rụt tay, né mắt, giọng đanh/khàn vì nhận ra cảm xúc vượt ranh giới). Khi thân mật sâu, giữ trọn sức nặng đối kháng ngang cơ, TUYỆT ĐỐI KHÔNG nữ hóa MC nam.",
    NonBinary:
      "QUỸ ĐẠO MC PHI NHỊ NGUYÊN (NonBinary): Đối diện như một cá thể độc bản vượt ngoài khung phân loại nhị nguyên; không áp đặt che chở gia trưởng hay vỗ vai huynh đệ. Hiệu chỉnh cự ly đối xứng theo tín hiệu và đại từ người chơi.",
    Custom:
      `QUỸ ĐẠO MC TỰ ĐỊNH NGHĨA${customLabel}: Tuân thủ chặt bản dạng giới, khí chất và đại từ MC đã khai báo; không áp khuôn mẫu giới tính cứng nhắc.`,
  };

  const activeShiftNotes = activeNpcIds
    .map((id) => {
      const rel = relationships5d?.[id];
      if (!rel) return null;
      return `- ${id}: realization_shift_state=${rel.realization_shift_state}, active_pronoun_pair="${rel.active_pronoun_pair || pubPair}"`;
    })
    .filter(Boolean);

  const forbidFemaleLine =
    target !== "cô"
      ? `- CẤM TUYỆT ĐỐI trượt về đại từ "cô" / "cô ấy" / "nàng" khi gọi hoặc miêu tả MC (phải dùng "${target}" hoặc tên riêng "${mcProfile?.name || "MC"}").`
      : `- Giữ nhất quán đại từ "${target}" (hoặc chuyển mượt sang "${intPref}" khi EC >= 3.0 nếu phù hợp).`;

  const linkStatus = mcProfile?.neural_link_status || "Standard";
  const isBioMarkOnCard = linkStatus === "Standard";
  const extraMcLines = [];
  if (mcProfile?.appearance_notes) {
    extraMcLines.push(`- Ngoại hình chi tiết (PLAYER_CLAIMED): ${mcProfile.appearance_notes}`);
  }
  if (mcProfile?.identifying_marks) {
    extraMcLines.push(
      `- Đặc điểm nhận dạng trên cơ thể: ${mcProfile.identifying_marks} [${
        isBioMarkOnCard
          ? "ĐÃ GHI TRÊN MẶT SAU THẺ ID NSAT — cổng BDC/NSAT & nhân vật có thể tra ra"
          : `KHÔNG GHI TRÊN THẺ ID do phân hạng Neural Link là ${linkStatus}`
      }]`,
    );
  }
  if (mcProfile?.personality_notes) {
    extraMcLines.push(`- Tính cách & thói quen (PLAYER_CLAIMED): ${mcProfile.personality_notes}`);
  }
  if (mcProfile?.background_notes) {
    extraMcLines.push(`- Xuất thân & đời sống (PLAYER_CLAIMED): ${mcProfile.background_notes}`);
  }
  if (mcProfile?.custom_tech?.name || mcProfile?.custom_tech?.description) {
    const ct = mcProfile.custom_tech;
    const lim = ct.limitation
      ? ct.limitation
      : "(Người chơi để trống → GM BẮT BUỘC tự áp giới hạn vật lý/cái giá thực tế chuẩn 2189 để giữ cân bằng)";
    extraMcLines.push(
      `- Công nghệ / Trang bị tự chế MC: ${ct.name || "Thiết bị tự chế"} — ${ct.description || "Không ghi rõ công dụng"} | Giới hạn: ${lim}`,
    );
  }

  return [
    "### ACTIVE_IDENTITY_LOCK (KHÓA CỨNG MỌI LƯỢT)",
    `- Tên MC: ${mcProfile?.name || "MC"} | Tuổi: ${age} (18+) | Giới tính: ${gender}${customLabel}`,
    `- Khí chất / Ngoại hình xã hội: ${mcProfile?.social_presentation || "Người chơi tự định nghĩa"}`,
    ...extraMcLines,
    `- Xưng hô xã giao (T:0-2): "${pubPair}" | Gu thân mật (EC>=3): "${intPref}"`,
    `- Neural Link: ${linkStatus}${linkStatus === "Unlinked" ? " (KHÔNG gửi tin thần kinh từ xa, neural_load = 'N/A (Unlinked)')" : ""}`,
    forbidFemaleLine,
    `- ${trajectoryLines[gender] || trajectoryLines.NonBinary}`,
    ...(activeShiftNotes.length ? ["- Trạng thái pha nhân vật đang trong cảnh:", ...activeShiftNotes] : []),
  ].join("\n");
}

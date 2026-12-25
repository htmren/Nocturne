/**
 * NOCTURNE (2189) — OOC World Advisor Channel (Zero-Spoiler ACT_1 Locked)
 * - Tách biệt hoàn toàn khỏi Game Master (GM) và KHÔNG bao giờ sửa State Ledger.
 * - Luôn đọc dữ liệu từ gói ACT_1 đã lọc sạch bí mật Hồi II-III.
 */

export function compileAdvisorRequest(act1Pack, ledgerOrNull, advisorHistory, userQuestion) {
  const advisorPrompt = act1Pack?.prompts?.ooc_world_advisor || "";
  const publicLaws = act1Pack?.rules?.["01_Reciprocal_Anomaly_Laws"] || "";
  const publicWorld = [
    act1Pack?.distilled_world?.["00_World_Politics_Tech_Core"] || "",
    act1Pack?.distilled_world?.["01_Factions_SubProjects_&_Threats"] || "",
    act1Pack?.distilled_world?.["00_Atlas_40_Locations_Index"] || "",
  ]
    .filter(Boolean)
    .join("\n\n---\n\n");

  const surfaceState = ledgerOrNull
    ? {
        mc_profile: ledgerOrNull.mc_profile,
        week: ledgerOrNull.world_state?.week,
        day: ledgerOrNull.world_state?.day,
        time_24h: ledgerOrNull.world_state?.time_24h,
        district: ledgerOrNull.world_state?.district,
        location_id: ledgerOrNull.world_state?.location_id,
        credits: ledgerOrNull.world_state?.credits,
        heat_levels: ledgerOrNull.investigation_state?.heat_levels,
        unverified_clues: ledgerOrNull.epistemic_ledger?.unverified_clues || [],
        verified_evidence: ledgerOrNull.epistemic_ledger?.verified_evidence || [],
      }
    : { note: "Người chơi đang ở màn hình giới thiệu hoặc tạo nhân vật mới." };

  const systemText = [
    advisorPrompt,
    "### LUẬT THẾ GIỚI CÔNG KHAI",
    publicLaws,
    "### BỐI CẢNH ĐÃ LỌC SẠCH ACT_1 (ZERO-SPOILER)",
    publicWorld,
    `### HỒ SƠ BỀ MẶT HIỆN TẠI CỦA NGƯỜI CHƠI\n${JSON.stringify(surfaceState)}`,
  ].join("\n\n---\n\n");

  const contents = [];
  for (const m of (advisorHistory || []).slice(-10)) {
    if (!m?.text) continue;
    contents.push({
      role: m.role === "user" ? "user" : "model",
      parts: [{ text: m.text }],
    });
  }
  contents.push({
    role: "user",
    parts: [{ text: userQuestion }],
  });

  return {
    systemInstruction: { parts: [{ text: systemText }] },
    contents,
  };
}

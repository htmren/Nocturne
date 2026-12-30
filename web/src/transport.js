/**
 * NOCTURNE (2189) — Direct Gemini SSE Transport & Resilient Delta Stream Parser (Option A)
 * - Gọi thẳng 1 chặng HTTPS tới generativelanguage.googleapis.com bằng Key BYOK của người chơi.
 * - Bộ lọc stream ẩn tuyệt đối thẻ <!-- NOCTURNE_LEDGER_DELTA --> và JSON thô khỏi khung truyện.
 * - Chịu lỗi JSON thiếu ngoặc/cắt ngang mà không mất văn xuôi.
 */

export const DELTA_MARKER = "<!-- NOCTURNE_LEDGER_DELTA -->";
export const DELTA_MARKER_RE = /<!--\s*NOCTURNE_LEDGER_DELTA\s*-->/i;
const DELTA_KEYS = ["world_patch", "epistemic_patch", "investigation_patch", "relationship_patches"];

function findDeltaMarker(text) {
  const m = DELTA_MARKER_RE.exec(text);
  if (!m) return null;
  return { index: m.index, length: m[0].length };
}

function isDeltaObject(obj) {
  if (!obj || typeof obj !== "object" || Array.isArray(obj)) return false;
  return DELTA_KEYS.some((k) => Object.prototype.hasOwnProperty.call(obj, k));
}

export const DEFAULT_FAST_MODEL = "gemini-4-hydrogen";
export const DEFAULT_PRO_MODEL = "gemini-4-neon";
export const DEFAULT_TTS_MODEL = "gemini-2.5-flash-preview-tts";
export const DEFAULT_TTS_MODEL_CANDIDATES = [
  "gemini-3.8-flash-tts",
  "gemini-2.5-flash-preview-tts",
];

export const DEFAULT_MODEL_OPTIONS = [
  { id: "gemini-4-hydrogen", shortLabel: "4 Hydrogen (Nhanh)", label: "gemini-4-hydrogen (Tốc độ cao, mặc định)" },
  { id: "gemini-helium", shortLabel: "Helium (Cân bằng)", label: "gemini-helium (Cân bằng tốc độ & chiều sâu)" },
  { id: "gemini-4-neon", shortLabel: "4 Neon (Sâu sắc)", label: "gemini-4-neon (Tâm lý sâu sắc)" },
  { id: "gemini-4-carbon", shortLabel: "4 Carbon (Đỉnh cao)", label: "gemini-4-carbon (Lập luận & văn chương tối đa)" },
  { id: "gemini-3.5-flash-lite", shortLabel: "3.5 Flash-Lite (Siêu nhẹ)", label: "gemini-3.5-flash-lite (Siêu tốc, tiết kiệm quota)" },
];

const DEPRECATED_MODEL_MAP = {
  "gemini-2.5-flash": DEFAULT_FAST_MODEL,
  "gemini-2.5-flash-lite": DEFAULT_FAST_MODEL,
  "gemini-2.0-flash": DEFAULT_FAST_MODEL,
  "gemini-1.5-flash": DEFAULT_FAST_MODEL,
  "gemini-2.5-pro": DEFAULT_PRO_MODEL,
  "gemini-1.5-pro": DEFAULT_PRO_MODEL,
};

const EXCLUDED_MODEL_RE = /(embedding|imagen|veo|tts|audio|live|decision|image|robotics|computer-use|aqa)/i;

export function migrateModelId(modelId) {
  const clean = String(modelId || "").trim().replace(/^models\//, "");
  if (!clean) return DEFAULT_FAST_MODEL;
  return DEPRECATED_MODEL_MAP[clean] || clean;
}

const SAFETY_SETTINGS = [
  { category: "HARM_CATEGORY_HARASSMENT", threshold: "BLOCK_ONLY_HIGH" },
  { category: "HARM_CATEGORY_HATE_SPEECH", threshold: "BLOCK_ONLY_HIGH" },
  { category: "HARM_CATEGORY_SEXUALLY_EXPLICIT", threshold: "BLOCK_ONLY_HIGH" },
  { category: "HARM_CATEGORY_DANGEROUS_CONTENT", threshold: "BLOCK_ONLY_HIGH" },
];

export function createDeltaStreamFilter() {
  let raw = "";
  let visibleLen = 0;
  let markerFound = false;

  return {
    push(chunk) {
      raw += chunk;
      if (markerFound) return "";
      const match = findDeltaMarker(raw);
      if (match) {
        markerFound = true;
        const deltaText = raw.slice(visibleLen, match.index);
        visibleLen = match.index;
        return deltaText;
      }
      // Giữ lại phần đuôi 40 ký tự để không bị lộ thẻ nếu marker bị cắt giữa 2 chunk SSE (kể cả thiếu khoảng trắng)
      const safeEnd = Math.max(visibleLen, raw.length - 40);
      const deltaText = raw.slice(visibleLen, safeEnd);
      visibleLen = safeEnd;
      return deltaText;
    },
    finalize() {
      const match = findDeltaMarker(raw);
      if (match) {
        const prose = raw.slice(0, match.index).trim();
        const tail = raw.slice(match.index + match.length).trim();
        const { delta, parseWarning } = extractDeltaJson(tail);
        return { trailing: "", prose, delta, parseWarning };
      }

      // Dự phòng nếu model nhẹ quên thẻ HTML comment nhưng vẫn đính kèm khối JSON delta ở cuối tin nhắn
      const trailingFenceMatch = raw.match(/\n*```(?:json)?\s*(\{[\s\S]*?\})\s*```\s*$/i);
      if (trailingFenceMatch) {
        try {
          const parsed = JSON.parse(trailingFenceMatch[1]);
          if (isDeltaObject(parsed)) {
            const prose = raw.slice(0, trailingFenceMatch.index).trim();
            return { trailing: "", prose, delta: parsed, parseWarning: null };
          }
        } catch {
          // Không phải JSON delta hợp lệ -> giữ nguyên văn xuôi
        }
      }

      const trailing = raw.slice(visibleLen);
      visibleLen = raw.length;
      return {
        trailing,
        prose: raw.trim(),
        delta: null,
        parseWarning: null,
      };
    },
    getRaw() {
      return raw;
    },
  };
}

export function extractDeltaJson(tailText) {
  if (!tailText) return { delta: null, parseWarning: "Không có dữ liệu JSON delta sau thẻ ngăn." };
  const fence = tailText.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fence ? fence[1].trim() : tailText.trim();
  const start = candidate.indexOf("{");
  const end = candidate.lastIndexOf("}");
  if (start < 0 || end <= start) {
    return { delta: null, parseWarning: "Khối JSON cập nhật trạng thái chưa hoàn chỉnh." };
  }
  try {
    const parsed = JSON.parse(candidate.slice(start, end + 1));
    return { delta: parsed, parseWarning: null };
  } catch (err) {
    return { delta: null, parseWarning: `Lỗi cú pháp JSON delta (${err.message}). Văn xuôi vẫn được giữ nguyên.` };
  }
}

function mapHttpError(status, detail) {
  const extra = detail ? ` (${detail})` : "";
  if (status === 400) return `Yêu cầu không hợp lệ (HTTP 400). Kiểm tra lại định dạng API Key hoặc model.${extra}`;
  if (status === 401 || status === 403) {
    return `API Key không hợp lệ hoặc chưa được cấp quyền Gemini API (HTTP ${status}). Hãy kiểm tra lại khóa trong Cài đặt.${extra}`;
  }
  if (status === 429) {
    return `Hạn mức API tạm thời bị chạm (HTTP 429). Chờ khoảng 30 giây hoặc chuyển sang gemini-4-hydrogen / gemini-3.5-flash-lite.${extra}`;
  }
  if (status === 404) {
    return `Không tìm thấy model Gemini đã chọn hoặc model đã ngừng hỗ trợ (HTTP 404). Hãy chuyển sang gemini-4-hydrogen hoặc bấm "Kiểm tra Key & tải model" trong Cài đặt.${extra}`;
  }
  return `Lỗi kết nối Gemini API (HTTP ${status}).${extra}`;
}

async function fetchWithApiKey(baseUrl, cleanKey, init = {}) {
  const headers = {
    ...(init.headers || {}),
    "x-goog-api-key": cleanKey,
  };
  try {
    return await fetch(baseUrl, { ...init, headers });
  } catch (err) {
    if (err?.name === "AbortError") throw err;
    // Fallback sang query param nếu môi trường chặn custom header x-goog-api-key qua CORS preflight
    const sep = baseUrl.includes("?") ? "&" : "?";
    const fallbackUrl = `${baseUrl}${sep}key=${encodeURIComponent(cleanKey)}`;
    return await fetch(fallbackUrl, {
      ...init,
      headers: { ...(init.headers || {}) },
    });
  }
}

export async function listAvailableModels(apiKey, { signal, onTtsModels } = {}) {
  const cleanKey = String(apiKey || "").trim();
  if (!cleanKey) {
    throw new Error("Bạn chưa nhập Gemini API Key (BYOK).");
  }
  const url = "https://generativelanguage.googleapis.com/v1beta/models";
  let res;
  try {
    res = await fetchWithApiKey(url, cleanKey, { method: "GET", signal });
  } catch (err) {
    if (err?.name === "AbortError") throw err;
    throw new Error("Không kết nối được tới máy chủ Google Gemini. Kiểm tra mạng Internet của bạn.");
  }

  if (!res.ok) {
    let errDetail = "";
    try {
      const json = await res.json();
      errDetail = json?.error?.message || "";
    } catch {
      errDetail = "";
    }
    const err = new Error(mapHttpError(res.status, errDetail));
    err.status = res.status;
    throw err;
  }

  const data = await res.json();
  const rawModels = Array.isArray(data?.models) ? data.models : [];

  if (typeof onTtsModels === "function") {
    const ttsSeen = new Set();
    const ttsModels = [];
    for (const m of rawModels) {
      const id = String(m?.name || "").replace(/^models\//, "");
      if (!id.startsWith("gemini-") || !/tts/i.test(id)) continue;
      const methods = Array.isArray(m?.supportedGenerationMethods) ? m.supportedGenerationMethods : [];
      if (!methods.includes("generateContent") || ttsSeen.has(id)) continue;
      ttsSeen.add(id);
      ttsModels.push({ id, displayName: m.displayName || id });
    }
    ttsModels.sort((a, b) => {
      const score = (id) => {
        if (/flash/i.test(id) && !/2\.5/i.test(id)) return 0;
        if (/flash/i.test(id)) return 1;
        if (/pro/i.test(id)) return 3;
        return 2;
      };
      const diff = score(a.id) - score(b.id);
      return diff !== 0 ? diff : b.id.localeCompare(a.id);
    });
    try {
      onTtsModels(ttsModels);
    } catch {
      // Ignore callback errors
    }
  }

  const preferredOrder = new Map(DEFAULT_MODEL_OPTIONS.map((m, i) => [m.id, i]));
  const models = rawModels
    .filter((m) => {
      const id = String(m?.name || "").replace(/^models\//, "");
      if (!id.startsWith("gemini-")) return false;
      if (EXCLUDED_MODEL_RE.test(id)) return false;
      const methods = Array.isArray(m?.supportedGenerationMethods) ? m.supportedGenerationMethods : [];
      return methods.includes("generateContent");
    })
    .map((m) => {
      const id = String(m.name).replace(/^models\//, "");
      return { id, displayName: m.displayName || id };
    });

  const seen = new Set();
  const unique = [];
  for (const m of models) {
    if (seen.has(m.id)) continue;
    seen.add(m.id);
    unique.push(m);
  }

  unique.sort((a, b) => {
    const ai = preferredOrder.has(a.id) ? preferredOrder.get(a.id) : 999;
    const bi = preferredOrder.has(b.id) ? preferredOrder.get(b.id) : 999;
    if (ai !== bi) return ai - bi;
    return b.id.localeCompare(a.id);
  });

  return unique;
}

export async function synthesizeGeminiTts({
  apiKey,
  model = DEFAULT_TTS_MODEL,
  text,
  voiceName = "Orus",
  styleCue = "",
  signal,
} = {}) {
  const cleanKey = String(apiKey || "").trim();
  if (!cleanKey) {
    throw new Error("Bạn chưa nhập Gemini API Key (BYOK).");
  }
  const cleanText = String(text || "").replace(/\s+/g, " ").trim();
  if (!cleanText) {
    throw new Error("Không có nội dung thoại để đọc.");
  }
  const resolvedModel = String(model || DEFAULT_TTS_MODEL).trim().replace(/^models\//, "") || DEFAULT_TTS_MODEL;
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    resolvedModel,
  )}:generateContent`;

  // Send ONLY the verbatim spoken text in contents so Gemini TTS never reads style cues aloud.
  void styleCue;
  const payload = {
    contents: [{ parts: [{ text: cleanText }] }],
    generationConfig: {
      responseModalities: ["AUDIO"],
      speechConfig: {
        voiceConfig: {
          prebuiltVoiceConfig: {
            voiceName: String(voiceName || "Orus").trim() || "Orus",
          },
        },
      },
    },
  };

  let res;
  try {
    res = await fetchWithApiKey(url, cleanKey, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal,
    });
  } catch (err) {
    if (err?.name === "AbortError") throw err;
    throw new Error("Không kết nối được tới Gemini TTS.");
  }

  if (!res.ok) {
    let errDetail = "";
    try {
      const json = await res.json();
      errDetail = json?.error?.message || "";
    } catch {
      errDetail = "";
    }
    const err = new Error(mapHttpError(res.status, errDetail));
    err.status = res.status;
    throw err;
  }

  const data = await res.json();
  const parts = data?.candidates?.[0]?.content?.parts || [];
  for (const part of parts) {
    const inline = part?.inlineData || part?.inline_data;
    if (inline?.data) {
      return {
        base64Data: String(inline.data),
        mimeType: String(inline.mimeType || inline.mime_type || "audio/L16;codec=pcm;rate=24000"),
      };
    }
  }
  throw new Error("Gemini TTS không trả về dữ liệu âm thanh.");
}

export async function streamGemini({
  apiKey,
  model = DEFAULT_FAST_MODEL,
  requestBody,
  onChunk,
  signal,
  temperature = 0.85,
  maxOutputTokens = 8192,
  skipMigration = false,
  responseMimeType = "",
  thinkingBudget = null,
}) {
  const cleanKey = String(apiKey || "").trim();
  if (!cleanKey) {
    throw new Error("Bạn chưa nhập Gemini API Key (BYOK). Hãy mở Cài đặt để thêm khóa cá nhân.");
  }
  const resolvedModel = skipMigration
    ? String(model || DEFAULT_FAST_MODEL).trim().replace(/^models\//, "")
    : migrateModelId(model);
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    resolvedModel,
  )}:streamGenerateContent?alt=sse`;

  const generationConfig = {
    temperature,
    topP: 0.95,
    maxOutputTokens,
  };
  if (responseMimeType) {
    generationConfig.responseMimeType = responseMimeType;
  }
  if (Number.isFinite(thinkingBudget) && thinkingBudget >= 0) {
    generationConfig.thinkingConfig = { thinkingBudget: Math.floor(thinkingBudget) };
  }

  const sendPost = async (cfg) => {
    const payload = {
      ...requestBody,
      generationConfig: cfg,
      safetySettings: SAFETY_SETTINGS,
    };
    try {
      return await fetchWithApiKey(url, cleanKey, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        signal,
      });
    } catch (err) {
      if (err.name === "AbortError") throw err;
      throw new Error("Không kết nối được tới máy chủ Google Gemini. Kiểm tra mạng Internet của bạn.");
    }
  };

  let res = await sendPost(generationConfig);
  // Automatic retry without thinkingConfig if a model rejects it with HTTP 400
  if (!res.ok && res.status === 400 && generationConfig.thinkingConfig) {
    const fallbackCfg = { ...generationConfig };
    delete fallbackCfg.thinkingConfig;
    res = await sendPost(fallbackCfg);
  }

  if (!res.ok) {
    let errDetail = "";
    try {
      const json = await res.json();
      errDetail = json?.error?.message || "";
    } catch {
      errDetail = "";
    }
    const err = new Error(mapHttpError(res.status, errDetail));
    err.status = res.status;
    throw err;
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder("utf-8");
  let sseBuffer = "";
  let fullText = "";
  let finishReason = null;

  const processSseLine = (line) => {
    if (!line.startsWith("data:")) return;
    const dataStr = line.slice(5).trim();
    if (!dataStr || dataStr === "[DONE]") return;
    try {
      const evt = JSON.parse(dataStr);
      if (evt?.promptFeedback?.blockReason) {
        const err = new Error("Nội dung tạm bị bộ lọc an toàn của Gemini chặn. Bạn có thể thử lại với văn phong điện ảnh tiết chế.");
        err.code = "SAFETY_BLOCK";
        throw err;
      }
      const cand = evt?.candidates?.[0];
      if (cand?.finishReason) finishReason = cand.finishReason;
      const textPart = (cand?.content?.parts || [])
        .filter((p) => typeof p.text === "string" && !p.thought)
        .map((p) => p.text)
        .join("");
      if (textPart) {
        fullText += textPart;
        if (onChunk) onChunk(textPart);
      }
    } catch (err) {
      if (err.code === "SAFETY_BLOCK") throw err;
    }
  };

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    sseBuffer += decoder.decode(value, { stream: true });
    const lines = sseBuffer.split(/\r?\n/);
    sseBuffer = lines.pop() || "";
    for (const line of lines) {
      processSseLine(line);
    }
  }

  sseBuffer += decoder.decode();
  if (sseBuffer.trim()) {
    for (const line of sseBuffer.split(/\r?\n/)) {
      processSseLine(line);
    }
  }

  if (finishReason === "SAFETY" && !fullText.trim()) {
    const err = new Error("Phản hồi bị bộ lọc an toàn của Gemini dừng giữa chừng. Hãy thử lại với văn phong điện ảnh tiết chế.");
    err.code = "SAFETY_BLOCK";
    throw err;
  }

  return { fullText, finishReason };
}

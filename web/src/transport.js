/**
 * NOCTURNE (2189) — Direct Gemini SSE Transport & Resilient Delta Stream Parser (Option A)
 * - Gọi thẳng 1 chặng HTTPS tới generativelanguage.googleapis.com bằng Key BYOK của người chơi.
 * - Bộ lọc stream ẩn tuyệt đối thẻ <!-- NOCTURNE_LEDGER_DELTA --> và JSON thô khỏi khung truyện.
 * - Chịu lỗi JSON thiếu ngoặc/cắt ngang mà không mất văn xuôi.
 */

export const DELTA_MARKER = "<!-- NOCTURNE_LEDGER_DELTA -->";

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
      const idx = raw.indexOf(DELTA_MARKER);
      if (idx >= 0) {
        markerFound = true;
        const deltaText = raw.slice(visibleLen, idx);
        visibleLen = idx;
        return deltaText;
      }
      // Giữ lại phần đuôi bằng độ dài marker - 1 để không bị lộ thẻ nếu marker bị cắt giữa 2 chunk SSE
      const safeEnd = Math.max(visibleLen, raw.length - (DELTA_MARKER.length - 1));
      const deltaText = raw.slice(visibleLen, safeEnd);
      visibleLen = safeEnd;
      return deltaText;
    },
    finalize() {
      const idx = raw.indexOf(DELTA_MARKER);
      if (idx < 0) {
        const trailing = raw.slice(visibleLen);
        visibleLen = raw.length;
        return {
          trailing,
          prose: raw.trim(),
          delta: null,
          parseWarning: null,
        };
      }
      const trailing = "";
      const prose = raw.slice(0, idx).trim();
      const tail = raw.slice(idx + DELTA_MARKER.length).trim();
      const { delta, parseWarning } = extractDeltaJson(tail);
      return { trailing, prose, delta, parseWarning };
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
  if (status === 400) return `Yêu cầu không hợp lệ (HTTP 400). Kiểm tra lại định dạng API Key hoặc model. ${detail || ""}`;
  if (status === 401 || status === 403) {
    return "API Key không hợp lệ hoặc chưa được cấp quyền Gemini API. Hãy kiểm tra lại khóa trong Cài đặt.";
  }
  if (status === 429) {
    return "Hạn mức API miễn phí tạm thời bị chạm (HTTP 429). Chờ khoảng 30 giây hoặc chuyển sang model gemini-2.5-flash.";
  }
  if (status === 404) {
    return "Không tìm thấy model Gemini đã chọn. Hãy chuyển sang gemini-2.5-flash hoặc gemini-2.5-pro.";
  }
  return `Lỗi kết nối Gemini API (HTTP ${status}). ${detail || ""}`;
}

export async function streamGemini({
  apiKey,
  model = "gemini-2.5-flash",
  requestBody,
  onChunk,
  signal,
  temperature = 0.85,
  maxOutputTokens = 2048,
}) {
  const cleanKey = String(apiKey || "").trim();
  if (!cleanKey) {
    throw new Error("Bạn chưa nhập Gemini API Key (BYOK). Hãy mở Cài đặt để thêm khóa cá nhân.");
  }
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model,
  )}:streamGenerateContent?alt=sse&key=${encodeURIComponent(cleanKey)}`;

  const payload = {
    ...requestBody,
    generationConfig: {
      temperature,
      topP: 0.95,
      maxOutputTokens,
    },
    safetySettings: SAFETY_SETTINGS,
  };

  let res;
  try {
    res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal,
    });
  } catch (err) {
    if (err.name === "AbortError") throw err;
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
    throw new Error(mapHttpError(res.status, errDetail));
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder("utf-8");
  let sseBuffer = "";
  let fullText = "";
  let finishReason = null;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    sseBuffer += decoder.decode(value, { stream: true });
    const lines = sseBuffer.split(/\r?\n/);
    sseBuffer = lines.pop() || "";

    for (const line of lines) {
      if (!line.startsWith("data:")) continue;
      const dataStr = line.slice(5).trim();
      if (!dataStr || dataStr === "[DONE]") continue;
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
          .filter((p) => typeof p.text === "string")
          .map((p) => p.text)
          .join("");
        if (textPart) {
          fullText += textPart;
          if (onChunk) onChunk(textPart);
        }
      } catch (err) {
        if (err.code === "SAFETY_BLOCK") throw err;
      }
    }
  }

  if (finishReason === "SAFETY" && !fullText.trim()) {
    const err = new Error("Phản hồi bị bộ lọc an toàn của Gemini dừng giữa chừng. Hãy thử lại với văn phong điện ảnh tiết chế.");
    err.code = "SAFETY_BLOCK";
    throw err;
  }

  return { fullText, finishReason };
}

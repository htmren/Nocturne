/**
 * NOCTURNE (2189) — Comm-Link Voice Call Finite State Machine
 * - States: idle -> dialing -> connected -> ended -> idle
 * - Guards every async callback with sessionToken to eliminate ghost replies/audio.
 * - Supports one zero-API-cost `if_silent` nudge after 22s of user silence.
 * - Never stores audio blobs in save data; emits compact transcript + summary on finish.
 */

const SILENT_NUDGE_MS = 22000;
const MIN_RING_MS = 1100;
const LINE_GAP_MS = 550;
const AUTO_HANGUP_DELAY_MS = 1200;
const DEFAULT_CALL_TIMEOUT_MS = 35000;
const DIAL_SLOW_HINT_MS = 6000;

function stripMarkdownNoise(str) {
  return String(str || "")
    .replace(/```(?:json)?/gi, "")
    .replace(/```/g, "")
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/^\s*[-*•]\s+/gm, "")
    .replace(/[*`]+/g, "")
    .trim();
}

const CALL_JSON_KEYS_RE = /"(?:should_?answer|decline_?reason|voice_?state|call_?summary|if_?silent|hang_?up|lines|tone)"\s*:/i;
const JSON_KV_LINE_RE = /^\s*["']?[a-zA-Z0-9_]+["']?\s*:/;

function looksLikeJsonScaffolding(str) {
  const s = String(str || "").trim();
  if (!s) return false;
  if (CALL_JSON_KEYS_RE.test(s)) return true;
  if (/^\s*\{/.test(s) && /"\s*:/.test(s)) return true;
  return false;
}

function unescapeJsonStringFragment(rawFrag) {
  const s = String(rawFrag || "");
  try {
    return JSON.parse(`"${s}"`);
  } catch {
    return s
      .replace(/\\n/g, " ")
      .replace(/\\r/g, " ")
      .replace(/\\t/g, " ")
      .replace(/\\"/g, '"')
      .replace(/\\\\/g, "\\");
  }
}

function extractScalarString(raw, key) {
  const re = new RegExp(`"${key}"\\s*:\\s*"((?:\\\\.|[^"\\\\])*)"`, "i");
  const m = raw.match(re);
  return m ? cleanLine(unescapeJsonStringFragment(m[1]), 220) : "";
}

function extractScalarBool(raw, key) {
  const re = new RegExp(`"${key}"\\s*:\\s*(true|false)`, "i");
  const m = raw.match(re);
  return m ? m[1].toLowerCase() === "true" : undefined;
}

function extractLinesArrayFromPartial(raw) {
  const arrMatch = raw.match(/"lines"\s*:\s*\[([\s\S]*?)(?:\]|$)/i);
  if (!arrMatch) return [];
  const body = arrMatch[1];
  const out = [];
  const completeRe = /"((?:\\.|[^"\\])*)"/g;
  let lastEnd = 0;
  let m;
  while ((m = completeRe.exec(body)) !== null) {
    lastEnd = completeRe.lastIndex;
    const cleaned = cleanLine(unescapeJsonStringFragment(m[1]), 260);
    if (cleaned) out.push(cleaned);
  }
  // Support a truncated final string literal inside `"lines": [ "...`
  const tail = body.slice(lastEnd).trim();
  const truncMatch = tail.match(/^,?\s*"((?:\\.|[^"\\])*)$/);
  if (truncMatch && truncMatch[1].trim().length >= 2) {
    const cleaned = cleanLine(unescapeJsonStringFragment(truncMatch[1]), 260);
    if (cleaned) out.push(cleaned);
  }
  return out.slice(0, 4);
}

function cleanLine(str, maxLen = 260) {
  return String(str || "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, maxLen);
}

function normalizeParsedObject(obj) {
  const shouldAnswer = obj.should_answer !== false;
  const declineReason = cleanLine(obj.decline_reason || "", 180);
  const voiceState = cleanLine(obj.voice_state || "", 160);
  const tone = cleanLine(obj.tone || "", 120);
  const ifSilent = cleanLine(obj.if_silent || "", 200);
  const hangUp = obj.hang_up === true;
  const callSummary = cleanLine(obj.call_summary || "", 220);

  let rawLines = [];
  if (Array.isArray(obj.lines)) {
    rawLines = obj.lines;
  } else if (typeof obj.lines === "string" && obj.lines.trim()) {
    rawLines = [obj.lines];
  } else if (typeof obj.text === "string" && obj.text.trim()) {
    rawLines = [obj.text];
  }

  const lines = rawLines
    .map((l) => cleanLine(l, 260))
    .filter(Boolean)
    .slice(0, 4);

  return {
    should_answer: shouldAnswer,
    decline_reason: declineReason,
    voice_state: voiceState,
    lines,
    tone,
    if_silent: ifSilent,
    hang_up: hangUp,
    call_summary: callSummary,
  };
}

export function parseCallJsonResponse(rawText) {
  const raw = String(rawText || "").trim();
  if (!raw) {
    return normalizeParsedObject({
      should_answer: true,
      lines: ["Alo? Đường truyền hơi chập chờn... cậu còn nghe thấy không?"],
    });
  }

  const fenced = raw.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1].trim() : raw;
  const start = candidate.indexOf("{");
  const end = candidate.lastIndexOf("}");

  if (start >= 0 && end > start) {
    const slice = candidate.slice(start, end + 1);
    const attempts = [slice, slice.replace(/,\s*([}\]])/g, "$1")];
    for (const jsonCandidate of attempts) {
      try {
        const parsed = JSON.parse(jsonCandidate);
        if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
          const normalized = normalizeParsedObject(parsed);
          if (!normalized.should_answer || normalized.lines.length > 0) {
            return normalized;
          }
        }
      } catch {
        // Try next recovery strategy
      }
    }
  }

  // Resilient partial JSON extraction (handles truncated streams without leaking JSON keys)
  const partialLines = extractLinesArrayFromPartial(candidate);
  const partialShouldAnswer = extractScalarBool(candidate, "should_answer");
  const partialDecline = extractScalarString(candidate, "decline_reason");
  const partialVoiceState = extractScalarString(candidate, "voice_state");
  const partialTone = extractScalarString(candidate, "tone");
  const partialIfSilent = extractScalarString(candidate, "if_silent");
  const partialHangUp = extractScalarBool(candidate, "hang_up");
  const partialSummary = extractScalarString(candidate, "call_summary");

  if (partialShouldAnswer === false || partialLines.length > 0) {
    return normalizeParsedObject({
      should_answer: partialShouldAnswer !== false,
      decline_reason: partialDecline,
      voice_state: partialVoiceState,
      lines: partialLines,
      tone: partialTone,
      if_silent: partialIfSilent,
      hang_up: partialHangUp === true,
      call_summary: partialSummary,
    });
  }

  // If output is truncated/malformed JSON scaffolding without dialogue lines, never leak raw keys
  if (looksLikeJsonScaffolding(candidate)) {
    return normalizeParsedObject({
      should_answer: true,
      voice_state: partialVoiceState,
      tone: partialTone,
      call_summary: partialSummary,
      lines: ["...Alo? Đường truyền vừa bị nhiễu một nhịp, cậu nhắc lại được không?"],
    });
  }

  const fallbackText = stripMarkdownNoise(candidate);
  const splitLines = fallbackText
    .split(/(?:\r?\n)+|(?<=[.!?…])\s+/)
    .map((s) => cleanLine(s, 260))
    .filter((s) => s && !/^[{}\[\]",:]+$/.test(s) && !JSON_KV_LINE_RE.test(s) && !CALL_JSON_KEYS_RE.test(s))
    .slice(0, 3);

  return normalizeParsedObject({
    should_answer: true,
    lines: splitLines.length ? splitLines : ["...Alo? Đường truyền vừa bị nhiễu một nhịp, cậu nhắc lại được không?"],
  });
}

function defaultState() {
  return {
    status: "idle", // idle | dialing | connected | ended
    slotId: null,
    npcId: null,
    npcName: "",
    npcColor: "",
    npcAvatar: "",
    analog: false,
    maxHeat: 0,
    startedAtText: "",
    durationSec: 0,
    voiceState: "",
    tone: "",
    transcript: [],
    isWaitingReply: false,
    endReason: "",
    summary: "",
    finalStatus: "", // connected | missed | cancelled | error
    errorMessage: "",
    activeModel: "",
    dialSlowHint: false,
    isSpeaking: false,
  };
}

export function createCallEngine({
  callGemini,
  callAudio,
  callTts,
  onStateChange,
  onCallFinished,
  onBeforeStart,
  onAfterEnd,
  timeoutMs = DEFAULT_CALL_TIMEOUT_MS,
} = {}) {
  const resolvedTimeoutMs = Math.max(50, Number(timeoutMs) || DEFAULT_CALL_TIMEOUT_MS);
  let state = defaultState();
  let sessionToken = 0;
  let abortCtrl = null;
  let durationTimer = 0;
  let silentTimer = 0;
  let hangupTimer = 0;
  let pendingTimers = new Set();
  let pendingSilentLine = "";
  let silentUsed = false;
  let activeContext = null;
  let beforeStartCalled = false;
  let finalized = false;

  function emit() {
    if (typeof onStateChange === "function") {
      onStateChange({
        ...state,
        transcript: state.transcript.slice(),
      });
    }
  }

  function scheduleTimer(fn, ms, token) {
    const id = setTimeout(() => {
      pendingTimers.delete(id);
      if (token !== sessionToken) return;
      fn();
    }, ms);
    pendingTimers.add(id);
    return id;
  }

  function clearAllTimers() {
    if (durationTimer) {
      clearInterval(durationTimer);
      durationTimer = 0;
    }
    if (silentTimer) {
      clearTimeout(silentTimer);
      silentTimer = 0;
    }
    if (hangupTimer) {
      clearTimeout(hangupTimer);
      hangupTimer = 0;
    }
    for (const id of pendingTimers) {
      clearTimeout(id);
    }
    pendingTimers.clear();
  }

  function resetSilentTimer(token) {
    if (silentTimer) {
      clearTimeout(silentTimer);
      silentTimer = 0;
    }
    if (state.status !== "connected" || state.isWaitingReply || !pendingSilentLine || silentUsed) {
      return;
    }
    silentTimer = setTimeout(() => {
      silentTimer = 0;
      if (token !== sessionToken || state.status !== "connected" || state.isWaitingReply || silentUsed) {
        return;
      }
      silentUsed = true;
      const line = pendingSilentLine;
      pendingSilentLine = "";
      state.transcript.push({ role: "npc", text: line, isNudge: true });
      callAudio?.playMessagePop?.();
      emit();
      if (callTts?.isEnabled?.()) {
        callTts.speak?.({
          text: line,
          npcId: state.npcId,
          tone: state.tone,
          analog: state.analog,
        });
      }
    }, SILENT_NUDGE_MS);
  }

  function startDurationClock(token) {
    if (durationTimer) clearInterval(durationTimer);
    durationTimer = setInterval(() => {
      if (token !== sessionToken || state.status !== "connected") {
        clearInterval(durationTimer);
        durationTimer = 0;
        return;
      }
      state.durationSec += 1;
      emit();
    }, 1000);
  }

  function abortInFlight() {
    if (abortCtrl) {
      try {
        abortCtrl.abort();
      } catch {
        // ignore
      }
      abortCtrl = null;
    }
  }

  function finalizeCall({ finalStatus, endReason, restoreAudio = true, persist = true }) {
    if (finalized) return;
    finalized = true;
    const prevSlotId = state.slotId;
    const prevRecord = {
      id: `CALL-${Date.now()}`,
      npc_id: state.npcId,
      npc_name: state.npcName,
      started_at: state.startedAtText,
      duration_sec: state.durationSec,
      status: finalStatus,
      summary: state.summary || endReason || (finalStatus === "missed" ? "Không nhấc máy." : ""),
      transcript: state.transcript
        .filter((t) => t && t.role !== "sys")
        .slice(-20)
        .map((t) => ({
          role: t.role === "user" ? "user" : "npc",
          text: cleanLine(t.text, 240),
        })),
    };

    clearAllTimers();
    abortInFlight();
    callAudio?.stopAll?.();
    callTts?.stop?.();

    state.status = "ended";
    state.isWaitingReply = false;
    state.isSpeaking = false;
    state.finalStatus = finalStatus;
    state.endReason = endReason || "";
    pendingSilentLine = "";
    emit();

    if (beforeStartCalled) {
      beforeStartCalled = false;
      onAfterEnd?.({ restoreAudio });
    }

    if (persist && prevSlotId && prevRecord.npc_id && typeof onCallFinished === "function") {
      onCallFinished({ slotId: prevSlotId, record: prevRecord });
    }
  }

  function revealLines(lines, token, onDone, { tone = "" } = {}) {
    if (!lines.length) {
      onDone?.();
      return;
    }

    const useTts = Boolean(callTts?.isEnabled?.());
    let linesRevealed = lines.length === 1;
    let ttsDone = !useTts;
    let finishCalled = false;

    const tryFinish = () => {
      if (finishCalled || !linesRevealed || !ttsDone) return;
      finishCalled = true;
      if (token !== sessionToken || state.status !== "connected") return;
      onDone?.();
    };

    state.transcript.push({ role: "npc", text: lines[0] });
    callAudio?.playMessagePop?.();
    emit();

    if (useTts) {
      Promise.resolve()
        .then(() =>
          callTts.speak({
            text: lines.join(" "),
            npcId: state.npcId,
            tone,
            analog: state.analog,
          }),
        )
        .catch(() => {})
        .finally(() => {
          if (token !== sessionToken || state.status !== "connected") return;
          ttsDone = true;
          tryFinish();
        });
    }

    if (lines.length === 1) {
      tryFinish();
      return;
    }

    lines.slice(1).forEach((line, idx) => {
      scheduleTimer(() => {
        if (token !== sessionToken || state.status !== "connected") return;
        state.transcript.push({ role: "npc", text: line });
        callAudio?.playMessagePop?.();
        emit();
        if (idx === lines.length - 2) {
          linesRevealed = true;
          tryFinish();
        }
      }, LINE_GAP_MS * (idx + 1), token);
    });
  }

  async function startCall({ slot, npc, pack, analog = false, maxHeat = 0, startedAtText = "", avatar = "" } = {}) {
    if (state.status === "dialing" || state.status === "connected") return false;
    if (!slot || !npc || typeof callGemini !== "function") return false;

    sessionToken += 1;
    const token = sessionToken;
    finalized = false;
    silentUsed = false;
    pendingSilentLine = "";
    clearAllTimers();
    abortInFlight();

    activeContext = { slot, npc, pack, analog: Boolean(analog), maxHeat: Number(maxHeat) || 0 };
    state = {
      ...defaultState(),
      status: "dialing",
      slotId: slot.id,
      npcId: npc.id,
      npcName: npc.name,
      npcColor: npc.color || "#b794f4",
      npcAvatar: avatar || "",
      analog: Boolean(analog),
      maxHeat: Number(maxHeat) || 0,
      startedAtText: startedAtText || slot?.ledger?.world_state?.time_24h || "08:30",
      isWaitingReply: true,
    };

    beforeStartCalled = true;
    onBeforeStart?.();
    callAudio?.unlock?.();
    callTts?.resetCallNotices?.();
    callTts?.stop?.();
    callAudio?.startRingtone?.({ analog: Boolean(analog) });
    emit();

    const dialStartAt = Date.now();
    abortCtrl = new AbortController();
    const myAbort = abortCtrl;
    let timedOut = false;

    scheduleTimer(() => {
      if (state.status === "dialing" && !state.dialSlowHint) {
        state.dialSlowHint = true;
        emit();
      }
    }, DIAL_SLOW_HINT_MS, token);

    const reqTimeoutId = setTimeout(() => {
      if (token !== sessionToken) return;
      timedOut = true;
      try {
        myAbort.abort();
      } catch {
        // ignore
      }
    }, resolvedTimeoutMs);

    try {
      const rawText = await callGemini({
        slot,
        npcId: npc.id,
        pack,
        callHistory: [],
        userUtterance: "",
        isOpening: true,
        signal: myAbort.signal,
        onModelSelected: (m) => {
          if (token === sessionToken) {
            state.activeModel = String(m || "");
            emit();
          }
        },
      });
      clearTimeout(reqTimeoutId);

      if (token !== sessionToken) return false;
      abortCtrl = null;

      const waitLeft = Math.max(0, MIN_RING_MS - (Date.now() - dialStartAt));
      if (waitLeft > 0) {
        await new Promise((resolve) => scheduleTimer(resolve, waitLeft, token));
      }
      if (token !== sessionToken) return false;

      const parsed = parseCallJsonResponse(rawText);
      if (parsed.voice_state) state.voiceState = parsed.voice_state;
      if (parsed.tone) state.tone = parsed.tone;
      if (parsed.call_summary) state.summary = parsed.call_summary;

      if (!parsed.should_answer) {
        callAudio?.playBusyTone?.();
        const reason = parsed.decline_reason || "Thuê bao hiện không thể nghe máy.";
        state.transcript.push({ role: "sys", text: reason });
        finalizeCall({ finalStatus: "missed", endReason: reason, restoreAudio: true, persist: true });
        return true;
      }

      callAudio?.playConnect?.();
      state.status = "connected";
      state.dialSlowHint = false;
      state.isWaitingReply = false;
      startDurationClock(token);
      emit();

      const openingLines = parsed.lines.length ? parsed.lines : ["Alo? Tôi nghe đây."];
      revealLines(
        openingLines,
        token,
        () => {
          if (token !== sessionToken || state.status !== "connected") return;
          if (parsed.hang_up) {
            hangupTimer = setTimeout(() => {
              if (token !== sessionToken || state.status !== "connected") return;
              callAudio?.playHangup?.();
              finalizeCall({
                finalStatus: "connected",
                endReason: `${state.npcName} đã cúp máy.`,
                restoreAudio: true,
                persist: true,
              });
            }, AUTO_HANGUP_DELAY_MS);
          } else if (parsed.if_silent) {
            pendingSilentLine = parsed.if_silent;
            silentUsed = false;
            resetSilentTimer(token);
          }
        },
        { tone: parsed.tone },
      );
      return true;
    } catch (err) {
      clearTimeout(reqTimeoutId);
      if (token !== sessionToken) return false;
      abortCtrl = null;
      if (timedOut) {
        callAudio?.playBusyTone?.();
        const msg = `Quá thời gian chờ phản hồi từ Gemini (${Math.max(1, Math.round(resolvedTimeoutMs / 1000))}s). Kiểm tra mạng hoặc đổi model nhanh hơn rồi bấm Gọi lại.`;
        state.errorMessage = msg;
        state.transcript.push({ role: "sys", text: msg });
        finalizeCall({ finalStatus: "error", endReason: "Quá thời gian kết nối.", restoreAudio: true, persist: false });
        return false;
      }
      if (err?.name === "AbortError") {
        return false;
      }
      callAudio?.playBusyTone?.();
      const msg = err?.message || "Không thể kết nối đường truyền Comm-Link.";
      state.errorMessage = msg;
      state.transcript.push({ role: "sys", text: msg });
      finalizeCall({ finalStatus: "error", endReason: msg, restoreAudio: true, persist: false });
      return false;
    }
  }

  async function sendUtterance(rawText) {
    if (state.status !== "connected" || state.isWaitingReply || !activeContext) return false;
    const text = cleanLine(rawText, 320);
    if (!text) return false;

    const token = sessionToken;
    if (silentTimer) {
      clearTimeout(silentTimer);
      silentTimer = 0;
    }
    pendingSilentLine = "";
    callTts?.stop?.();

    state.transcript.push({ role: "user", text });
    state.isWaitingReply = true;
    state.isSpeaking = false;
    state.errorMessage = "";
    emit();

    abortCtrl = new AbortController();
    const myAbort = abortCtrl;
    const historyForAi = state.transcript
      .filter((t) => t.role === "user" || t.role === "npc")
      .slice(0, -1);
    let timedOut = false;
    const reqTimeoutId = setTimeout(() => {
      if (token !== sessionToken) return;
      timedOut = true;
      try {
        myAbort.abort();
      } catch {
        // ignore
      }
    }, resolvedTimeoutMs);

    try {
      const rawReply = await callGemini({
        slot: activeContext.slot,
        npcId: activeContext.npc.id,
        pack: activeContext.pack,
        callHistory: historyForAi,
        userUtterance: text,
        isOpening: false,
        signal: myAbort.signal,
        onModelSelected: (m) => {
          if (token === sessionToken) {
            state.activeModel = String(m || "");
            emit();
          }
        },
      });

      if (token !== sessionToken || state.status !== "connected") return false;
      abortCtrl = null;
      state.isWaitingReply = false;

      const parsed = parseCallJsonResponse(rawReply);
      if (parsed.voice_state) state.voiceState = parsed.voice_state;
      if (parsed.tone) state.tone = parsed.tone;
      if (parsed.call_summary) state.summary = parsed.call_summary;

      const replyLines = parsed.lines.length ? parsed.lines : ["...Tôi vẫn đang nghe."];
      revealLines(
        replyLines,
        token,
        () => {
          if (token !== sessionToken || state.status !== "connected") return;
          if (parsed.hang_up) {
            hangupTimer = setTimeout(() => {
              if (token !== sessionToken || state.status !== "connected") return;
              callAudio?.playHangup?.();
              finalizeCall({
                finalStatus: "connected",
                endReason: `${state.npcName} đã cúp máy.`,
                restoreAudio: true,
                persist: true,
              });
            }, AUTO_HANGUP_DELAY_MS);
          } else if (parsed.if_silent) {
            pendingSilentLine = parsed.if_silent;
            silentUsed = false;
            resetSilentTimer(token);
          }
        },
        { tone: parsed.tone },
      );
      return true;
    } catch (err) {
      if (token !== sessionToken || state.status !== "connected") return false;
      abortCtrl = null;
      state.isWaitingReply = false;
      if (timedOut) {
        const msg = "Quá thời gian chờ phản hồi — thử nói lại hoặc kiểm tra mạng/model.";
        state.errorMessage = msg;
        state.transcript.push({ role: "sys", text: msg });
        emit();
        return false;
      }
      if (err?.name === "AbortError") {
        emit();
        return false;
      }
      const msg = err?.message || "Tín hiệu tạm nhiễu, thử nói lại nhé.";
      state.errorMessage = msg;
      state.transcript.push({ role: "sys", text: `Nhiễu tín hiệu: ${msg}` });
      emit();
      return false;
    } finally {
      clearTimeout(reqTimeoutId);
    }
  }

  function notifyUserTyping() {
    if (state.status !== "connected" || state.isWaitingReply) return;
    resetSilentTimer(sessionToken);
  }

  function hangUp() {
    if (state.status !== "dialing" && state.status !== "connected") return;
    const wasConnected = state.status === "connected";
    sessionToken += 1;
    callAudio?.playHangup?.();
    if (!wasConnected) {
      state.transcript.push({ role: "sys", text: "Bạn đã hủy cuộc gọi." });
      finalizeCall({
        finalStatus: "cancelled",
        endReason: "Bạn đã hủy cuộc gọi.",
        restoreAudio: true,
        persist: false,
      });
      return;
    }
    finalizeCall({
      finalStatus: "connected",
      endReason: "Đã kết thúc cuộc gọi.",
      restoreAudio: true,
      persist: true,
    });
  }

  function closeOverlay() {
    if (state.status === "dialing" || state.status === "connected") return false;
    clearAllTimers();
    activeContext = null;
    state = defaultState();
    emit();
    return true;
  }

  function forceTeardown({ restoreAudio = false } = {}) {
    sessionToken += 1;
    clearAllTimers();
    abortInFlight();
    callAudio?.stopAll?.();
    callTts?.stop?.();
    pendingSilentLine = "";
    silentUsed = false;
    finalized = true;
    activeContext = null;
    if (beforeStartCalled) {
      beforeStartCalled = false;
      onAfterEnd?.({ restoreAudio });
    }
    state = defaultState();
    emit();
  }

  function setSpeaking(flag) {
    const next = Boolean(flag);
    if (state.isSpeaking === next) return;
    state.isSpeaking = next;
    emit();
  }

  return {
    startCall,
    sendUtterance,
    notifyUserTyping,
    hangUp,
    closeOverlay,
    forceTeardown,
    setSpeaking,
    isActive: () => state.status === "dialing" || state.status === "connected",
    getStatus: () => state.status,
    getState: () => ({ ...state, transcript: state.transcript.slice() }),
  };
}

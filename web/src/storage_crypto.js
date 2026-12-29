/**
 * NOCTURNE (2189) — Storage & Crypto Layer (Option A · 100% Client-Side)
 * - IndexedDB local encrypted vault (NocturneVaultDB_v1 / store: vault)
 * - PBKDF2 (150,000 iterations, SHA-256) -> AES-GCM 256-bit
 * - Ephemeral RAM-only mode for shared/public computers
 * - Portable .nocsave (NOCTSAVE1) encrypted export/import
 */

const DB_NAME = "NocturneVaultDB_v1";
const STORE_NAME = "vault";
const RECORD_KEY = "primary_vault";
const PBKDF2_ITERATIONS = 150000;
const SAVE_FORMAT = "NOCTSAVE1";
const SAVE_VERSION = "2.5.0";

function bytesToBase64(bytes) {
  let binary = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

function base64ToBytes(b64) {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export async function deriveAesKey(pin, saltBytes, iterations = PBKDF2_ITERATIONS) {
  const enc = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    "raw",
    enc.encode(String(pin)),
    { name: "PBKDF2" },
    false,
    ["deriveKey"],
  );
  return crypto.subtle.deriveKey(
    {
      name: "PBKDF2",
      salt: saltBytes,
      iterations,
      hash: "SHA-256",
    },
    keyMaterial,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
}

export async function encryptPayloadWithKey(dataObj, key, saltB64, iterations = PBKDF2_ITERATIONS, meta = {}) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const plaintext = new TextEncoder().encode(JSON.stringify(dataObj));
  const cipherBuffer = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    key,
    plaintext,
  );
  return {
    format: SAVE_FORMAT,
    version: SAVE_VERSION,
    kdf: "PBKDF2-SHA256",
    iterations,
    salt: saltB64,
    iv: bytesToBase64(iv),
    ciphertext: bytesToBase64(new Uint8Array(cipherBuffer)),
    updatedAt: new Date().toISOString(),
    ...meta,
  };
}

export async function encryptPayload(dataObj, pin, meta = {}) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const key = await deriveAesKey(pin, salt, PBKDF2_ITERATIONS);
  return encryptPayloadWithKey(dataObj, key, bytesToBase64(salt), PBKDF2_ITERATIONS, meta);
}

export async function decryptPayload(envelope, pin) {
  if (!envelope || envelope.format !== SAVE_FORMAT || !envelope.salt || !envelope.iv || !envelope.ciphertext) {
    throw new Error("Định dạng kho dữ liệu hoặc tệp .nocsave không hợp lệ.");
  }
  const salt = base64ToBytes(envelope.salt);
  const iv = base64ToBytes(envelope.iv);
  const ciphertext = base64ToBytes(envelope.ciphertext);
  const iterations = Number(envelope.iterations) || PBKDF2_ITERATIONS;
  const key = await deriveAesKey(pin, salt, iterations);
  try {
    const plainBuffer = await crypto.subtle.decrypt(
      { name: "AES-GCM", iv },
      key,
      ciphertext,
    );
    return JSON.parse(new TextDecoder().decode(plainBuffer));
  } catch {
    throw new Error("Mã PIN không chính xác hoặc tệp dữ liệu đã bị chỉnh sửa.");
  }
}

function openVaultDb() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(new Error("Trình duyệt không hỗ trợ IndexedDB."));
      return;
    }
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error("Không thể mở IndexedDB."));
  });
}

export async function hasStoredVault() {
  try {
    const envelope = await readEncryptedVault();
    return Boolean(envelope);
  } catch {
    return false;
  }
}

export async function readEncryptedVault() {
  const db = await openVaultDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readonly");
    const store = tx.objectStore(STORE_NAME);
    const req = store.get(RECORD_KEY);
    req.onsuccess = () => {
      db.close();
      resolve(req.result || null);
    };
    req.onerror = () => {
      db.close();
      reject(req.error || new Error("Lỗi đọc kho mã hóa."));
    };
  });
}

export async function writeEncryptedVault(envelope) {
  const db = await openVaultDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    const store = tx.objectStore(STORE_NAME);
    const req = store.put(envelope, RECORD_KEY);
    req.onsuccess = () => {
      db.close();
      resolve(true);
    };
    req.onerror = () => {
      db.close();
      reject(req.error || new Error("Lỗi ghi kho mã hóa."));
    };
  });
}

export async function clearEncryptedVault() {
  const db = await openVaultDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    const store = tx.objectStore(STORE_NAME);
    const req = store.delete(RECORD_KEY);
    req.onsuccess = () => {
      db.close();
      resolve(true);
    };
    req.onerror = () => {
      db.close();
      reject(req.error || new Error("Lỗi xóa kho mã hóa."));
    };
  });
}

export function createEmptyVaultData(apiKey = "") {
  return {
    apiKey: apiKey.trim(),
    slots: [],
    prefs: {
      defaultModel: "gemini-4-hydrogen",
      skipWelcome: false,
      lastDistrict: "Midtown",
      safetyProfile: "balanced_adult_fiction",
      autoEpisodicSummary: true,
      callVoice: {
        mode: "gemini",
        telephoneFx: false,
        voices: {},
      },
    },
  };
}

export async function exportSlotNocsave(slotObj, pin) {
  const payload = {
    type: "nocturne_slot_backup",
    exported_at: new Date().toISOString(),
    slot: slotObj,
  };
  return encryptPayload(payload, pin, {
    slot_id: slotObj?.ledger?.session_meta?.slot_id || "unknown",
    slot_title: slotObj?.ledger?.session_meta?.slot_title || "Nocturne Slot",
  });
}

export async function importSlotNocsave(rawText, pin) {
  let envelope;
  try {
    envelope = JSON.parse(rawText);
  } catch {
    throw new Error("Tệp .nocsave không phải JSON hợp lệ.");
  }
  const decoded = await decryptPayload(envelope, pin);
  if (decoded?.slot?.ledger) {
    return decoded.slot;
  }
  if (decoded?.ledger) {
    return decoded;
  }
  throw new Error("Tệp .nocsave không chứa hồ sơ nhân vật hợp lệ.");
}

export function triggerFileDownload(filename, contentText, mime = "application/json") {
  const blob = new Blob([contentText], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function createVaultSession() {
  let sessionEpoch = 0;
  let persistChain = Promise.resolve();
  let state = {
    ephemeral: false,
    unlocked: false,
    pin: "",
    derivedKey: null,
    saltB64: "",
    iterations: PBKDF2_ITERATIONS,
    data: createEmptyVaultData(""),
  };

  return {
    get isUnlocked() {
      return state.unlocked;
    },
    get isEphemeral() {
      return state.ephemeral;
    },
    get data() {
      return state.data;
    },
    async initNew(pin, apiKey = "") {
      if (!/^\d{4,6}$/.test(String(pin))) {
        throw new Error("Mã PIN cần gồm 4 đến 6 chữ số.");
      }
      const salt = crypto.getRandomValues(new Uint8Array(16));
      const derivedKey = await deriveAesKey(String(pin), salt, PBKDF2_ITERATIONS);
      sessionEpoch += 1;
      state = {
        ephemeral: false,
        unlocked: true,
        pin: String(pin),
        derivedKey,
        saltB64: bytesToBase64(salt),
        iterations: PBKDF2_ITERATIONS,
        data: createEmptyVaultData(apiKey),
      };
      await this.persist();
      return state.data;
    },
    async unlock(pin) {
      const envelope = await readEncryptedVault();
      if (!envelope) {
        throw new Error("Chưa có kho dữ liệu cục bộ trên thiết bị này.");
      }
      if (!envelope.salt || !envelope.iv || !envelope.ciphertext || envelope.format !== SAVE_FORMAT) {
        throw new Error("Định dạng kho dữ liệu hoặc tệp .nocsave không hợp lệ.");
      }
      const saltBytes = base64ToBytes(envelope.salt);
      const iv = base64ToBytes(envelope.iv);
      const ciphertext = base64ToBytes(envelope.ciphertext);
      const iterations = Number(envelope.iterations) || PBKDF2_ITERATIONS;
      const derivedKey = await deriveAesKey(String(pin), saltBytes, iterations);
      let data;
      try {
        const plainBuffer = await crypto.subtle.decrypt(
          { name: "AES-GCM", iv },
          derivedKey,
          ciphertext,
        );
        data = JSON.parse(new TextDecoder().decode(plainBuffer));
      } catch {
        throw new Error("Mã PIN không chính xác hoặc tệp dữ liệu đã bị chỉnh sửa.");
      }
      const defaultPrefs = createEmptyVaultData("").prefs;
      const mergedPrefs = {
        ...defaultPrefs,
        ...(data.prefs || {}),
        callVoice: {
          ...defaultPrefs.callVoice,
          ...(data.prefs?.callVoice || {}),
          voices: {
            ...defaultPrefs.callVoice.voices,
            ...(data.prefs?.callVoice?.voices || {}),
          },
        },
      };
      sessionEpoch += 1;
      state = {
        ephemeral: false,
        unlocked: true,
        pin: String(pin),
        derivedKey,
        saltB64: envelope.salt,
        iterations,
        data: {
          ...createEmptyVaultData(""),
          ...data,
          prefs: mergedPrefs,
          slots: Array.isArray(data.slots) ? data.slots : [],
        },
      };
      return state.data;
    },
    startEphemeral(apiKey = "") {
      sessionEpoch += 1;
      state = {
        ephemeral: true,
        unlocked: true,
        pin: "",
        derivedKey: null,
        saltB64: "",
        iterations: PBKDF2_ITERATIONS,
        data: createEmptyVaultData(apiKey),
      };
      return state.data;
    },
    lock() {
      sessionEpoch += 1;
      state = {
        ephemeral: false,
        unlocked: false,
        pin: "",
        derivedKey: null,
        saltB64: "",
        iterations: PBKDF2_ITERATIONS,
        data: createEmptyVaultData(""),
      };
    },
    persist() {
      const epoch = sessionEpoch;
      if (!state.unlocked || state.ephemeral) {
        return Promise.resolve(false);
      }
      const run = async () => {
        if (!state.unlocked || state.ephemeral || epoch !== sessionEpoch) {
          return false;
        }
        const envelope = state.derivedKey && state.saltB64
          ? await encryptPayloadWithKey(state.data, state.derivedKey, state.saltB64, state.iterations)
          : await encryptPayload(state.data, state.pin);
        if (!state.unlocked || state.ephemeral || epoch !== sessionEpoch) {
          return false;
        }
        await writeEncryptedVault(envelope);
        return true;
      };
      const queued = persistChain.then(run, run);
      persistChain = queued.catch(() => {});
      return queued;
    },
    async exportSlot(slotObj) {
      if (state.ephemeral) {
        throw new Error("Phiên tạm RAM cần đặt mã PIN khi xuất tệp .nocsave.");
      }
      return exportSlotNocsave(slotObj, state.pin);
    },
    async exportSlotWithPin(slotObj, customPin) {
      if (!/^\d{4,6}$/.test(String(customPin))) {
        throw new Error("Mã PIN xuất tệp cần gồm 4 đến 6 chữ số.");
      }
      return exportSlotNocsave(slotObj, String(customPin));
    },
  };
}

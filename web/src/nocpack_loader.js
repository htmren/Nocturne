/**
 * NOCTURNE (2189) — .nocpack Dynamic Loader & Decoder
 * Khớp chính xác thuật toán đóng gói tại Noc_priv/scripts/build_public_sanitized.py:
 *   NOCTPACK1.<ACT>.<base64url(XOR(zlib.compress(json), sha256(salt::act)))>
 * Giải nén thuần trình duyệt bằng Web Crypto API + DecompressionStream('deflate').
 */

const PACK_SALT = "NOCTURNE_2189_STATIC_PACK_V2_5";
const PACK_PREFIX = "NOCTPACK1";
const ACT_FILES = {
  ACT_1: "./assets/packs/runtime_act1.nocpack",
  ACT_2: "./assets/packs/runtime_act2.nocpack",
  ACT_3: "./assets/packs/runtime_act3.nocpack",
};

const packCache = new Map();

function decodeBase64Url(b64url) {
  let b64 = b64url.trim().replace(/-/g, "+").replace(/_/g, "/");
  const mod = b64.length % 4;
  if (mod === 2) b64 += "==";
  else if (mod === 3) b64 += "=";
  else if (mod !== 0) throw new Error("Chuỗi Base64URL trong .nocpack bị hỏng.");
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

async function deriveMaskKey(salt, actName) {
  const input = new TextEncoder().encode(`${salt}::${actName}`);
  const hash = await crypto.subtle.digest("SHA-256", input);
  return new Uint8Array(hash);
}

async function inflateZlib(compressedBytes) {
  if (typeof DecompressionStream === "undefined") {
    throw new Error("Trình duyệt chưa hỗ trợ DecompressionStream('deflate'). Vui lòng dùng Chrome/Edge/Firefox/Safari bản mới.");
  }
  const stream = new Blob([compressedBytes]).stream().pipeThrough(new DecompressionStream("deflate"));
  const response = new Response(stream);
  return response.text();
}

export async function decodeNocpackText(encodedText, salt = PACK_SALT) {
  const trimmed = String(encodedText || "").trim();
  const firstDot = trimmed.indexOf(".");
  const secondDot = firstDot >= 0 ? trimmed.indexOf(".", firstDot + 1) : -1;
  if (firstDot < 0 || secondDot < 0) {
    throw new Error("Định dạng .nocpack không đúng chuẩn NOCTPACK1.");
  }
  const prefix = trimmed.slice(0, firstDot);
  const actName = trimmed.slice(firstDot + 1, secondDot);
  const b64url = trimmed.slice(secondDot + 1);
  if (prefix !== PACK_PREFIX) {
    throw new Error(`Tiền tố gói không hợp lệ: ${prefix}`);
  }

  const masked = decodeBase64Url(b64url);
  const key = await deriveMaskKey(salt, actName);
  const compressed = new Uint8Array(masked.length);
  for (let i = 0; i < masked.length; i += 1) {
    compressed[i] = masked[i] ^ key[i % key.length];
  }
  const jsonText = await inflateZlib(compressed);
  return JSON.parse(jsonText);
}

export async function loadActPack(actMode = "ACT_1") {
  const normalized = ACT_FILES[actMode] ? actMode : "ACT_1";
  if (packCache.has(normalized)) {
    return packCache.get(normalized);
  }
  const url = ACT_FILES[normalized];
  const res = await fetch(url, { cache: "no-cache" });
  if (!res.ok) {
    throw new Error(`Không tải được gói thế giới ${normalized} (HTTP ${res.status}).`);
  }
  const raw = await res.text();
  const payload = await decodeNocpackText(raw);
  packCache.set(normalized, payload);
  return payload;
}

export function clearPackCache() {
  packCache.clear();
}

export function parseAtlasLocations(packPayload) {
  const atlasMd = packPayload?.distilled_world?.["00_Atlas_40_Locations_Index"] || "";
  if (!atlasMd) return [];
  const districtMap = [
    { match: "## 1. AURELIA", district: "Aurelia" },
    { match: "## 2. MIDTOWN", district: "Midtown" },
    { match: "## 3. UNDERLINE", district: "Underline" },
    { match: "## 4. ZERO DISTRICT", district: "Zero District" },
    { match: "## 5. THE ETHER", district: "The Ether" },
  ];
  let currentDistrict = "Midtown";
  const locations = [];
  const rowRe = /^\|\s*`((?:AUR|MID|UND|ZRO|ETH)-[0-9]{2})`\s*\|\s*\*\*([^*]+)\*\*[^|]*\|\s*([^|]+)\|\s*([^|]+)\|\s*([^|]+)\|/;

  for (const line of atlasMd.split(/\r?\n/)) {
    for (const dm of districtMap) {
      if (line.startsWith(dm.match)) {
        currentDistrict = dm.district;
      }
    }
    const m = line.match(rowRe);
    if (m) {
      locations.push({
        id: m[1].trim(),
        name: m[2].trim(),
        district: currentDistrict,
        role_hours: m[3].trim(),
        access: m[4].trim(),
        notes: m[5].trim(),
      });
    }
  }
  return locations;
}

export function getAllSideGigs(packPayload) {
  const packs = packPayload?.world_packs || [];
  const list = [];
  for (const p of packs) {
    for (const g of p.side_gigs || []) {
      list.push({
        id: g.id,
        title: g.title,
        district: g.district,
        origin_location_id: g.origin_location_id,
        destination_location_id: g.destination_location_id || null,
        objective: g.objective,
        rewards: g.rewards || [],
      });
    }
  }
  return list;
}

export function getCoreInfluentialNpcs(packPayload) {
  return packPayload?.side_npcs?.core_influential_npcs || [];
}

export function getLocationLabel(packPayload, locationId) {
  const list = parseAtlasLocations(packPayload);
  const found = list.find((l) => l.id === locationId);
  if (found) return `${found.id} · ${found.name}`;
  for (const p of packPayload?.world_packs || []) {
    const sub = (p.sub_locations || []).find((s) => s.id === locationId);
    if (sub) return `${sub.id} · ${sub.name}`;
  }
  return locationId;
}

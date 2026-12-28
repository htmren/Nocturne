/**
 * NOCTURNE (2189) — YouTube IFrame Audio Helper (100% Client-Side)
 * - Parses YouTube single video and public playlist URLs (youtube.com, music.youtube.com, m.youtube.com, youtu.be)
 * - Lazily loads the official YouTube IFrame API once and safely chains ready callbacks
 * - Maps YouTube player error codes to clear Vietnamese messages
 */

const YT_HOST_RE = /^(?:(?:www|m|music)\.)?(?:youtube\.com|youtube-nocookie\.com|youtu\.be)$/i;
const YT_VIDEO_ID_RE = /^[A-Za-z0-9_-]{11}$/;
const YT_PLAYLIST_ID_RE = /^[A-Za-z0-9_-]{10,}$/;
const YT_DYNAMIC_MIX_RE = /^(?:RD(?!CLAK)|UL)/i;
const YT_PRIVATE_LISTS = new Set(["WL", "LL"]);
const YT_API_SRC = "https://www.youtube.com/iframe_api";

let ytApiPromise = null;

export function parseYouTubeUrl(rawUrl) {
  const trimmed = String(rawUrl || "").trim();
  if (!trimmed) {
    return { ok: false, error: "Vui lòng dán link bài hát hoặc playlist YouTube." };
  }

  const withScheme = /^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//.test(trimmed)
    ? trimmed
    : `https://${trimmed}`;

  let url;
  try {
    url = new URL(withScheme);
  } catch {
    return { ok: false, error: "Link không hợp lệ. Vui lòng kiểm tra lại địa chỉ YouTube." };
  }

  if (url.protocol !== "http:" && url.protocol !== "https:") {
    return { ok: false, error: "Chỉ hỗ trợ link YouTube bắt đầu bằng http:// hoặc https://." };
  }

  if (!YT_HOST_RE.test(url.hostname)) {
    return { ok: false, error: "Chỉ hỗ trợ link từ YouTube hoặc YouTube Music." };
  }

  const host = url.hostname.toLowerCase();
  const segments = url.pathname.split("/").filter(Boolean);
  let candidateVideoId = "";

  if (host === "youtu.be" || host.endsWith(".youtu.be")) {
    candidateVideoId = segments[0] || "";
  } else if (url.pathname === "/watch" || url.pathname === "/watch/") {
    candidateVideoId = url.searchParams.get("v") || "";
  } else if (
    segments.length >= 2 &&
    (segments[0] === "shorts" || segments[0] === "live" || segments[0] === "embed" || segments[0] === "v")
  ) {
    candidateVideoId = segments[1] || "";
  }

  const validVideoId = YT_VIDEO_ID_RE.test(candidateVideoId) ? candidateVideoId : "";
  const rawList = (url.searchParams.get("list") || "").trim();

  if (rawList) {
    const upperList = rawList.toUpperCase();
    if (YT_PRIVATE_LISTS.has(upperList)) {
      if (!validVideoId) {
        return {
          ok: false,
          error: "Playlist Xem sau hoặc Video đã thích ở chế độ riêng tư, không thể nhúng.",
        };
      }
    } else if (YT_DYNAMIC_MIX_RE.test(rawList)) {
      if (!validVideoId) {
        return {
          ok: false,
          error: "Mix tự động của YouTube không hỗ trợ nhúng. Hãy dùng link bài lẻ hoặc playlist công khai (list=PL...).",
        };
      }
    } else if (YT_PLAYLIST_ID_RE.test(rawList)) {
      const rawIndex = Number.parseInt(url.searchParams.get("index") || "", 10);
      const startIndex = Number.isFinite(rawIndex) && rawIndex > 0 ? rawIndex - 1 : 0;
      return {
        ok: true,
        kind: "yt-playlist",
        playlistId: rawList,
        videoId: validVideoId,
        startIndex,
        canonicalUrl: `https://www.youtube.com/playlist?list=${rawList}`,
        defaultTitle: `Playlist YouTube (${rawList.slice(0, 8)}...)`,
      };
    }
  }

  if (validVideoId) {
    return {
      ok: true,
      kind: "yt-video",
      videoId: validVideoId,
      playlistId: "",
      startIndex: 0,
      canonicalUrl: `https://www.youtube.com/watch?v=${validVideoId}`,
      defaultTitle: `YouTube (${validVideoId})`,
    };
  }

  return {
    ok: false,
    error: "Không tìm thấy ID bài hát hoặc playlist trong link YouTube này.",
  };
}

export function loadYouTubeIframeApi(timeoutMs = 12000) {
  if (typeof window === "undefined" || typeof document === "undefined") {
    return Promise.reject(new Error("Môi trường hiện tại không hỗ trợ YouTube IFrame API."));
  }
  if (window.YT && typeof window.YT.Player === "function") {
    return Promise.resolve(window.YT);
  }
  if (ytApiPromise) {
    return ytApiPromise;
  }

  ytApiPromise = new Promise((resolve, reject) => {
    let settled = false;
    let timer = null;

    const finish = (err, ytObj) => {
      if (settled) return;
      settled = true;
      if (timer) {
        clearTimeout(timer);
        timer = null;
      }
      if (err) {
        ytApiPromise = null;
        reject(err);
      } else {
        resolve(ytObj);
      }
    };

    const prevReady = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      if (typeof prevReady === "function") {
        try {
          prevReady();
        } catch {
          // Keep our loader unaffected by external ready handlers.
        }
      }
      if (window.YT && typeof window.YT.Player === "function") {
        finish(null, window.YT);
      } else {
        finish(new Error("YouTube IFrame API chưa sẵn sàng."));
      }
    };

    timer = setTimeout(() => {
      finish(new Error("Hết thời gian chờ tải YouTube IFrame API."));
    }, timeoutMs);

    const existing = document.querySelector(`script[src^="${YT_API_SRC}"]`);
    if (existing) {
      if (window.YT && typeof window.YT.Player === "function") {
        finish(null, window.YT);
      } else {
        existing.addEventListener("error", () => {
          finish(new Error("Không thể tải tập lệnh YouTube IFrame API."));
        }, { once: true });
      }
      return;
    }

    const script = document.createElement("script");
    script.src = YT_API_SRC;
    script.async = true;
    script.onerror = () => {
      finish(new Error("Không thể tải tập lệnh YouTube IFrame API."));
    };
    const head = document.head || document.getElementsByTagName("head")[0] || document.body;
    head.appendChild(script);
  });

  return ytApiPromise;
}

export function formatYouTubeError(code) {
  switch (Number(code)) {
    case 2:
      return "Link YouTube hoặc ID bài hát không hợp lệ.";
    case 5:
      return "Trình duyệt gặp lỗi khi phát video YouTube này.";
    case 100:
      return "Video hoặc playlist YouTube không tồn tại hoặc ở chế độ riêng tư.";
    case 101:
    case 150:
      return "Chủ kênh đã tắt quyền nhúng cho video YouTube này.";
    default:
      return `Không phát được nội dung YouTube này (mã lỗi ${code}).`;
  }
}

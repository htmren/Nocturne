/**
 * NOCTURNE (2189) — Upgraded Interactive Welcome Hub
 * Chứa trọn bộ 7 ý tưởng tương tác (100% Zero-Spoiler, không cần API Key):
 *   1. Hero "Tín hiệu 00:00:00" + Mưa cảng biển <canvas> + Nền chuyển mượt 5 đặc khu
 *   2. 5 Đặc khu mở rộng 2 tầng (Progressive Disclosure) + Lightbox Bản đồ Hidden Atlas
 *   3. Bộ chuyển thị giác 4 phân hạng Neural Link (Standard / Outdated / Modified / Unlinked)
 *   4. 5 Thẻ Nam chính kiểu "Hồ sơ dán kín" + Nút gạt xem thử MC Nữ / Nam / Phi nhị nguyên
 *   5. Thanh kéo tương tác "Thang truy vết Heat (0 -> 5)"
 *   6. Khối "Chơi thế nào?" (Nên vs Tránh) + Mini-Demo 1 lượt chơi thử offline
 *   7. Trắc nghiệm nhanh 3 câu (20s) nối thẳng vào màn Tạo Công Dân 3 bước
 */

import { CORE_CAST } from "./state_engine.js";

export const DISTRICT_SHOWCASE = [
  {
    id: "Midtown",
    color: "#2563eb",
    image: "./assets/images/districts/midtown.webp",
    tagline: "Trái tim hành chính & vịnh Grand Harbor đêm mưa cô-ban.",
    cost: "Phòng 850–1.100 Cr/tuần · Tàu 10 Cr",
    rhythm: "24/24 · Sương muối dày 05:30 & đêm khuya",
    spots: ["MID-01 · Trụ sở BDC HQ", "MID-02 · Viện Thần kinh Hale", "MID-05 · Tiệm băng The Silent Reel"],
    curfew: "Chốt MID-07 siết hành lý lúc 21:00–05:00.",
    rumor: "Vài cư dân khu Đông gần đây than mất ngủ nhẹ và thoáng quên lý do mình ghé quán khuya.",
  },
  {
    id: "Aurelia",
    color: "#f59e0b",
    image: "./assets/images/districts/aurelia.webp",
    tagline: "Đỉnh tháp cẩm thạch trắng trên mây, ánh vàng mật ong vô trùng.",
    cost: "Trà thủ công 180–240 Cr · Biệt thự 3.500+ Cr",
    rhythm: "Hoàng hôn nhân tạo bật đúng 17:30 mỗi ngày",
    spots: ["AUR-01 · Tháp Kính Ardent", "AUR-02 · Đại sảnh Hiến chương", "AUR-04 · Quán trà The Stray Spire"],
    curfew: "Khách thông hành tạm rời khỏi đặc khu trước 23:00; cấm Modified Link.",
    rumor: "Nhật ký trạm cáp bảo trì ghi nhận vài chuyến chạy đêm muộn không kèm báo cáo sửa trụ khiên.",
  },
  {
    id: "Underline",
    color: "#ff6b2b",
    image: "./assets/images/districts/underline.webp",
    tagline: "Tầng ngầm B-12 dưới gầm cầu Midtown, neon cam và sóng analog.",
    cost: "Tô mì nóng 18–25 Cr · Phòng 250–350 Cr/tuần",
    rhythm: "Đông đặc từ 20:00 đến 03:00 sáng",
    spots: ["UND-02 · Chợ Linh Kiện Cầu Ngầm", "UND-03 · Hẻm Mì Đêm", "UND-07 · Bar analog Static 404"],
    curfew: "Không giới nghiêm hành chính, nhưng có nhiều điểm chết sóng và rủi ro đường phố.",
    rumor: "Dân chợ đen rỉ tai về vài cuộn băng cũ phát tiếng rít 404Hz lạ từ đêm gió lạnh.",
  },
  {
    id: "Zero District",
    color: "#a78bfa",
    image: "./assets/images/districts/zero_district.webp",
    tagline: "Tàn tích năm 2179 ngoài tầm sóng, cỏ dại phát sáng tím bạc.",
    cost: "Đi nhờ xuồng rìa vịnh 80–150 Cr",
    rhythm: "Vùng đệm hợp pháp mở 06:00–20:00",
    spots: ["ZRO-02 · Vành đai rào chắn", "ZRO-06 · Lán thu hái thực vật", "ZRO-07 · Hải đăng tắt sóng"],
    curfew: "Drone tuần tra ngoại vi quét nhiệt mỗi 40 phút quanh hàng rào.",
    rumor: "Nhật ký đất vùng rìa ghi nhận thảm cỏ lân tinh đang âm thầm lan ra ngoài hàng rào thép.",
  },
  {
    id: "The Ether",
    color: "#8b5cf6",
    image: "./assets/images/districts/the_ether.webp",
    tagline: "Không gian số không trọng lực ánh oải hương, nơi cư trú của ECHO.",
    cost: "Đảo tĩnh lặng 40 Cr/giờ · Buồng MID-10: 15 Cr/15p",
    rhythm: "Bảo trì quét lỗi định kỳ lúc 03:00–03:15",
    spots: ["ETH-03 · Quảng trường Giao thức", "ETH-04 · Hành lang dữ liệu", "ETH-06 · Văn phòng xác minh ECHO"],
    curfew: "Người Unlinked vẫn truy cập được qua buồng quang học MID-10.",
    rumor: "Một vài ECHO dân sự gần đây xuất hiện độ trễ nửa giây khi nghe câu hỏi ngoài kịch bản.",
  },
];

const LINK_PROFILES = {
  Standard: {
    cls: "link-sim-standard",
    badge: "HUD SỐ · ĐỒNG BỘ MƯỢT",
    pros: ["Ngủ chỉ 1–2 giờ/đêm, vào The Ether tức thì", "Thanh toán Credits & nhận tin Comm-Link mọi nơi", "Được phép lên thẳng Aurelia bằng vé thông hành"],
    cons: ["Nằm trọn dưới radar giám sát đồng bộ BDC", "Tích tụ Neural Load khi chạm vùng nhiễu sóng", "Dễ bị gắn cờ từ xa nếu Heat tăng cao"],
    sample: "SYNC: OK · MID-05 · Neural Load 1/5 · Gió vịnh 17°C",
  },
  Outdated: {
    cls: "link-sim-outdated",
    badge: "ĐỜI CŨ · TRỄ NHỊP NHẸ",
    pros: ["Chi phí duy trì rẻ, phổ biến với dân lao động & sinh viên", "Lọt vào các tầng trung lưu và Midtown tự nhiên", "Đôi khi vô tình bắt được vệt log trễ hiếm gặp"],
    cons: ["Quá nhiệt nhẹ sau gáy khi hoạt động dài giờ", "Trễ kết nối trong Ether giờ cao điểm", "Hạn chế tiếp cận các khu phân tầng bảo mật cao"],
    sample: "PING: 420ms · Đang đồng bộ lại... [Cảnh báo ấm gáy]",
  },
  Modified: {
    cls: "link-sim-modified",
    badge: "BẺ KHÓA · CHẶN ĐỊNH VỊ",
    pros: ["Chặn theo dõi trực tiếp của cổng quét BDC thông thường", "Tự do giao dịch sâu tại chợ đen Underline & ETH-05", "Thân thiện với phần cứng lậu và lọc sóng 404Hz"],
    cons: ["Cấm tuyệt đối vào Aurelia — báo động đỏ tại cổng", "Gây đau đầu & nhiễu thị giác cam khi thiếu bảo trì", "Bị xử phạt nặng nếu lộ diện trước kiểm tra đêm MID-07"],
    sample: "MASK: ON // ERR-404 · Chặn truy vết tầng ngầm",
  },
  Unlinked: {
    cls: "link-sim-unlinked",
    badge: "ANALOG · KHÔNG CẤY CHIP",
    pros: ["Miễn nhiễm 100% Neural Load và mọi đợt quét sóng từ xa", "Hợp pháp hoàn toàn theo Hiến chương Đặc khu 2118", "Tư duy & hồ sơ giấy mực nằm ngoài điểm nhìn hệ thống"],
    cons: ["Dùng tiền mặt, thẻ giấy và sổ tay vật lý", "Muốn vào The Ether phải thuê buồng quang học MID-10", "Không nhận tin nhắn thần kinh từ xa"],
    sample: "Sổ giấy #04 · 22:15 · Tiền mặt: 520 Cr · Không có tín hiệu số.",
  },
};

const CAST_GENDER_PREVIEW = {
  "NPC-CORE-ADRIAN-VOSS": {
    portrait: "./assets/images/characters/adrian_portrait.webp",
    Female: 'Giữ khoảng cách lịch sự, đặt ly trà lên mặt bàn trước thay vì chạm tay: "Ngoài vịnh gió lạnh. Cô cầm đi—tôi quen uống nguội rồi."',
    Male: 'Phong thái đồng sự ít giữ kẽ, sẵn sàng trú mưa chung & ném áo khoác khô: "Cậu cầm đi—đừng để ướt hồ sơ mai lại phải làm lại."',
    NonBinary: 'Tôn trọng tuyệt đối không gian riêng, chỉnh nhẹ dây đồng hồ: "Bạn giữ ly này đi. Có cần tôi kiểm tra lại tuyến tàu cuối không?"',
  },
  "NPC-CORE-KAEL": {
    portrait: "./assets/images/characters/kael_portrait.webp",
    Female: 'Miệng trêu lả lướt nhưng tay giấu gọn trong túi áo giữ lễ: "Cá năm mươi Credits không? Thua thì cô bao mì cay nhé."',
    Male: 'Chiến hữu tầng ngầm thoải mái huých vai, ném lon nước cho bắt: "Ngồi sát vào đây cậu, chia đôi tai nghe đỡ nghe tiếng mưa rè."',
    NonBinary: 'Trêu đùa ngang hàng, gõ hai ngón tay lên tai nghe rủ nghe chung: "Bạn nghĩ mối hàn này xấu à? Thử đoán xem nó chạy bền bao lâu."',
  },
  "NPC-CORE-LUCIEN-ARDENT": {
    portrait: "./assets/images/characters/lucien_portrait.webp",
    Female: 'Nghi thức quý ông sang trọng, kéo ghế giữ khoảng cách từ trên xuống: "Trà vùng đệm hơi đắng. Cô thử xem có hợp khẩu vị không."',
    Male: 'Đối đãi ngang tầm như kỳ phùng địch thủ, cởi vest mời rượu đêm: "Không cần giữ lễ khách sáo thế đâu, cậu phản biện tôi nghe thử xem."',
    NonBinary: 'Hứng thú trước sự độc bản nằm ngoài khung chuẩn mực Aurelia: "Tôi thích cách bạn không vội khen. Nói thẳng lỗi trong bản thảo đi."',
  },
  "NPC-CORE-VINCENT-HALE": {
    portrait: "./assets/images/characters/vincent_portrait.webp",
    Female: 'Ranh giới y đức chuẩn mực, luôn lùi nửa bước khi đưa túi chườm: "Hành lang lạnh lắm, cô giữ ấm tay trước nhé."',
    Male: 'Cởi mở như tri kỷ đồng giới ngồi hóng gió vịnh sau ca trực: "Hôm nay cậu lại thức khuya à? Ăn tạm viên kẹo gừng đi."',
    NonBinary: 'Lắng nghe thấu cảm không phán xét, xin phép bằng ánh mắt trước khi chăm sóc: "Bạn trông khá mệt. Muốn ngồi nghỉ năm phút ở đây không?"',
  },
  "NPC-CORE-SOREN-VALE": {
    portrait: "./assets/images/characters/soren_portrait.webp",
    Female: 'Giữ một khoảng dừng lịch sự theo giao thức xã hội EVE: "Tôi nhớ hai tuần trước cô thích vé tàu in lệch. Tôi giữ lại cho cô."',
    Male: 'Gần như không có rào cản vật lý ban đầu khi đối chiếu thông số cơ thể nam: "Nhiệt độ cổ tay cậu tăng 0,8 độ. Tôi đo thử thêm lần nữa nhé?"',
    NonBinary: 'Đồng điệu triết học sâu sắc ngay từ lần gặp đầu: "Bản dạng của bạn vượt ngoài khung nhị nguyên. Tôi thấy điều đó rất đáng lưu lại."',
  },
};

const HEAT_STAGES = [
  { level: 0, label: "Cấp 1 · Bình thường", color: "#10b981", msg: "📩 Chủ nhà container UND-08: Tiền thuê tuần này đến hạn tối thứ Sáu nhé." },
  { level: 1, label: "Cấp 1 · Đời thường", color: "#3b82f6", msg: "🧾 Biên lai chốt MID-07: Kiểm tra hành lý thông thường. Phí giữ băng trễ: 20 Cr." },
  { level: 2, label: "Cấp 2 · Dằn mặt ngầm", color: "#f59e0b", msg: "⚠ Thông báo tự động: Ví Credits tạm đóng băng xác minh 48 giờ. Bậc thông hành tạm hạ." },
  { level: 3, label: "Cấp 3 · Bắt đầu truy vết", color: "#f97316", msg: "⚠ Thư không ghi tên người gửi: 'Mời bạn tham gia buổi trị liệu giấc ngủ tự nguyện tối nay.'" },
  { level: 4, label: "Cấp 3 · Toan tính cấp cao", color: "#ef4444", msg: "🛑 Cảnh báo: Hồ sơ cá nhân xuất hiện log chỉnh sửa bất thường tại BDC. Có người đang bám theo." },
  { level: 5, label: "Cấp 4 · Cờ đỏ sinh tử", color: "#dc2626", msg: "🚨 CỜ ĐỎ LIÊN PHÂN KHU: Lệnh truy tìm ngầm kích hoạt. Chuẩn bị đánh lạc hướng hoặc rời khỏi khu vực!" },
];

const MINI_DEMO_CHOICES = [
  {
    id: "listen",
    label: "Ngồi im nghe lỏm bàn bên",
    resultText:
      "*Hơi nước từ tô mì cay bốc mờ mặt kính. Bạn hạ thấp chén xuống, giữ nguyên ánh nhìn vào đôi đũa gỗ.*\n\nNgười đàn ông bàn bên hạ giọng: \"Từ hôm nhận cái đèn ngủ miễn phí ở khu container, vợ tôi ngủ ngon lắm... nhưng sáng nay lại quên mất hôm qua mình đã cãi nhau chuyện gì.\"\n\n*Đèn bàn bên cạnh bỗng chớp đúng một nhịp ngắn trước khi ổn định lại.*",
    delta: "Credits: -20 Cr · Manh mối chưa kiểm chứng: +1 · Heat (BDC): 0/5",
  },
  {
    id: "ask",
    label: "Bắt chuyện thẳng với họ",
    resultText:
      "*Bạn đẩy nhẹ ghế hỏi han tự nhiên. Cả hai người bàn bên khựng lại nửa giây nhìn nhau.*\n\n\"Đèn từ dự án thiện nguyện ấy mà, có gì đâu...\" — giọng gã kia bỗng lịch sự đến lạ lùng. Rời khỏi hẻm, bạn thoáng thấy bóng một chiếc áo khoác sạch sẽ đứng gần đầu cầu quay mặt đi.",
    delta: "Credits: -20 Cr · Manh mối: +1 · Heat (Ardent): 0 → 1/5",
  },
  {
    id: "leave",
    label: "Kệ họ, ăn xong ra chợ linh kiện",
    resultText:
      "*Bạn không can dự vào chuyện người lạ, trả 20 Credits rồi kéo cao cổ áo bước ra khỏi hẻm hơi nước.*\n\nỞ Nocturne, đôi khi biết giữ im lặng là cách sống sót rẻ nhất. Đèn lồng cam soi ướt lối đi dẫn sang Chợ Linh Kiện Cầu Ngầm (UND-02), tiếng nhạc analog rè rè vọng ra từ cuối ngõ.",
    delta: "Credits: -20 Cr · Giữ bình an (Heat: 0/5) · Mở hướng UND-02",
  },
];

const QUIZ_QUESTIONS = [
  {
    q: "1. Đêm mưa mất điện cục bộ, phản xạ đầu tiên của bạn là gì?",
    opts: [
      { label: "Kiểm tra sổ giấy & nguồn dự phòng", key: "mid" },
      { label: "Ra ban công ngó xuống chợ đêm đang lên đèn", key: "und" },
      { label: "Ngồi yên quan sát ai là người hưởng lợi", key: "aur" },
      { label: "Thấy tĩnh lặng lạ thường và muốn ghi lại", key: "eth" },
    ],
  },
  {
    q: "2. Bạn đối diện thế nào với công nghệ cấy ghép thần kinh?",
    opts: [
      { label: "Dùng bản chuẩn cho tiện công việc", key: "Standard" },
      { label: "Xài bản cũ hoặc tự bẻ khóa né giám sát", key: "Modified" },
      { label: "Tuyệt đối không cấy gì vào cơ thể mình", key: "Unlinked" },
    ],
  },
  {
    q: "3. Điều gì khiến bạn chịu bước vào một vụ điều tra nguy hiểm?",
    opts: [
      { label: "Dấu vết bất thường đe dọa trực tiếp mình", key: "System" },
      { label: "Ký ức hoặc mốc thời gian không khớp", key: "Temporal" },
      { label: "Sự tò mò về một con người hoặc bí mật", key: "Relational" },
    ],
  },
];

function escapeHtml(str) {
  return String(str ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function startHeroRainCanvas(canvas) {
  if (!canvas) return () => {};
  const ctx = canvas.getContext("2d");
  let rafId = 0;
  let drops = [];
  let ready = false;

  function resize() {
    const rect = canvas.getBoundingClientRect();
    const w = Math.floor(rect.width || canvas.clientWidth || 0);
    const h = Math.floor(rect.height || canvas.clientHeight || 0);
    if (w < 10 || h < 10) {
      ready = false;
      return;
    }
    if (ready && canvas.width === w && canvas.height === h) return;
    canvas.width = w;
    canvas.height = h;
    ready = true;
    const count = Math.min(85, Math.max(28, Math.floor(w / 18)));
    drops = Array.from({ length: count }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      len: 10 + Math.random() * 18,
      speed: 3.5 + Math.random() * 5,
      alpha: 0.08 + Math.random() * 0.16,
      isDust: Math.random() < 0.16,
    }));
  }

  function tick() {
    const cw = canvas.clientWidth || 0;
    const ch = canvas.clientHeight || 0;
    if (!ready || (cw >= 10 && ch >= 10 && (canvas.width !== cw || canvas.height !== ch))) {
      resize();
    }
    if (!ready) {
      rafId = requestAnimationFrame(tick);
      return;
    }
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (const d of drops) {
      if (d.isDust) {
        ctx.fillStyle = `rgba(167, 139, 250, ${d.alpha * 1.3})`;
        ctx.beginPath();
        ctx.arc(d.x, d.y, 1.3, 0, Math.PI * 2);
        ctx.fill();
        d.y -= 0.25;
        d.x += Math.sin(d.y * 0.02) * 0.2;
        if (d.y < 0) d.y = canvas.height;
      } else {
        ctx.strokeStyle = `rgba(186, 214, 255, ${d.alpha})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(d.x, d.y);
        ctx.lineTo(d.x - 1.5, d.y + d.len);
        ctx.stroke();
        d.y += d.speed;
        d.x -= 0.4;
        if (d.y > canvas.height) {
          d.y = -d.len;
          d.x = Math.random() * (canvas.width + 80);
        }
      }
    }
    rafId = requestAnimationFrame(tick);
  }

  const ro = typeof ResizeObserver === "function" ? new ResizeObserver(resize) : null;
  if (ro) ro.observe(canvas);
  resize();
  tick();
  window.addEventListener("resize", resize);
  return () => {
    cancelAnimationFrame(rafId);
    window.removeEventListener("resize", resize);
    if (ro) ro.disconnect();
  };
}

function startGlitchClock(el) {
  if (!el) return () => {};
  let tickCount = 0;
  function update() {
    tickCount += 1;
    // Cứ mỗi 16 giây thoáng khựng 1 giây tại 00:00:00 gợi chủ đề The Uncounted Second
    if (tickCount % 16 === 0) {
      el.textContent = "00:00:00";
      el.classList.add("glitch");
      return;
    }
    el.classList.remove("glitch");
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, "0");
    const mm = String(now.getMinutes()).padStart(2, "0");
    const ss = String(now.getSeconds()).padStart(2, "0");
    el.textContent = `${hh}:${mm}:${ss}`;
  }
  update();
  const id = setInterval(update, 1000);
  return () => clearInterval(id);
}

export function initWelcomeHub({ onDistrictChange, onOpenLightbox, onApplyQuizPreset }) {
  let activeGenderPreview = "Female";
  let activeLinkSim = "Standard";
  let expandedDistricts = new Set();
  let quizAnswers = { dist: "mid", link: "Unlinked", anom: "System" };

  // Preload 5 ảnh nền đặc khu để đổi nền mượt, không nhấp nháy
  DISTRICT_SHOWCASE.forEach((d) => {
    const im = new Image();
    im.src = d.image;
  });

  const heroBg = document.getElementById("welcomeHeroBg");
  const setHeroDistrict = (distId) => {
    const info = DISTRICT_SHOWCASE.find((d) => d.id === distId) || DISTRICT_SHOWCASE[0];
    if (heroBg) {
      heroBg.style.backgroundImage = `url("${info.image}")`;
    }
    if (onDistrictChange) onDistrictChange(info.id);
    document.querySelectorAll("[data-preview-district]").forEach((card) => {
      card.classList.toggle("active", card.dataset.previewDistrict === info.id);
    });
  };

  // 1. Rain Canvas & 00:00:00 Clock
  startHeroRainCanvas(document.getElementById("heroRainCanvas"));
  startGlitchClock(document.getElementById("heroSyncClock"));
  setHeroDistrict(document.body.dataset.district || "Midtown");

  // Jump links in Hero TOC
  document.querySelectorAll("[data-scroll-to]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = document.getElementById(btn.dataset.scrollTo);
      if (target) target.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  });

  // 2. 5 Districts (2-Tier Progressive Disclosure)
  const distWrap = document.getElementById("welcomeDistricts");
  function renderDistricts() {
    if (!distWrap) return;
    distWrap.innerHTML = DISTRICT_SHOWCASE.map((d) => {
      const open = expandedDistricts.has(d.id);
      const isActive = document.body.dataset.district === d.id;
      return `
        <article class="district-card corner-frame ${isActive ? "active" : ""}" data-preview-district="${d.id}">
          <div class="district-thumb" style="background-image:url('${d.image}')">
            <span class="district-pill" style="border-color:${d.color};color:${d.color}">${escapeHtml(d.id)}</span>
          </div>
          <div class="district-body">
            <p class="muted" style="margin:0;font-size:0.84rem">${escapeHtml(d.tagline)}</p>
            <div class="mono-dim" style="margin-top:0.35rem">${escapeHtml(d.cost)}</div>
            <button type="button" class="expand-toggle" data-toggle-dist="${d.id}">
              ${open ? "Thu gọn sổ tay ⌃" : "Mở sổ tay đặc khu ⌄"}
            </button>
            ${
              open
                ? `<div class="district-detail">
                    <div class="mono-dim">Nhịp 24/24: ${escapeHtml(d.rhythm)}</div>
                    <ul class="list-tight">${d.spots.map((s) => `<li>${escapeHtml(s)}</li>`).join("")}</ul>
                    <div class="detail-note"><strong>Giới nghiêm:</strong> ${escapeHtml(d.curfew)}</div>
                    <div class="detail-note"><em>Tin đồn phố:</em> ${escapeHtml(d.rumor)}</div>
                  </div>`
                : ""
            }
          </div>
        </article>`;
    }).join("");

    distWrap.querySelectorAll("[data-preview-district]").forEach((card) => {
      card.addEventListener("click", (e) => {
        if (e.target.closest("[data-toggle-dist]")) return;
        setHeroDistrict(card.dataset.previewDistrict);
      });
    });
    distWrap.querySelectorAll("[data-toggle-dist]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        const id = btn.dataset.toggleDist;
        if (expandedDistricts.has(id)) expandedDistricts.delete(id);
        else expandedDistricts.add(id);
        setHeroDistrict(id);
        renderDistricts();
      });
    });
  }
  renderDistricts();

  // Atlas Lightbox Trigger
  const atlasCard = document.getElementById("atlasLightboxCard");
  if (atlasCard && onOpenLightbox) {
    atlasCard.onclick = () =>
      onOpenLightbox(
        "./assets/images/maps/nocturne_atlas_map.webp",
        "Nocturne Hidden Atlas 2189 — Địa hình 5 đặc khu & Vịnh Grand Harbor",
      );
  }

  // 3. Neural Link 4-mode Simulator
  const linkSimWrap = document.getElementById("linkSimBox");
  function renderLinkSim() {
    if (!linkSimWrap) return;
    const p = LINK_PROFILES[activeLinkSim];
    linkSimWrap.className = `link-sim-card ${p.cls}`;
    linkSimWrap.innerHTML = `
      <div class="link-sim-tabs">
        ${Object.keys(LINK_PROFILES)
          .map(
            (k) =>
              `<button type="button" class="chip-btn ${k === activeLinkSim ? "active" : ""}" data-sim-link="${k}">${k}</button>`,
          )
          .join("")}
      </div>
      <div class="link-sim-screen">
        <div class="mono-dim">${escapeHtml(p.badge)}</div>
        <div class="link-sim-sample mono">${escapeHtml(p.sample)}</div>
      </div>
      <div class="grid-2" style="margin-top:0.75rem">
        <div class="sim-col sim-pro">
          <strong>Được</strong>
          <ul class="list-tight">${p.pros.map((x) => `<li>${escapeHtml(x)}</li>`).join("")}</ul>
        </div>
        <div class="sim-col sim-con">
          <strong>Phải chịu</strong>
          <ul class="list-tight">${p.cons.map((x) => `<li>${escapeHtml(x)}</li>`).join("")}</ul>
        </div>
      </div>`;
    linkSimWrap.querySelectorAll("[data-sim-link]").forEach((btn) => {
      btn.onclick = () => {
        activeLinkSim = btn.dataset.simLink;
        renderLinkSim();
      };
    });
  }
  renderLinkSim();

  // 4. 5 Character Redacted Cards + Gender Preview Toggle
  const castWrap = document.getElementById("welcomeCast");
  const genderSwitch = document.getElementById("castGenderToggle");
  function renderCast() {
    if (!castWrap) return;
    castWrap.innerHTML = CORE_CAST.map((c) => {
      const pv = CAST_GENDER_PREVIEW[c.id];
      return `
        <article class="cast-card corner-frame">
          <div class="cast-portrait-wrap">
            <img src="${pv.portrait}" alt="${escapeHtml(c.name)}" loading="lazy" />
            <span class="cast-axis-badge" style="color:${c.color}">${escapeHtml(c.axis)} · ${escapeHtml(c.district)}</span>
          </div>
          <div class="cast-info">
            <h3>${escapeHtml(c.name)}</h3>
            <div class="mono-dim">${escapeHtml(c.role)}</div>
            <p class="cast-quote">${escapeHtml(pv[activeGenderPreview])}</p>
            <div class="redacted-block" title="Mở khóa dần khi chơi">
              <span class="redacted-bar">████████████</span>
              <span class="mono-dim">Hồ sơ mật · Mở trong game</span>
            </div>
          </div>
        </article>`;
    }).join("");
  }
  if (genderSwitch) {
    genderSwitch.querySelectorAll("[data-gender-pv]").forEach((btn) => {
      btn.onclick = () => {
        activeGenderPreview = btn.dataset.genderPv;
        genderSwitch.querySelectorAll("[data-gender-pv]").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        renderCast();
      };
    });
  }
  renderCast();

  // 5. Heat 0 -> 5 Interactive Slider
  const heatSlider = document.getElementById("welcomeHeatSlider");
  const heatLabel = document.getElementById("welcomeHeatLabel");
  const heatMsg = document.getElementById("welcomeHeatMsg");
  function updateHeat(val) {
    const st = HEAT_STAGES[Number(val) || 0] || HEAT_STAGES[0];
    if (heatLabel) {
      heatLabel.textContent = `Heat ${st.level}/5 — ${st.label}`;
      heatLabel.style.color = st.color;
    }
    if (heatMsg) {
      heatMsg.textContent = st.msg;
      heatMsg.style.borderLeftColor = st.color;
    }
  }
  if (heatSlider) {
    heatSlider.oninput = () => updateHeat(heatSlider.value);
    updateHeat(heatSlider.value);
  }

  // 6. Offline Mini-Demo (1 turn)
  const demoBtns = document.getElementById("miniDemoButtons");
  const demoOut = document.getElementById("miniDemoOutput");
  if (demoBtns && demoOut) {
    demoBtns.innerHTML = MINI_DEMO_CHOICES.map(
      (ch) => `<button type="button" class="btn btn-ghost btn-sm" data-demo-choice="${ch.id}">${escapeHtml(ch.label)}</button>`,
    ).join("");
    demoBtns.querySelectorAll("[data-demo-choice]").forEach((btn) => {
      btn.onclick = () => {
        const picked = MINI_DEMO_CHOICES.find((c) => c.id === btn.dataset.demoChoice);
        if (!picked) return;
        demoBtns.querySelectorAll("button").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        const html = picked.resultText
          .split(/\n\n/)
          .map((p) => `<p>${escapeHtml(p).replace(/\*([^*]+)\*/g, '<em class="action-line">$1</em>')}</p>`)
          .join("");
        demoOut.innerHTML = `${html}<div class="demo-delta mono">${escapeHtml(picked.delta)}</div>`;
      };
    });
  }

  // 7. Quick 20s 3-Question Quiz -> Onboarding Preset
  const quizWrap = document.getElementById("welcomeQuizWrap");
  function renderQuiz() {
    if (!quizWrap) return;
    const distMap = {
      mid: { district: "Midtown", job: "Nhân viên lưu trữ ca đêm" },
      und: { district: "Underline", job: "Thợ sửa thiết bị âm thanh analog" },
      aur: { district: "Aurelia", job: "Chuyên viên phân tích dữ liệu" },
      eth: { district: "The Ether", job: "Nhà báo điều tra tự do" },
    };
    const preset = distMap[quizAnswers.dist] || distMap.mid;
    quizWrap.innerHTML = `
      <div class="quiz-questions">
        ${QUIZ_QUESTIONS.map((qq, qi) => {
          const fieldKey = qi === 0 ? "dist" : qi === 1 ? "link" : "anom";
          return `
            <div class="quiz-q">
              <strong>${escapeHtml(qq.q)}</strong>
              <div class="chip-row">
                ${qq.opts
                  .map(
                    (o) =>
                      `<button type="button" class="chip-btn ${quizAnswers[fieldKey] === o.key ? "active" : ""}" data-qk="${fieldKey}" data-qv="${o.key}">${escapeHtml(o.label)}</button>`,
                  )
                  .join("")}
              </div>
            </div>`;
        }).join("")}
      </div>
      <div class="quiz-result">
        <div>
          <div class="mono-dim">GỢI Ý XUẤT THÂN CHO BẠN</div>
          <div style="font-weight:600;margin-top:0.2rem">${escapeHtml(preset.job)} · ${escapeHtml(preset.district)} · Link: ${escapeHtml(quizAnswers.link)} · ${escapeHtml(quizAnswers.anom)}</div>
        </div>
        <button type="button" id="btnApplyQuiz" class="btn btn-primary btn-sm">Dùng gợi ý này tạo công dân ▶</button>
      </div>`;

    quizWrap.querySelectorAll("[data-qk]").forEach((btn) => {
      btn.onclick = () => {
        quizAnswers[btn.dataset.qk] = btn.dataset.qv;
        renderQuiz();
      };
    });
    const applyBtn = quizWrap.querySelector("#btnApplyQuiz");
    if (applyBtn && onApplyQuizPreset) {
      applyBtn.onclick = () =>
        onApplyQuizPreset({
          district: preset.district,
          occupation: preset.job,
          linkStatus: quizAnswers.link,
          linkCategory: quizAnswers.anom,
        });
    }
  }
  renderQuiz();
}

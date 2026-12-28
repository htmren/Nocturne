# NOCTURNE // 2189

> *[VI]* Cổng thông tin, lược đồ chuẩn và ứng dụng web tĩnh tương tác cho **Nocturne (2189)** — game nhập vai khoa học viễn tưởng Noir, bí ẩn tâm lý và lãng mạn chậm rãi (hỗ trợ đầy đủ MC Nữ, MC Nam và MC Phi nhị nguyên / Tùy chỉnh).  
> *[EN]* Public showcase, standardized schemas, and 100% client-side static web client for **Nocturne (2189)** — an interactive sci-fi noir, psychological mystery, and slow-burn adult romance roleplay experience supporting Female, Male, and Non-Binary/Custom MC profiles.

---

## Tọa độ nhanh / Quick Coordinates

| Mục / Item | Chi tiết / Details |
| :--- | :--- |
| **Ứng dụng web / Live Web** | https://htmren.github.io/Nocturne/ |
| **Cẩm nang thế giới / World Guide** | https://htmren.github.io/Nocturne/guide/index.html |
| **Kiến trúc / Architecture** | `Option A — 100% Pure Static Client-Side (BYOK)` · Không máy chủ trung gian |
| **Bảo mật & Riêng tư / Privacy** | Kho cục bộ IndexedDB & tệp sao lưu `.nocsave` mã hóa `PBKDF2-SHA256` + `AES-GCM 256-bit` |
| **Năm bối cảnh / Era** | `2189` |
| **Trạng thái / Status** | `Stage 3+` — Web tĩnh vận hành đầy đủ + Comm-Link Call (Voice TTS) + Cẩm nang tương tác |

---

## Điểm nổi bật / Key Features

- **Nhập vai sâu & Bộ nhớ nhiều tầng**  
  Hệ thống quan hệ 5 trục chậm rãi (Slow-Burn), tự động chuẩn hóa đại từ theo hồ sơ MC (`Nữ / Nam / Phi nhị nguyên / Tùy chỉnh`). Tích hợp **Ký ức ghim** (tối đa 5 ghi chú AI luôn nhớ), **tóm tắt cốt truyện định kỳ** mỗi 16 lượt, phân trang khung truyện mượt mà và **checkpoint quay lui / sửa lượt** từng tin nhắn.
- **Thẻ Công Dân Kỹ Thuật Số 3D (`Citizen ID Card`)**  
  Thẻ lật 2 mặt nghiêng 3D hiển thị trực tiếp trạng thái theo đặc khu hiện tại, tầng Neural Link (`Standard` / `Outdated` / `Modified` / `Unlinked`) và mức độ bị để mắt (`Heat`).
- **Gọi điện `COMM-LINK CALL` tích hợp giọng nói**  
  Gọi trực tiếp cho các nhân vật đã gặp (trừ khi đang ở vùng mất sóng *Zero District* hoặc đứng cạnh nhau). Hỗ trợ âm chuông & tín hiệu đường truyền bằng Web Audio (chế độ số Comm-Link & Analog), đồng bộ nhật ký tóm tắt với cốt truyện, cùng **giọng nói TTS 2 tầng** (**Gemini Native TTS** dùng chung Key BYOK + tự dự phòng **Web Speech API** của trình duyệt, tùy chọn đổi giọng & nghe thử trong Cài đặt).
- **Trợ Lý Thế Giới OOC & Cẩm nang tương tác**  
  Bot **Trợ lý** ngay trong giao diện giúp giải đáp bối cảnh mà **không tiết lộ bí mật cốt truyện**. Trang **Cẩm nang thế giới** (`web/guide/`) có hiệu ứng hạt & **Lite Mode** để tiết kiệm GPU/pin trên máy cấu hình nhẹ.
- **Trình phát âm thanh & nhạc nền**  
  Tích hợp sẵn nhạc nền mặc định, nhập tệp nhạc từ máy (`.mp3`, `.ogg`, `.wav`...), dán link bài lẻ / playlist YouTube công khai và bật/tắt tiếng mưa nền tổng hợp theo thời tiết trong game.
- **Quyền riêng tư 100% cục bộ (BYOK)**  
  Trình duyệt gọi thẳng tới Google Gemini API bằng API Key cá nhân của người chơi — không qua máy chủ trung gian, không thu thập dữ liệu. Hỗ trợ **Phiên tạm RAM** (không ghi xuống trình duyệt) và xuất/nhập bản lưu `.nocsave` có mã PIN riêng.

---

## Bắt đầu nhanh / Quick Start

### Cách 1: Chơi trực tiếp trên web
Mở https://htmren.github.io/Nocturne/ trên trình duyệt hiện đại (Chrome, Edge, Firefox, Safari).

### Cách 2: Chạy cục bộ (Local)
> **Lưu ý:** Tránh mở trực tiếp tệp `web/index.html` bằng giao thức `file://` vì trình duyệt sẽ chặn tải các gói thế giới `.nocpack`.

```bash
python -m http.server 8000 --directory web
```

Sau đó truy cập `http://localhost:8000` (trang chính) hoặc `http://localhost:8000/guide/index.html` (Cẩm nang thế giới).

### 3 bước vào chơi
1. **Chuẩn bị Gemini API Key (BYOK)** từ Google AI Studio (xem hướng dẫn chi tiết trong [docs/byok_and_privacy.md](docs/byok_and_privacy.md)).
2. **Tạo mã PIN (4–6 số)** để mở kho dữ liệu mã hóa cục bộ trên thiết bị — hoặc chọn **Phiên tạm RAM** nếu dùng máy công cộng.
3. **Tạo Thẻ Công Dân** (tên, tuổi ≥ 18, đặc khu, xưng hô, tầng Neural Link) và bắt đầu cuộc hành trình tại Nocturne năm 2189.

*(Mẹo: Trong **⚙ Cài đặt**, bạn có thể bấm **"Kiểm tra Key & tải model"** để đồng bộ model chat khả dụng, bật/tắt tự tóm tắt định kỳ và nghe thử giọng nói Comm-Link cho từng nhân vật.)*

---

## Năm đặc khu bề mặt / Surface Districts

| Khu vực / District | Tín hiệu bề mặt / Surface Signal |
| :--- | :--- |
| **Aurelia** | Tầng cao rực sáng và những giao kèo im lặng. / High-altitude radiance and silent pacts. |
| **Midtown** | Nhịp sống thương mại không ngủ dưới đèn neon. / Unblinking commerce beneath neon strata. |
| **Underline** | Hành lang ngầm nơi ký ức được định giá. / Subterranean transit where memory carries a price. |
| **Zero District** | Vùng biên mất tín hiệu và luật lệ cũ. / Signal-dead frontier beyond old jurisdiction. |
| **The Ether** | Lớp sóng dữ liệu giao thoa giữa thực và ảo. / Carrier tide between flesh and signal. |

---

## Dàn nhân vật chính / Featured Cast Preview

| Nhân vật / Character | Vai trò bề mặt / Surface Role | Địa bàn quen thuộc / District |
| :--- | :--- | :--- |
| **Adrian Voss** | Điều tra viên cấp cao BDC | Midtown |
| **Kael** | Kỹ thuật viên & môi giới ký ức ngầm | Underline |
| **Lucien Ardent** | Giám đốc Chiến lược Ardent Corp | Aurelia |
| **Vincent Hale** | Bác sĩ thần kinh Viện Hale | Midtown |
| **Soren Vale** | ECHO độc lập | The Ether |

---

## Cấu trúc thư mục / Repository Structure

```text
Nocturne/
├── .github/
│   └── workflows/
│       ├── schema-check.yml          # Kiểm định tự động lược đồ & chống lộ spoiler
│       └── deploy-pages.yml          # Triển khai tự động lên GitHub Pages
├── docs/
│   ├── architecture_overview.md
│   ├── byok_and_privacy.md
│   ├── contributing.md
│   ├── relationship_5d_guide.md
│   └── prompts/
│       └── gm_starter_template.md
├── schemas/
│   ├── character_dossier.schema.json
│   ├── state_ledger.schema.json
│   └── world_pack.schema.json
├── samples/
│   ├── locations/
│   │   └── sample_location_sanitized.json
│   ├── side_gigs/
│   │   └── sample_side_gig_redacted.json
│   └── slice_of_life/
│       └── sample_sol_event.json
├── tools/
│   └── validate_pack.py              # Công cụ kiểm định schema, samples & Spoiler Guard
├── web/                              # Ứng dụng web tĩnh (Option A · 100% Client-Side)
│   ├── index.html
│   ├── guide/                        # Cẩm nang thế giới tương tác (kèm Lite Mode)
│   │   ├── index.html
│   │   ├── guide.css
│   │   └── js/
│   │       ├── audio.js
│   │       ├── data.js
│   │       ├── floors.js
│   │       ├── lens.js
│   │       ├── main.js
│   │       └── particles.js
│   ├── assets/
│   │   ├── audio/                    # Nhạc nền mặc định (nocturne_chill.mp3)
│   │   ├── images/
│   │   │   ├── characters/           # 10 ảnh portrait & intimate (.webp)
│   │   │   ├── districts/            # 5 ảnh đặc khu (.webp)
│   │   │   └── maps/                 # Nocturne Hidden Atlas 2189 (.webp)
│   │   └── packs/                    # Gói thế giới phân Hồi (.nocpack)
│   │       ├── nocpack_manifest.json
│   │       ├── runtime_act1.nocpack
│   │       ├── runtime_act2.nocpack
│   │       └── runtime_act3.nocpack
│   └── src/
│       ├── advisor_panel.js          # Bot Trợ Lý Thế Giới OOC
│       ├── app.js                    # Bộ điều phối giao diện & trạng thái chính
│       ├── call_audio.js             # Hiệu ứng chuông / kết nối Web Audio
│       ├── call_engine.js            # Máy trạng thái cuộc gọi Comm-Link
│       ├── call_tts.js               # Giọng nói TTS 2 tầng (Gemini TTS + Web Speech)
│       ├── citizen_id_card.js        # Thẻ Công Dân Kỹ Thuật Số 3D
│       ├── compiler.js               # Trình biên dịch ngữ cảnh & bộ nhớ nhiều tầng
│       ├── nocpack_loader.js         # Giải nén gói .nocpack thuần trình duyệt
│       ├── pronoun_gender_engine.js  # Chuẩn hóa đại từ theo hồ sơ MC
│       ├── state_engine.js           # State Ledger, lịch/thời tiết, 5D & lịch sử gọi
│       ├── storage_crypto.js         # IndexedDB + PBKDF2 + AES-GCM + .nocsave
│       ├── styles.css
│       ├── transport.js              # Kết nối Gemini SSE & Gemini Native TTS
│       ├── welcome_hub.js            # Dữ liệu trưng bày đặc khu
│       └── youtube_audio.js          # Tích hợp YouTube IFrame API cho trình phát nhạc
├── .gitignore
├── LICENSE
└── README.md
```

---

## Tài liệu công khai / Public Docs

- [architecture_overview.md](docs/architecture_overview.md) — Kiến trúc Dual-Repo, Phương án A tĩnh, đóng gói phân Hồi, mô hình Dual-Track và Bot Trợ Lý Thế Giới OOC.
- [byok_and_privacy.md](docs/byok_and_privacy.md) — Hướng dẫn lấy Gemini API Key (BYOK), kết nối trực tiếp không qua máy chủ trung gian, mã hóa IndexedDB và định dạng `.nocsave`.
- [relationship_5d_guide.md](docs/relationship_5d_guide.md) — Nguyên lý 5 trục cảm xúc Slow-Burn, 3 quỹ đạo giới tính MC và nguyên tắc nhập vai công bằng.
- [contributing.md](docs/contributing.md) — Phạm vi đóng góp kỹ thuật hợp lệ và hướng dẫn kiểm định trước khi mở PR.
- [gm_starter_template.md](docs/prompts/gm_starter_template.md) — Mẫu System Prompt khởi đầu sạch spoiler để kiểm thử bộ phân tích `<!-- NOCTURNE_LEDGER_DELTA -->`.

---

## Kiểm định nhanh / Quick Validation

```bash
python tools/validate_pack.py
```

---

## Chính sách bảo mật cốt truyện / Spoiler & Lore Policy

- **[VI]** Repository này **chỉ** chứa mã nguồn giao diện, lược đồ chuẩn, tài liệu công khai và dữ liệu mẫu đã làm sạch. Toàn bộ cốt truyện sâu, manh mối ẩn, quá khứ nhân vật và các gói bí mật theo Hồi được quản lý tách biệt ngoài phạm vi công khai. Không tiếp nhận pull request chỉnh sửa lore canon.
- **[EN]** This repository contains **only** frontend code, standardized schemas, public documentation, and sanitized samples. Full narrative arcs, hidden lore hooks, character pasts, and act-segmented secret bundles remain strictly outside public view. Lore-modifying pull requests are not accepted.

---

## Bản quyền / Notice

Mã nguồn kỹ thuật và schemas theo giấy phép MIT; thế giới và nội dung sáng tạo **Nocturne (2189)** được bảo lưu mọi quyền. Xem chi tiết tại [LICENSE](LICENSE).

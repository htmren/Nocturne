# NOCTURNE // 2189

> *[VI]* Cổng thông tin, lược đồ chuẩn và ứng dụng web tĩnh tương tác cho dự án **Nocturne (2189)** — chatbot nhập vai khoa học viễn tưởng, bí ẩn tâm lý và lãng mạn trưởng thành (hỗ trợ đầy đủ MC Nữ, MC Nam và MC Phi nhị nguyên / Trung tính).  
> *[EN]* Public showcase, standardized schemas, and static web client repository for **Nocturne (2189)** — an interactive sci-fi, psychological mystery, and adult romance roleplay chatbot supporting Female, Male, and Non-Binary/Custom MC profiles.

---

## Tọa độ dự án / Project Coordinates

- **Web tĩnh / Static Web URL:** `https://htmren.github.io/Nocturne/`
- **Kiến trúc vận hành / Architecture:** `Option A — 100% Pure Static Client-Side BYOK + Integrated OOC World Advisor`
- **Quyền riêng tư / Privacy:** Toàn bộ lịch sử chat và bản lưu `.nocsave` được mã hóa AES-GCM cục bộ trên thiết bị người chơi (chỉ duy nhất người chơi thấy cuộc trò chuyện của mình).
- **Năm bối cảnh / Era:** `2189`
- **Trạng thái / Status:** `Stage 3 — Functional Static Web UI (Option A BYOK) Ready for Testing & UI Polish`

---

## Năm khu vực bề mặt / Surface Districts

| Khu vực / District | Tín hiệu quảng bá / Teaser Signal |
| :--- | :--- |
| **Aurelia** | Tầng cao rực sáng và những giao kèo im lặng. / High-altitude radiance and silent pacts. |
| **Midtown** | Nhịp sống thương mại không ngủ dưới đèn neon. / Unblinking commerce beneath neon strata. |
| **Underline** | Hành lang ngầm nơi ký ức được định giá. / Subterranean transit where memory carries a price. |
| **Zero District** | Vùng biên mất tín hiệu và luật lệ cũ. / Signal-dead frontier beyond old jurisdiction. |
| **The Ether** | Lớp sóng dữ liệu giao thoa giữa thực và ảo. / Carrier tide between flesh and signal. |

---

## Dàn nhân vật giới thiệu / Featured Cast Preview

- **Adrian Voss**
- **Kael**
- **Lucien Ardent**
- **Vincent Hale**
- **Soren Vale**

---

## Cấu trúc thư mục / Repository Structure

```text
Nocturne/
├── .github/
│   └── workflows/
│       ├── schema-check.yml
│       └── deploy-pages.yml
├── docs/
│   ├── architecture_overview.md
│   ├── contributing.md
│   ├── relationship_5d_guide.md
│   ├── byok_and_privacy.md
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
├── web/                              # [Stage 3] Static Client-Side Web UI (Option A BYOK)
│   ├── index.html
│   ├── assets/
│   │   ├── images/
│   │   │   ├── characters/           # 10 ảnh portrait & intimate (.webp)
│   │   │   ├── districts/            # 5 ảnh đặc khu (.webp)
│   │   │   └── maps/                 # Nocturne Hidden Atlas 2189 (.webp)
│   │   └── packs/
│   │       ├── nocpack_manifest.json
│   │       ├── runtime_act1.nocpack
│   │       ├── runtime_act2.nocpack
│   │       └── runtime_act3.nocpack
│   └── src/
│       ├── advisor_panel.js
│       ├── app.js
│       ├── compiler.js
│       ├── nocpack_loader.js
│       ├── pronoun_gender_engine.js
│       ├── state_engine.js
│       ├── storage_crypto.js
│       ├── styles.css
│       ├── transport.js
│       └── welcome_hub.js
├── tools/
│   └── validate_pack.py
├── .gitignore
├── LICENSE
└── README.md
```

### Tài liệu công khai / Public Docs

- [architecture_overview.md](docs/architecture_overview.md) — Kiến trúc Dual-Repo, Phương án A tĩnh, đóng gói phân Hồi, mô hình Dual-Track và Bot Trợ Lý Thế Giới OOC.
- [byok_and_privacy.md](docs/byok_and_privacy.md) — Hướng dẫn lấy Gemini API Key (BYOK), luồng kết nối trực tiếp không qua máy chủ trung gian, mã hóa IndexedDB (PBKDF2 + AES-GCM) và định dạng `.nocsave`.
- [relationship_5d_guide.md](docs/relationship_5d_guide.md) — Nguyên lý 5 trục cảm xúc Slow-Burn, 3 quỹ đạo giới tính MC và nguyên tắc nhập vai công bằng (không spoiler).
- [contributing.md](docs/contributing.md) — Phạm vi đóng góp kỹ thuật hợp lệ và hướng dẫn chạy `tools/validate_pack.py`.
- [gm_starter_template.md](docs/prompts/gm_starter_template.md) — Mẫu System Prompt khởi đầu sạch spoiler dùng để kiểm thử bộ phân tích `<!-- NOCTURNE_LEDGER_DELTA -->`.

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

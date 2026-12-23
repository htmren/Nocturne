# NOCTURNE // 2189

> *[VI]* Cổng chào đón và quảng bá chính thức cho dự án otome chatbot tương tác **Nocturne** (bối cảnh năm 2189).  
> *[EN]* Official landing and promotional repository for the interactive otome chatbot project **Nocturne** (set in 2189).

---

## Tọa độ dự án / Project Coordinates

- **Web chào đón / Landing Page:** `https://<your-org-or-user>.github.io/nocturne-web/`
- **Năm bối cảnh / Era:** `2189`
- **Trạng thái / Status:** `Public Showcase / Pre-Release Teaser`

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
├── web/
│   ├── index.html
│   └── src/
│       ├── app.js
│       ├── compiler.js
│       ├── storage_crypto.js
│       └── styles.css
├── tools/
│   └── validate_pack.py
├── .gitignore
├── LICENSE
└── README.md
```

### Vai trò chi tiết từng thư mục và file

#### 1. Thư mục gốc & CI/CD (`.github/`)

| Đường dẫn | Vai trò |
| :--- | :--- |
| `.github/workflows/` | Chứa các workflow tự động hóa cho repo công khai. |
| `.github/workflows/schema-check.yml` | Chạy kiểm tra cú pháp và đối chiếu schema chỉ trên các file JSON mẫu trong `samples/` và `schemas/`, không truy cập dữ liệu thật. |
| `.github/workflows/deploy-pages.yml` | *(Tùy chọn)* Tự động build và triển khai thư mục `web/` lên GitHub Pages. |
| `.gitignore` | Loại trừ file tạm, cache cục bộ và các tệp phát sinh trong quá trình chạy thử. |
| `LICENSE` | Điều khoản bản quyền và phạm vi sử dụng hợp lệ cho mã nguồn/tài liệu công khai. |
| `README.md` | Tổng quan dự án **Nocturne (2189)**, giới thiệu 5 khu vực, dàn nhân vật, cấu trúc thư mục và chính sách bảo mật cốt truyện. |

#### 2. Tài liệu công khai & Prompt khởi đầu (`docs/`)

| Đường dẫn | Vai trò |
| :--- | :--- |
| `docs/` | Tài liệu hướng dẫn công khai về kiến trúc, quyền riêng tư, thiết kế và quy cách đóng góp (không chứa spoiler). |
| `docs/architecture_overview.md` | Trình bày tổng quan kiến trúc hệ thống (tầng L1–L4, mô hình Dual-Track và nguyên lý phân tách nhận thức Epistemic Separation). |
| `docs/contributing.md` | Quy tắc gửi phản hồi, báo lỗi hoặc đóng góp kỹ thuật/công cụ cho cộng đồng (tách biệt với lore canon). |
| `docs/relationship_5d_guide.md` | Giải thích cơ chế 5 trục cảm xúc ở mức khái niệm và cách tương tác, không kèm spoiler hay vùng nhạy cảm (`minefield`) thật. |
| `docs/byok_and_privacy.md` | Giải thích cơ chế BYOK (Bring Your Own Key), lưu trữ cục bộ bằng IndexedDB, mã hóa AES-GCM và định dạng tệp lưu `.nocsave`. |
| `docs/prompts/` | Chứa mẫu prompt công khai phục vụ thử nghiệm runtime cơ bản. |
| `docs/prompts/gm_starter_template.md` | Bản prompt GM rút gọn an toàn để test runtime, đã loại bỏ toàn bộ luật mật, bí mật cốt truyện và quy tắc Intimate Archive. |

#### 3. Lược đồ chuẩn (`schemas/`)

| Đường dẫn | Vai trò |
| :--- | :--- |
| `schemas/` | Tập hợp JSON Schema công khai định nghĩa cấu trúc dữ liệu chuẩn để kiểm thử và xây dựng gói dữ liệu tương thích. |
| `schemas/character_dossier.schema.json` | Cấu trúc mẫu cho hồ sơ nhân vật (chỉ định nghĩa định dạng trường, không chứa dữ liệu nhân vật thật). |
| `schemas/state_ledger.schema.json` | Khung lược đồ sổ cái trạng thái 5 điểm neo (`5-anchor ledger`), chỉ khai báo tên trường và kiểu dữ liệu. |
| `schemas/world_pack.schema.json` | JSON Schema chuẩn cho cấu trúc `world_clock`, danh sách `locations` và `side_gigs`. |

#### 4. Dữ liệu mẫu đã làm sạch (`samples/`)

| Đường dẫn | Vai trò |
| :--- | :--- |
| `samples/` | Bộ dữ liệu JSON mẫu an toàn đã qua bước làm sạch/ẩn hóa để người dùng xem cấu trúc và chạy kiểm thử. |
| `samples/locations/` | Chứa dữ liệu mẫu cho địa điểm. |
| `samples/locations/sample_location_sanitized.json` | Ví dụ địa điểm đã được làm sạch toàn bộ chi tiết cốt truyện mật, tuân thủ `world_pack.schema.json`. |
| `samples/side_gigs/` | Chứa dữ liệu mẫu cho nhiệm vụ phụ. |
| `samples/side_gigs/sample_side_gig_redacted.json` | Ví dụ nhiệm vụ phụ với trường `hidden_lore_hook` để ở dạng mã hóa hoặc placeholder thay cho dữ liệu thật. |
| `samples/slice_of_life/` | Chứa dữ liệu mẫu cho sự kiện đời thường. |
| `samples/slice_of_life/sample_sol_event.json` | Ví dụ cấu trúc một sự kiện Slice of Life mẫu để minh họa định dạng và kiểm tra validator. |

#### 5. Giao diện Web tĩnh (`web/`)

| Đường dẫn | Vai trò |
| :--- | :--- |
| `web/` | Mã nguồn Web UI tĩnh hỗ trợ BYOK và quản lý bản lưu mã hóa cục bộ trên trình duyệt. |
| `web/index.html` | Trang vào chính của ứng dụng Web UI tĩnh. |
| `web/src/` | Thư mục mã nguồn frontend (JavaScript và CSS). |
| `web/src/app.js` | Điều phối giao diện, luồng tương tác người dùng và kết nối API theo cơ chế BYOK. |
| `web/src/compiler.js` | Biên dịch và lắp ráp ngữ cảnh/prompt phía client từ cấu trúc trạng thái và gói dữ liệu. |
| `web/src/storage_crypto.js` | Xử lý lưu trữ cục bộ (IndexedDB), mã hóa/giải mã AES-GCM và xuất/nhập tệp `.nocsave`. |
| `web/src/styles.css` | Định dạng giao diện và bố cục cho Web UI. |

#### 6. Công cụ (`tools/`)

| Đường dẫn | Vai trò |
| :--- | :--- |
| `tools/` | Chứa các tiện ích dòng lệnh hỗ trợ người dùng và kiểm định gói dữ liệu. |
| `tools/validate_pack.py` | Công cụ CLI giúp kiểm tra cú pháp JSON và xác nhận các khóa bắt buộc theo bộ schema trong `schemas/`. |

---

## Chính sách bảo mật cốt truyện / Spoiler & Lore Policy

- **[VI]** Repository này **chỉ** chứa mã nguồn giao diện, hình ảnh quảng bá và dữ liệu teaser công khai. Toàn bộ cốt truyện sâu, cơ chế sinh học/kỹ thuật số, manh mối ẩn, ma trận nhận thức và cấu trúc trạng thái vận hành được giữ tách biệt hoàn toàn ngoài phạm vi công khai. Không tiếp nhận pull request chỉnh sửa lore.
- **[EN]** This repository contains **only** frontend code, promotional assets, and public teaser data. Full narrative arcs, bio-digital mechanics, hidden hooks, epistemic matrices, and runtime state schemas remain strictly separated outside public view. Lore-modifying pull requests are not accepted.

---

## Bản quyền / Notice

© 2189 Nocturne Project. All rights reserved. / Bảo lưu mọi quyền.

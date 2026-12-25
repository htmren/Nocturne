# Tổng Quan Kiến Trúc Hệ Thống — NOCTURNE (2189)

Tài liệu này mô tả kiến trúc kỹ thuật công khai của **Nocturne (2189)** — **không chứa spoiler** về cốt truyện sâu hay bí mật nhân vật.

---

## 1. Mô Hình Hai Kho Lưu Trữ (`Dual-Repo`)

Để vừa bảo vệ trải nghiệm khám phá cốt truyện của người chơi, vừa giữ mã nguồn giao diện và lược đồ dữ liệu minh bạch:

- **Kho nguồn riêng tư (Single Source of Truth):** Quản lý toàn bộ lore gốc, 4 lớp mô-đun nhân vật, 8 gói dữ liệu thế giới mở, hệ thống kiểm định chống rò rỉ và trình biên dịch.
- **Kho công khai (`Nocturne/`):** Chỉ chứa lược đồ JSON (`schemas/`), dữ liệu mẫu đã làm sạch (`samples/`), công cụ kiểm định (`tools/`), tài liệu hướng dẫn (`docs/`) và ứng dụng web tĩnh (`web/`).

---

## 2. Phương Án A — Web Tĩnh Thuần Client (`100% Static BYOK`)

**Nocturne** vận hành hoàn toàn phía trình duyệt (deploy trên GitHub Pages / Cloudflare Pages), không có máy chủ backend và không có cơ sở dữ liệu tập trung:

```text
[Trình duyệt Người chơi]
  ├── Giao diện Web tĩnh (HTML / CSS / ES6 Modules)
  ├── Kho dữ liệu cục bộ IndexedDB (mã hóa AES-GCM 256-bit bằng PIN cá nhân)
  ├── Context Compiler (lọc đúng khu vực, nhân vật & giới tính MC trong cảnh)
  └── Kết nối HTTPS SSE 1 chặng trực tiếp ──► Google Gemini API (Key BYOK của người chơi)
```

Ưu điểm cốt lõi:
- **Quyền riêng tư tuyệt đối:** Nội dung hội thoại và khóa API cá nhân chỉ đi thẳng từ thiết bị người chơi tới máy chủ Google, không đi qua bất kỳ trạm trung chuyển nào của tác giả.
- **Chịu tải độc lập:** Mỗi người chơi dùng hạn mức Key và kết nối mạng riêng, không nghẽn cổ chai dù lượng người truy cập tăng đột biến.
- **Bền vững lâu dài:** Không phụ thuộc backend hay chi phí máy chủ vận hành hàng tháng.

---

## 3. Đóng Gói Phân Hồi (`.nocpack`) & Nạp Ngữ Cảnh Tăng Dần (`Progressive Context Slicing`)

Thay vì nhồi toàn bộ thế giới vào một prompt khổng lồ:
1. **Tách gói theo Hồi (`ACT_1` / `ACT_2` / `ACT_3`):** Trình biên dịch xuất các gói nén nhị phân tách biệt theo tiến độ. Gói khởi đầu (`ACT_1`) loại bỏ vật lý toàn bộ tầng bí mật hậu kỳ và các kịch bản cao trào của Hồi II–III.
2. **Nạp dần theo cảnh (`Active Slice`):** Khi người chơi đang trò chuyện tại một khu vực cụ thể, bộ biên dịch chỉ nạp:
   - Thông tin khu vực và địa điểm hiện tại.
   - Đúng lớp hồ sơ của nhân vật đang có mặt trong cảnh (tầng đời thường luôn nạp; tầng quá khứ, tâm lý sâu và thân mật chỉ mở khi đủ ngưỡng quan hệ thực tế).
   - **Bộ nhớ 3 lớp:** `State Ledger` (ghim cố định) + `Rolling Summary` (tóm tắt diễn biến cũ) + `Recent Window` (các lượt hội thoại gần nhất).

---

## 4. Mô Hình Kể Chuyện Hai Làn (`Dual-Track`) & Hợp Đồng Dữ Liệu Kép

Mỗi phản hồi của Game Master (GM) tách làm 2 phần rõ ràng:
- **Track 1 (Dẫn cảnh giác quan):** Không gian đô thị 24/24, ánh sáng, âm thanh, thời tiết đặc trưng của 5 đặc khu (`Aurelia`, `Midtown`, `Underline`, `Zero District`, `The Ether`).
- **Track 2 (Thoại & Vi diễn xuất):** Cá tính riêng, nhịp điệu giao tiếp, ngôn ngữ cơ thể và đời sống độc lập của từng nhân vật.

Phía sau phần văn xuôi hiển thị cho người chơi, bộ phản hồi kèm một khối dữ liệu ẩn sau thẻ `<!-- NOCTURNE_LEDGER_DELTA -->` để ứng dụng web tự động cập nhật thời gian, ví `Credits`, manh mối và 5 trục quan hệ theo chuẩn [state_ledger.schema.json](../schemas/state_ledger.schema.json).

---

## 5. Phân Tách Nhận Thức 4 Tầng (`Epistemic Separation`)

Để ngăn AI tự bịa hoặc vô tình tiết lộ bí mật quá sớm, mọi thông tin trong phiên chơi đều được gán đúng tầng:
1. **`[PLAYER_CLAIMED]`** — Lịch sử, xuất thân hoặc giả thuyết do người chơi tự đặt ra.
2. **`[WORLD_VERIFIED]`** — Bằng chứng vật lý hoặc dữ liệu mà MC đã tận mắt kiểm chứng.
3. **`[NPC_HYPOTHESIS]`** — Nhận định chủ quan của từng nhân vật (có thể đúng hoặc sai).
4. **Tầng khóa theo tiến độ** — Các bí mật cấp thành phố chưa thể truy cập khi chưa đủ bằng chứng.

---

## 6. Hỗ Trợ Đa Giới Tính & Bot Trợ Lý Thế Giới OOC

- **Khóa nhận diện đa giới tính (`identity_lock`):** Hỗ trợ đầy đủ MC **Nữ (`Female`)**, **Nam (`Male`)**, **Phi nhị nguyên (`NonBinary`)** và **Tự định nghĩa (`Custom`)**, đồng bộ xưng hô và động lực khoảng cách cơ thể tự nhiên xuyên suốt phiên chơi.
- **Trợ Lý Thế Giới OOC (`World Advisor`):** Phiên bản bot phụ trợ tích hợp ở thanh bên (cũng có thể dùng tách biệt trên Google AI Studio), giúp người chơi tra cứu bối cảnh công khai, kiểm tra tính hợp lý của ý tưởng nhân vật hoặc thiết lập lối chơi mà **không phá mạch nhập vai và không tiết lộ trước nội dung các Hồi sau**.

---

## 7. Hệ Thống Trinh Thám & Mạng Lưới Tổ Chức Đa Cực

Ngoài tuyến nhập vai đời thường và tình cảm, `state_ledger.schema.json` hỗ trợ sẵn lớp dữ liệu `investigation_state` cho lối chơi trinh thám chủ động:
- **Bảng Vụ Án (`Case Board`):** Theo dõi các vụ việc đang mở theo 4 trạng thái (`open`, `cross_checking`, `verified`, `resolved`).
- **4 Nhánh Chứng Cứ:** `Physical` (giấy mực, băng từ, hiện trường), `Digital` (log hệ thống, chữ ký số), `Medical` (sinh học, thần kinh), và `Political` (dòng tiền, hợp đồng, thể chế). Không một nhân vật đơn lẻ nào tự giải mã hết cả 4 nhánh — người chơi cần kết hợp thế mạnh nhiều đồng minh và tổ chức khác nhau để đối chiếu chéo từ ít nhất 2 nguồn độc lập.
- **Mức Độ Truy Vết (`Heat: 0 → 5`) & Uy Tín Phe Phái (`-5 → +5`):** Đo lường mức độ lộ diện của MC trước các cực quyền lực và thế giới ngầm tại Nocturne, mở ra thang rủi ro tăng dần từ va chạm đời thường tới áp lực toan tính cấp cao.

# Hướng Dẫn Cơ Chế Quan Hệ 5 Chiều & Nhập Vai Đa Giới Tính

Tài liệu này giải thích nguyên tắc vận hành hệ thống quan hệ trong **Nocturne (2189)** ở mức khái niệm — **không tiết lộ trước quá khứ, điểm yếu hay kịch bản cao trào của bất kỳ nhân vật nào**.

---

## 1. Năm Trục Neo Slow-Burn (`0.0 → 5.0`, Bước `0.5`)

Mọi mối quan hệ giữa MC và 5 nhân vật chính đều tiến triển tự nhiên dựa trên hành động thực tế của người chơi thông qua **5 trục neo gốc** lưu trong `State Ledger`:

| Trục neo | Mã | Ý nghĩa khái niệm |
| :--- | :---: | :--- |
| **Trust** | `T` | Mức độ tin tưởng và sẵn sàng chia sẻ những khoảng không gian riêng tư. |
| **Respect** | `R` | Sự nể trọng đối với bản lĩnh, trí tuệ và nguyên tắc sống của đối phương. |
| **Emotional Closeness** | `EC` | Độ gần gũi cảm xúc và mức độ mở lòng qua những trải nghiệm chung. |
| **Boundary Clarity** | `BC` | Sự rõ ràng và tôn trọng ranh giới cá nhân giữa hai người. |
| **Unresolved Tension** | `UT` | Sức căng chưa được giải tỏa (nghi ngờ, rung động nén chặt hoặc xung đột quan điểm). |

### Ánh xạ sang 5 thanh hiển thị trên giao diện (`0% → 100%`)
Từ 5 trục neo trên, giao diện tự động tính toán và hiển thị 5 chiều cảm xúc trực quan kèm cân bằng vị thế (`Power Balance`):
- **Affection** (Thiện cảm & Sức hút tổng quát)
- **Trust** (Lòng tin)
- **Attachment** (Sự gắn bó)
- **Desire** (Sức căng lãng mạn / Khao khát)
- **Love Depth** (Chiều sâu tình cảm tổng hợp)

---

## 2. Nhịp Điệu Chậm Rãi & Đời Thường Là Trọng Tâm (`Slice-of-Life First`)

- Xã giao thông thường giữ nguyên điểm số (`0.0`). Chỉ những lựa chọn có sức nặng thật sự (giữ lời hứa, phản biện sắc bén, đồng hành qua biến cố hoặc vô tình chạm ranh giới cá nhân) mới làm dịch chuyển chỉ số (`±0.5`, hiếm khi `±1.0`).
- Thế giới Nocturne có nhịp sinh hoạt 24/24, tiền tệ `Credits`, công việc tự do và các nhân vật đời thường đa văn hóa. Bạn hoàn toàn có thể tận hưởng không khí quán trà, tiệm băng từ hay khu chợ đêm mà không bị ép lao ngay vào kịch tính lớn.
- Dàn nhân vật đều có đời sống riêng, mục tiêu riêng và cách phản ứng rất khác nhau trước cùng một tình huống.

---

## 3. Trải Nghiệm Chân Thật Cho Mọi Giới Tính MC

Khi tạo hồ sơ MC, bạn chọn rõ **bản dạng giới (`Female` / `Male` / `NonBinary` / `Custom`)**, độ tuổi trưởng thành (`18+`), cặp đại từ xã giao và sở thích xưng hô khi thân thiết:
- **MC Nữ (`Female`):** Ở giai đoạn đầu, các nhân vật duy trì khoảng cách lịch sự nam–nữ rõ rệt và chỉ thu hẹp dần khi niềm tin tăng lên.
- **MC Nam (`Male`):** Trước khi nhận ra tình cảm thật, nhân vật nam chính có xu hướng cư xử tự nhiên, ít giữ kẽ hơn theo kiểu đồng sự/chiến hữu/đối thủ đồng giới — tạo nên sự tương phản rõ rệt khi cảm xúc bắt đầu chuyển pha và họ đột ngột lúng túng trước khoảng cách cũ.
- **MC Phi nhị nguyên / Tự định nghĩa (`NonBinary` / `Custom`):** Được đối diện như một cá thể độc bản nằm ngoài khuôn mẫu nhị nguyên cứng nhắc, điều chỉnh cự ly và đại từ đối xứng theo đúng tín hiệu của người chơi.

Hệ thống ghim khóa nhận diện (`identity_lock`) ở mọi lượt để giữ xưng hô nhất quán, tránh trượt đại từ khi cuộc trò chuyện kéo dài.

---

## 4. Quyền Tự Quyết Người Chơi & Đồng Thuận (`Zero Godmodding`)

- AI **không bao giờ** viết hộ lời thoại, suy nghĩ nội tâm hoặc áp đặt cảm xúc cho MC.
- Mọi tuyến thân mật sâu đều chỉ mở khi mối quan hệ đạt đủ ngưỡng cảm xúc, luôn đặt trong bối cảnh **trưởng thành (`18+`) và đồng thuận rõ ràng giữa hai phía**.
- Bạn luôn có thể sử dụng các công cụ điều chỉnh lượt chơi (**Sửa**, **Tạo lại**, **Quay lui checkpoint**) nếu một phản hồi chưa đúng tinh thần mà bạn mong muốn.

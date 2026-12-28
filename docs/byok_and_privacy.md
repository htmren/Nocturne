# BYOK & Quyền Riêng Tư Cục Bộ — NOCTURNE (2189)

**Nguyên tắc bất biến của Nocturne:** *Chỉ duy nhất bạn nhìn thấy cuộc trò chuyện, nhân vật và bản lưu của chính bạn.*

---

## 1. `BYOK` (Bring Your Own Key) Là Gì?

Thay vì bắt người chơi tạo tài khoản trên máy chủ của tác giả và lưu toàn bộ tin nhắn lên đám mây chung, **Nocturne** dùng cơ chế **BYOK**:
- Bạn tự tạo một **Google Gemini API Key** cá nhân (hoàn toàn miễn phí ở hạn mức cơ bản của Google AI Studio).
- Khi bạn gửi một tin nhắn trong game, trình duyệt của bạn gọi **trực tiếp 1 chặng HTTPS** tới `generativelanguage.googleapis.com` bằng chính Key của bạn.
- Tác giả và kho lưu trữ GitHub **không nhận, không trung chuyển, không ghi log** API Key hay bất kỳ dòng hội thoại nào của bạn.

---

## 2. Hướng Dẫn Tạo Gemini API Key Miễn Phí (60 Giây)

1. Truy cập **Google AI Studio**: https://aistudio.google.com/app/apikey
2. Đăng nhập bằng tài khoản Google cá nhân của bạn.
3. Nhấn **Create API key** → chọn tạo trong dự án mới hoặc dự án sẵn có.
4. Sao chép chuỗi khóa API (thường bắt đầu bằng `AIza...`).
5. Mở ứng dụng web **Nocturne**, dán khóa vào mục cài đặt BYOK và chọn mã PIN để mã hóa lưu cục bộ trên trình duyệt của bạn.

> **Mẹo chọn mô hình Gemini:**
> - **`gemini-4-hydrogen` (mặc định):** Tốc độ phản hồi rất nhanh, tối ưu cho nhịp sống đời thường và chơi dài.
> - **`gemini-helium`:** Cân bằng tốc độ và chiều sâu diễn xuất.
> - **`gemini-4-neon` / `gemini-4-carbon`:** Khả năng diễn xuất tâm lý sâu và văn chương tối đa — phù hợp cho các cảnh đối thoại cao trào hoặc điều tra phức tạp.
> - **`gemini-3.5-flash-lite`:** Siêu nhẹ, siêu tốc, tiết kiệm quota.
>
> *Lưu ý:* Ứng dụng tự động đồng bộ danh sách model thực tế mà API Key của bạn được phép gọi (hoặc bạn có thể bấm **"Kiểm tra Key & tải model"** trong Cài đặt). Nếu model mặc định không nằm trong quyền của Key, ứng dụng sẽ tự động chuyển sang model khả dụng gần nhất.

> **Lưu ý an toàn:** Không bao giờ chia sẻ API Key cá nhân lên diễn đàn, ảnh chụp màn hình hoặc kho code công khai. Nếu lỡ để lộ, hãy vào lại Google AI Studio xóa khóa cũ và tạo khóa mới.

---

## 3. Mã Hóa Cục Bộ Trên Thiết Bị (`IndexedDB + PBKDF2 + AES-GCM`)

Toàn bộ dữ liệu chơi của bạn (lịch sử hội thoại, `State Ledger`, nhiều slot nhân vật và API Key nếu bạn chọn ghi nhớ) được bảo vệ ngay trên trình duyệt bằng chuẩn **Web Crypto API**:

1. **Dẫn xuất khóa (`PBKDF2`):** Mã PIN 4–6 số (hoặc mật khẩu riêng) của bạn đi qua **150.000 vòng băm PBKDF2 (SHA-256)** cùng chuỗi muối (`salt`) ngẫu nhiên để sinh khóa mã hóa.
2. **Mã hóa nội dung (`AES-GCM 256-bit`):** Toàn bộ đoạn chat, bản lưu và API Key được mã hóa trước khi ghi vào **IndexedDB** của trình duyệt. Nếu ai đó mở công cụ lập trình trên máy mà không có PIN, dữ liệu chỉ là chuỗi nhị phân vô nghĩa.
3. **Chế độ Phiên Tạm RAM (`Ephemeral Mode`):** Khi sử dụng máy tính công cộng hoặc thiết bị dùng chung, bạn có thể chọn không ghi bất kỳ thứ gì xuống IndexedDB — mọi dữ liệu tự hủy ngay khi đóng tab trình duyệt.

---

## 4. Định Dạng Bản Lưu Di Động `.nocsave`

Vì dữ liệu không nằm trên máy chủ của tác giả, bạn luôn làm chủ hoàn toàn bản lưu của mình thông qua tệp **`.nocsave`**:
- **Xuất (`Export`):** Đóng gói toàn bộ slot nhân vật và lịch sử hội thoại thành 1 tệp `.nocsave` đã mã hóa AES-GCM bằng chính mã PIN của bạn để cất vào Google Drive, USB hoặc chuyển sang điện thoại/máy tính khác.
- **Nhập (`Import`):** Tải lại tệp `.nocsave` trên bất kỳ trình duyệt nào có mở Nocturne và nhập đúng PIN để tiếp tục ngay đúng lượt chơi trước đó.
- **Cảnh báo:** Vì không có máy chủ giữ mật khẩu, nếu bạn quên mã PIN đã dùng để mã hóa bản lưu cục bộ hoặc tệp `.nocsave`, hệ thống **không thể khôi phục** dữ liệu bên trong.

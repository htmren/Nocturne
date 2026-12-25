# Hướng Dẫn Đóng Góp — NOCTURNE (2189)

Cảm ơn bạn đã quan tâm đến việc hoàn thiện phần kỹ thuật và trải nghiệm người dùng của **Nocturne (2189)**.

---

## 1. Phạm Vi Đóng Góp Hợp Lệ

Repository công khai này chào đón các đóng góp kỹ thuật sau:
- Báo lỗi hiển thị, lỗi trải nghiệm trên di động hoặc lỗi khả năng tiếp cận (`accessibility`).
- Đề xuất tối ưu cho công cụ kiểm định dữ liệu (`tools/validate_pack.py`) hoặc giao diện web tĩnh (`web/`).
- Bổ sung kiểm thử cho `schemas/` và `samples/` (không đưa dữ liệu cốt truyện mật vào PR).
- Cải thiện tài liệu kỹ thuật hướng dẫn thiết lập BYOK, quyền riêng tư hoặc cách triển khai tĩnh.

---

## 2. Ranh Giới Canon (Quan Trọng)

- Toàn bộ thế giới **Nocturne (2189)**, lịch sử, quá khứ nhân vật, manh mối ẩn và tuyến cốt truyện được duy trì tập trung tại kho nguồn riêng tư nhằm tránh rò rỉ spoiler cho cộng đồng.
- Repository công khai **không tiếp nhận Pull Request chỉnh sửa lore canon**, thay đổi tiểu sử nhân vật chính hoặc bổ sung yếu tố cốt truyện mật.

---

## 3. Quy Trình Kiểm Thử Trước Khi Mở Pull Request

Trước khi gửi PR, vui lòng chạy trình kiểm định (chỉ dùng thư viện chuẩn của Python 3.11+, không cần cài thêm package):

```bash
python tools/validate_pack.py
```

Nếu bạn muốn kiểm tra một tệp JSON gói thế giới thử nghiệm riêng:

```bash
python tools/validate_pack.py --pack path/to/your_pack.json
```

PR sẽ được GitHub Actions tự động kiểm tra lại qua workflow `.github/workflows/schema-check.yml`.

---

## 4. Quy Ước Mã Nguồn & Bảo Mật

- Không commit API Key, tệp `.env`, tệp bản lưu `.nocsave`, hoặc bất kỳ dữ liệu cá nhân nào.
- Không thêm thư viện theo dõi hành vi người dùng (`analytics` / `telemetry` bên thứ ba) vào mã nguồn `web/` để giữ đúng cam kết quyền riêng tư tuyệt đối.
- Giữ mã nguồn sạch, dễ đọc, có chú thích rõ ràng bằng tiếng Việt hoặc tiếng Anh.

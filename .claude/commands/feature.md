---
description: Làm một mục trong docs/ROADMAP.md theo đúng quy trình (kế hoạch → code → kiểm → cập nhật docs)
argument-hint: <mã mục, vd F1>
---

Làm mục **$ARGUMENTS** trong `docs/ROADMAP.md`, theo đúng quy trình trong `CLAUDE.md`:

1. **Chuẩn bị**
   - Đọc mục $ARGUMENTS (tiêu chí chấp nhận), `docs/API.md`, `docs/DECISIONS.md`.
   - Chạy `git status` và `git branch --show-current`. Nếu đang ở `main` hoặc có thay đổi chưa commit thì dừng lại hỏi.
   - Đối chiếu các endpoint sẽ dùng với code BE thật trong `../ticket-booking` (controller + DTO). Lệch so với `docs/API.md` thì báo.
   - Mục phụ thuộc BE chưa có (⏸) thì dừng lại báo, không làm giả API.

2. **Kế hoạch** (dừng chờ người dùng đồng ý trước khi viết code)
   - Danh sách file tạo/sửa, mỗi file một dòng lý do.
   - Luồng dữ liệu chính (component → api → BE) và cách xử lý từng mã lỗi liên quan.
   - Quyết định kỹ thuật mới (nếu có), kèm phương án đã cân nhắc.
   - Cách kiểm chứng từng tiêu chí chấp nhận.

3. **Thực hiện** sau khi được đồng ý
   - Đề xuất tên nhánh `feature/<mã>-<tên>` cho người dùng tạo (không tự tạo nếu chưa được bảo).
   - Viết code theo quy ước trong `CLAUDE.md`. Không thêm dependency khi chưa hỏi.
   - `npm run check` phải xanh.

4. **Kết thúc**
   - Đánh dấu các tiêu chí đã đạt trong `docs/ROADMAP.md`. Ghi quyết định mới vào `docs/DECISIONS.md`. Cập nhật `docs/API.md` nếu dùng thêm endpoint.
   - Báo cáo ngắn: đã làm gì; tiêu chí nào đã kiểm chứng và bằng cách nào; tiêu chí nào chưa (vd chưa chạy thử với BE).
   - Hướng dẫn người dùng chạy thử bằng tay (URL, tài khoản, thao tác) và đề xuất commit message. Không tự commit.

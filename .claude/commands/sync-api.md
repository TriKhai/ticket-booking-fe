---
description: Dò chỗ lệch giữa src/api/types.ts + docs/API.md và code BE thật trong ../ticket-booking
---

Kiểm tra hợp đồng API giữa FE và BE. **Chỉ đọc và báo cáo, chưa sửa gì.**

1. Liệt kê mọi controller trong `../ticket-booking/src/main/java` (`@RestController`): method, path, quyền
   (`@PreAuthorize`, quy tắc URL trong `SecurityConfig`), kiểu body và kiểu trả về.
2. Đọc mọi DTO (`record`) mà các controller đó dùng, và `ErrorCode.java`.
3. So với `src/api/types.ts` và `docs/API.md`. Báo cáo thành bảng:
   - Endpoint có ở BE mà chưa có trong `docs/API.md` (và ngược lại).
   - Field thiếu / thừa / sai kiểu / sai tên / sai nullable trong `types.ts`.
   - Mã lỗi mới hoặc đổi HTTP status.
4. Đề xuất các sửa cụ thể cho `types.ts`, `docs/API.md` và các hàm trong `src/api/`. Chờ người dùng đồng ý rồi mới sửa,
   sau đó chạy `npm run check` (đổi type có thể làm vỡ chỗ dùng).

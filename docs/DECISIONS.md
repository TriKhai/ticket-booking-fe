# Quyết định kỹ thuật (ADR rút gọn)

Mỗi quyết định: bối cảnh → chọn gì → đánh đổi. Không xoá quyết định cũ; đổi ý thì thêm quyết định mới ghi "thay D?".

## D1. Dev dùng Vite proxy thay vì bật CORS ở BE (2026-12-07)

**Bối cảnh:** FE chạy ở `localhost:5173`, BE ở `localhost:8080`: khác origin, trình duyệt chặn nếu BE không trả header CORS. BE hiện không cấu hình CORS.
**Chọn:** `vite.config.ts` proxy `/api` → `http://localhost:8080`. FE gọi đường dẫn tương đối `/api/v1/...`, trình duyệt chỉ thấy một origin.
**Đánh đổi:** Không phải sửa BE, và giống production (FE và BE sau cùng một domain qua reverse proxy, Mốc 7). Nếu sau này FE và BE khác domain thật thì phải bật CORS ở BE.

## D2. Stack gọn nhẹ: fetch + useState, không React Query / Redux / UI kit (2026-12-07)

**Bối cảnh:** Mục tiêu là hiểu rõ từng dòng, ít "phép thuật" thư viện.
**Chọn:** Một hàm `request()` + hook `useApi()` tự viết. Style bằng Tailwind.
**Đánh đổi:** Không có cache dùng chung, không tự gọi lại khi focus tab, phải tự `reload()` sau khi ghi. Khi số màn hình tăng mà thấy lặp nhiều, cân nhắc TanStack Query (ghi quyết định mới).

## D3. Kiểu dữ liệu API viết tay trong `src/api/types.ts` (2026-12-07)

**Bối cảnh:** BE có Swagger (`/v3/api-docs`), có thể sinh type tự động bằng `openapi-typescript`.
**Chọn:** Viết tay, mỗi type ghi rõ khớp DTO nào, kèm lệnh `/sync-api` để Claude dò chỗ lệch với code BE.
**Đánh đổi:** Có thể lệch khi BE đổi mà quên sửa FE. Bù lại không thêm bước build, và đọc type là hiểu API. Khi BE ổn định (sau Mốc 3) có thể chuyển sang sinh tự động.

## D4. `useApi` theo khoá (key), kết quả gắn với key đã sinh ra nó (2026-12-07)

**Bối cảnh:** Bản đầu gọi `setState({status:'loading'})` trong effect và nhận mảng deps tuỳ ý. oxlint cảnh báo `set-state-in-effect` (render thừa) và `exhaustive-deps` (không kiểm tra tĩnh được deps).
**Chọn:** `useApi(key, fetcher)`. Trạng thái loading được **tính khi render** (`result.key !== key`). Request cũ bị huỷ bằng `AbortController` khi key đổi.
**Đánh đổi:** Người gọi phải tự đưa mọi tham số vào key (vd `` `events?page=${page}` ``). Quên thì đổi tham số mà không gọi lại API.

## D5. Lưu token ở đâu – *để quyết ở F1*

Phương án đang nghiêng về: access token chỉ giữ trong bộ nhớ (biến JS), refresh token trong `localStorage` để F5 không mất phiên.
Rủi ro: XSS đọc được `localStorage`. Phương án an toàn hơn cần BE trả refresh token bằng cookie `HttpOnly` (thay đổi BE, ghi vào "Cần BE" nếu chọn).

## D6. Role và thông tin user lấy từ `GET /users/me`, không tự giải mã JWT (2026-12-07)

**Chọn:** Sau khi đăng nhập / refresh, gọi `/users/me`.
**Đánh đổi:** Thêm một request, nhưng FE không phụ thuộc cấu trúc claim bên trong JWT (BE đổi claim không làm hỏng FE).

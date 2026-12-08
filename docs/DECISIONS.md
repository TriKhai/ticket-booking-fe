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

## D5. Access token trong bộ nhớ, refresh token trong `localStorage` (2026-12-07, F1)

**Bối cảnh:** BE trả cả hai token trong body JSON. Access token sống 15 phút (+60 giây lệch đồng hồ Spring cho phép), refresh token 7 ngày và xoay vòng.
**Chọn:** Access token chỉ ở biến JS (`auth/tokenStore.ts`), F5 là mất và được lấy lại bằng refresh token. Refresh token ở `localStorage` để F5 / tab mới vẫn đăng nhập.
**Phương án đã cân nhắc:**
- Cả hai trong `localStorage`: đơn giản nhất, nhưng XSS lấy được cả access token.
- Cả hai chỉ trong bộ nhớ: an toàn hơn nhưng F5 là đăng xuất, trải nghiệm kém.
- Refresh token trong cookie `HttpOnly`: an toàn nhất (JS không đọc được), nhưng phải sửa BE (B5, để Mốc 7).
**Đánh đổi:** XSS vẫn đọc được refresh token trong `localStorage`. Chấp nhận ở giai đoạn này, ghi B5.

## D6. Role và thông tin user lấy từ `GET /users/me`, không tự giải mã JWT (2026-12-07)

**Chọn:** Sau khi đăng nhập / refresh, gọi `/users/me`.
**Đánh đổi:** Thêm một request, nhưng FE không phụ thuộc cấu trúc claim bên trong JWT (BE đổi claim không làm hỏng FE).

## D7. Refresh: single-flight trong tab + Web Locks giữa các tab (2026-12-07, F1)

**Bối cảnh:** BE xoay vòng refresh token và coi việc gửi lại token đã dùng là bị đánh cắp → thu hồi mọi phiên. Ba tình huống dễ gửi trùng: nhiều request cùng 401; `StrictMode` chạy effect khởi động 2 lần; 2 tab cùng refresh.
**Chọn:** `auth/session.ts`: `refreshSession()` giữ một Promise dùng chung (single-flight). Bọc trong `navigator.locks.request('tb-auth-refresh')` và đọc refresh token **bên trong** khoá, để tab đến sau dùng token tab trước vừa lưu.
**Kiểm chứng:** harness chạy module FE thật với BE thật: 3 request cùng 401 → đúng 1 lần `/auth/refresh`. Đối chứng không single-flight: 2 refresh song song → một cái 401 và log BE `Refresh token reuse detected`.
**Đánh đổi:** Web Locks chỉ có trong secure context (https/localhost); thiếu thì chỉ còn single-flight trong tab. Request A đang bay với token cũ trong lúc B vừa refresh xong thì A dùng luôn token mới, không refresh lần nữa.

## D8. Tách `api/http.ts` (gửi thô) khỏi `api/client.ts` (có xác thực) (2026-12-07, F1)

**Bối cảnh:** `client.ts` cần gọi `refreshSession()`, mà `session.ts` lại cần gửi `/auth/refresh` → import vòng tròn.
**Chọn:** `http.ts` (fetch + `ApiError`, không biết gì về đăng nhập) ← `auth/session.ts` ← `client.ts` ← `api/<module>.ts`. Phụ thuộc đi một chiều. `client.ts` re-export `ApiError`, `toApiError` để đường import cũ không đổi.

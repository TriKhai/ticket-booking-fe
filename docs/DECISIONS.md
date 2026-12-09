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

## D9. Giao diện: biến màu CSS + lớp `.dark`, font hệ thống, component UI tự viết (2026-12-08, U1)

**Bối cảnh:** Cần giao diện chuyên nghiệp hơn, có chế độ sáng và tối, nhưng vẫn giữ stack gọn (D2): không UI kit, không thêm dependency.
**Chọn:**
- Màu khai báo **một lần** bằng biến CSS (`--c-surface`, `--c-ink`, `--c-accent`...) trong `index.css`; lớp `.dark` trên `<html>` đổi giá trị biến.
  Tailwind 4 `@theme inline` biến chúng thành class (`bg-surface`, `text-muted`...). Component không phải viết `dark:` ở mọi chỗ.
- Biến thể `dark:` được định nghĩa lại theo lớp `.dark` (`@custom-variant`), không theo `prefers-color-scheme`, để người dùng chọn được.
- Lựa chọn lưu `localStorage['tb.theme']`; chưa chọn thì theo hệ điều hành (và đổi theo khi hệ điều hành đổi). Script nhỏ trong `index.html`
  đặt lớp `.dark` **trước khi React chạy** để không nháy trắng. Hook `useTheme()` dùng `useSyncExternalStore` đọc lớp đó.
- Font hệ thống (người dùng chọn): không tải gì, hiện đủ dấu tiếng Việt. Cá tính đến từ độ đậm (extrabold) và hình tấm vé.
- Component UI tự viết trong `components/ui/`. `buttonClass()` tách khỏi `Button` để `<Link>` trông như nút mà không lồng `<a>` trong `<button>`.
**Đánh đổi:** Phải tự giữ độ tương phản cho cả 2 bộ màu (đã kiểm: chữ phụ trên nền ≥ 5.7:1, nút chính ≥ 4.9:1; ở chế độ tối nút hồng sáng dùng chữ tối
vì chữ trắng chỉ đạt khoảng 2.9:1). Font hệ thống trông khác nhau đôi chút giữa Windows / macOS / Linux.

## D10. Chặn route bằng route cha `RequireRole`, sai role thì hiện tại chỗ (2026-12-08, F2)

**Bối cảnh:** Cần chặn trang theo role mà không lặp kiểm tra ở từng trang.
**Chọn:** Route cha không có `path`, element là `<RequireRole roles={[...]} />` render `<Outlet />`. Trạng thái `loading` (đang refresh lúc F5) → hiện vòng xoay, không chuyển hướng.
Chưa đăng nhập → `/login?next=...`. Sai role → render `ForbiddenPage` **không đổi URL** (người dùng biết rõ trang nào bị chặn, F5 vẫn thấy lý do).
`next` chỉ nhận đường dẫn nội bộ (`safeNext`) để tránh open redirect.
**Đánh đổi:** Không dùng `loader` của data router để chặn (chặn trước khi render) vì trạng thái đăng nhập nằm trong React Context, loader không đọc được. Khi nào chuyển dữ liệu sang loader thì xem lại.

## D11. Bộ lọc danh sách nằm trên URL, không trong useState (2026-12-08, F6)

**Bối cảnh:** Trang `/events` có 7 tham số lọc + trang. Để trong `useState` thì F5 mất, nút Back không quay lại bộ lọc trước, không gửi link được.
**Chọn:** `useSearchParams` là nguồn sự thật duy nhất. Đổi bộ lọc = `setSearchParams` (đưa về trang 1). Đọc URL → tham số API → key của `useApi`
(`events?…`), nên đổi URL là tự gọi lại API, request cũ bị huỷ (D4). Ô tìm kiếm là input không điều khiển (`defaultValue`) + `key={q}`
để chỉ gửi khi bấm Tìm (không gọi API mỗi lần gõ phím).
Mốc `from` (chỉ hiện sự kiện chưa diễn ra) chốt **một lần** bằng `useState(() => new Date().toISOString())`: tính trong render thì key đổi mỗi lần → gọi API vô hạn.
**Đánh đổi:** URL dài hơn. `page` trên URL đếm từ 1 (cho người đọc), gửi BE thì trừ 1.

## D12. Ô `datetime-local` luôn hiểu là giờ Việt Nam (2026-12-08, F4)

**Bối cảnh:** `<input type="datetime-local">` trả chuỗi không múi giờ (`2026-12-19T21:00`). `new Date(chuỗi)` hiểu theo múi giờ **của máy**:
organizer đang ở nước ngoài (hoặc máy để sai múi giờ) sẽ tạo sự kiện lệch giờ. Sự kiện diễn ra ở Việt Nam nên giờ nhập phải là giờ VN.
**Chọn:** `lib/datetime.ts`: `fromVnInput` gắn `+07:00` rồi `toISOString()` (VN không có giờ mùa hè nên +07:00 luôn đúng);
`toVnInput` dùng `Intl.DateTimeFormat` với `timeZone: 'Asia/Ho_Chi_Minh'` để điền ngược khi sửa. Không tự cộng trừ giờ bằng tay.
Nhãn form ghi rõ "Giờ Việt Nam (GMT+7)".
**Đánh đổi:** Nếu sau này có sự kiện ở múi giờ khác thì phải lưu múi giờ theo địa điểm (BE chưa có).

## D13. `useApi` giữ dữ liệu cũ khi tải lại (2026-12-08, F4)

**Bối cảnh:** Trang quản lý sự kiện gọi `reload()` sau mỗi thao tác (công bố, thêm hạng vé...). Trước đây `reload` đưa trạng thái về
`loading` → trang nháy về skeleton và mọi component con bị unmount (hộp thoại, form đang mở mất trạng thái).
**Chọn:** reload cùng `key` mà lần trước thành công thì vẫn trả `success` + dữ liệu cũ, kèm `refreshing: true`, tới khi dữ liệu mới về
(stale-while-revalidate). Đổi `key` (sang trang khác, đổi bộ lọc) thì vẫn `loading` như cũ để không hiện nhầm dữ liệu của key khác.
**Đánh đổi:** Có vài trăm ms hiện số cũ sau thao tác; chấp nhận vì luôn có thông báo thành công ngay.

## D14. Màu thông báo theo kết quả; lỗi kỹ thuật không lộ ra giao diện (2026-12-09, U2)

**Bối cảnh:** Thông báo thành công đang dùng màu hồng (accent), mỗi trang tự tô một kiểu. Khi BE chưa có endpoint, Spring trả
404 không có `code`, FE in nguyên văn "No static resource api/v1/events." kèm "Mã lỗi: HTTP_404": người dùng không hiểu, và lộ chi tiết hệ thống.
**Chọn:** Một component `Notice` với 3 tông cố định: thành công = xanh lá (token mới `success`), thất bại = đỏ (`danger`), cảnh báo = vàng (`warn`).
`lib/errors.ts` chia lỗi làm 2 loại: **nghiệp vụ** (BE có `code` riêng, câu `detail` viết cho người dùng) → đỏ, giữ câu BE;
**kỹ thuật** (`HTTP_<status>` do FE tự đặt khi BE không gắn code, 5xx, `INTERNAL_ERROR`, mất mạng, lỗi lạ) → cảnh báo vàng với câu chung dễ hiểu.
Mã lỗi không hiện nữa (thay quyết định cũ trong `ErrorBox` là hiện mã để dễ đối chiếu); `code` vẫn dùng trong code để rẽ nhánh.
**Đánh đổi:** Lập trình viên không thấy mã lỗi trên màn hình nữa: xem ở tab Network của DevTools (body ProblemDetail vẫn đầy đủ).

## D15. `/venues` phân trang: trang cần đủ danh sách thì lấy hết các trang (2026-12-09, F9)

**Bối cảnh:** BE đổi `GET /venues` từ mảng sang `PageResponse` (tối đa 50 mỗi trang). Ba chỗ cần **đủ** danh sách: lọc thành phố
ở `/events`, ô chọn địa điểm khi tạo sự kiện, số liệu trang chủ. Chỉ lấy trang đầu thì thiếu khi có trên 50 địa điểm.
**Chọn:** `catalogApi.listAllVenues()` gọi lần lượt `page=0,1,...` với `size=50` tới `totalPages`, chặn trên 20 trang (1000 địa điểm).
Trang quản trị dùng API phân trang thật (F13), không lấy hết.
**Đánh đổi:** Nhiều địa điểm thì nhiều request. Khi tới mức đó nên làm ô chọn có tìm kiếm (`?q=`) thay vì dropdown, và BE nên có API danh sách thành phố.

## D16. Xử lý 401 theo `code` của BE (2026-12-09, F9)

**Bối cảnh:** Task 2.6 (một phiên mỗi user) và khoá tài khoản làm phiên có thể kết thúc vì lý do khác "hết hạn". BE giờ gắn `code`
vào 401: `TOKEN_EXPIRED`, `SESSION_REVOKED`, `ACCOUNT_DISABLED`.
**Chọn:** Trong `api/client.ts`:
- `ACCOUNT_DISABLED`: không refresh (BE đã thu hồi hết), xoá phiên, báo lý do `disabled`.
- `SESSION_REVOKED`: vẫn refresh, vì **nâng** quyền không thu hồi refresh token. Refresh được → `tokenStore.notifyRenewed()` → AuthProvider tải lại `/users/me`
  (menu và quyền vào trang đổi ngay). Refresh hỏng (đăng nhập máy khác, đổi mật khẩu, hạ quyền) → lý do `revoked`.
- Còn lại: như cũ, lý do `expired`.
Lý do giữ trong `AuthContext.endReason`, **không** trong `location.state`: lúc phiên kết thúc, `RequireRole` cũng tự `<Navigate replace>` về `/login`
và đè mất state (test đã bắt được). Trang "Không có quyền" tự gọi `reloadUser()` một lần, phòng trường hợp vừa được cấp quyền.
**Đánh đổi:** F5 trang khi phiên đã bị thu hồi thì chỉ thành "chưa đăng nhập" mà không có lý do (lúc khởi động chỉ có lỗi refresh, không có `code` của access token).

## D17. Token đặt lại mật khẩu: đọc một lần rồi xoá khỏi URL (2026-12-09, F10)

**Bối cảnh:** Link trong mail là `/reset-password?token=...`. Token này đổi được mật khẩu trong 30 phút. Để trên thanh địa chỉ thì nó
nằm trong lịch sử trình duyệt, lọt vào ảnh chụp màn hình, và có thể bị gửi đi qua header `Referer` khi trang tải tài nguyên ngoài.
**Chọn:** `ResetPasswordPage` đọc token vào state bằng `useState(() => ...)` (chỉ lần đầu), rồi `setSearchParams({}, { replace: true })`
để thay URL thành `/reset-password` (không thêm mục lịch sử). Đặt xong thì nếu máy đang đăng nhập cũng đăng xuất luôn, vì BE vừa thu hồi mọi phiên.
**Đánh đổi:** F5 sau khi mở link là mất token, phải bấm lại link trong mail (link vẫn dùng được nếu chưa đặt mật khẩu).

## D18. Trang quản trị: một mục menu + tab con trong `AdminLayout` (2026-12-09, F13)

**Bối cảnh:** F13 có 5 trang cho ADMIN. Thêm cả 5 lên menu chính thì header chật (màn hẹp phải xuống 2–3 hàng) và lẫn với "Sự kiện" công khai.
**Chọn:** `NAV_ITEMS` chỉ có `/admin` "Quản trị" (không `end`, nên sáng ở mọi trang `/admin/**`). Route `admin` có element `AdminLayout`
(thanh tab `NavLink` + `<Outlet />`), các trang là route con. Tab "Tổng quan" có `end` để không sáng ở `/admin/users`.
**Đánh đổi:** tới trang Người dùng cần 2 lần bấm thay vì 1. Đổi lại header gọn và mọi trang quản trị cùng một khung.
Danh sách quản trị (người dùng, sự kiện) giữ bộ lọc trên URL như D11, dùng chung hook `useUrlFilters`.

## D19. Tham số boolean 3 trạng thái gửi dạng chuỗi (`triState`) (2026-12-09, F13)

**Bối cảnh:** `toQuery` bỏ qua `false` (để `onlyAvailable=false` khỏi lên URL). Nhưng `enabled` / `active` có 3 nghĩa:
`true`, `false`, và không lọc. Lọc "Đã khoá" gửi `enabled: false` → bị bỏ → BE trả mọi tài khoản. Lỗi này chỉ lộ ra khi chạy thử.
**Chọn:** `triState(value)` trong `api/query.ts`: `undefined` → không gửi, `true`/`false` → chuỗi `"true"`/`"false"` (luôn gửi).
Hàm API nào có tham số kiểu này thì tự đổi trước khi gọi `toQuery` (`adminApi.searchUsers`, `catalogApi.adminSearchVenues`).
**Đánh đổi:** giữ nguyên hành vi cũ của `toQuery` cho các trang đang chạy đúng, thay vì đổi chung và phải kiểm lại cả trang tìm kiếm công khai.

## D20. Đặt vé: Idempotency-Key theo lựa chọn, FE tự suy ra "hết hạn" (2026-12-09, F7a)

**Bối cảnh:** `POST /bookings` bắt buộc header `Idempotency-Key`. Mục đích: nếu BE đã giữ vé nhưng phản hồi bị mất
(mạng chập chờn), người dùng bấm lại sẽ KHÔNG giữ thêm một đơn nữa. Ngoài ra job hết hạn của BE chỉ quét 15 giây / lần.
**Chọn:**
- Key gắn với **lựa chọn** (danh sách hạng vé + số lượng). Bấm lại với cùng lựa chọn → dùng lại key → BE trả đơn cũ (200).
  Đổi số lượng → key mới (nếu dùng lại key cho nội dung khác, BE trả 422). Thành công → bỏ key.
  Key tạo bằng `crypto.randomUUID()`, thiếu (không phải https / localhost) thì tạo từ `getRandomValues`.
- `displayStatus()`: đơn `HELD` mà `holdExpiresAt` đã qua → hiển thị `EXPIRED`, ẩn nút huỷ. Đồng hồ đếm ngược dùng `useNow()`
  (setInterval 1 giây, chỉ chạy khi còn đơn HELD). Trình đọc màn hình chỉ nghe câu theo phút, không đọc từng giây.
- Lỗi giữ chỗ chỉ xoá khi người dùng đổi số lượng, không xoá khi số vé còn lại tự cập nhật (SOLD_OUT → tải lại sự kiện → lựa chọn bị kẹp xuống).
**Đánh đổi:** FE tự tính trạng thái từ giờ máy khách: đồng hồ máy lệch thì hiển thị lệch vài giây. Chấp nhận được vì BE vẫn là nơi quyết định
(huỷ đơn đã quá giờ → 409, FE tải lại). Tốt hơn là BE trả `EXPIRED` ngay khi đọc (Cần BE B13).

## D21. Trang kết quả thanh toán: tin IPN, không tin URL; hỏi lại trạng thái đơn (2026-12-09, F7b)

**Bối cảnh:** VNPay báo kết quả 2 đường: **IPN** (server VNPay gọi thẳng BE, có chữ ký → BE đổi đơn thành PAID) và **return URL**
(trình duyệt khách quay về `/payment/return?vnp_...`). Return URL không đáng tin để quyết định (khách sửa / tự gõ URL được, tắt tab là mất),
và IPN có thể tới **trước hoặc sau** lúc khách quay về.
**Chọn:**
- Trang return gửi nguyên query cho `GET /payments/vnpay/return` để BE kiểm chữ ký → biết VNPay báo gì (thành công / mã lỗi / chữ ký sai).
  Nhưng trạng thái hiển thị luôn lấy từ **đơn** (`GET /bookings/{id}`), không từ URL.
- Chưa có kết quả cuối (PAID / REFUNDED) và VNPay không báo thất bại → hỏi lại đơn mỗi 2 giây, tối đa 30 giây; quá thì cảnh báo vàng + "Kiểm tra lại".
  Vẫn chờ cả khi đơn đã EXPIRED / CANCELLED: IPN tới muộn vẫn được BE xử lý (còn vé → PAID, hết → REFUNDED).
- Đọc query `vnp_*` một lần rồi thay URL bằng `?booking=<id>` (giống D17): URL gọn, F5 vẫn xem được trạng thái.
- Hẹn giờ hỏi lại là `setInterval` trong effect chỉ phụ thuộc `polling`; `reload` giữ qua `useRef`.
  Lỗi thật test bắt được: để `booking.reload` (hàm mới mỗi render) trong deps + trang render mỗi giây (đồng hồ) → `setTimeout(2s)` bị huỷ trước khi chạy, trang không bao giờ tự cập nhật.
**Đánh đổi:** tối đa 15 request / 30 giây cho một khách đang chờ. Cách gọn hơn là BE đẩy (SSE / WebSocket), chưa cần ở quy mô này.

## D22. Soát vé: camera bằng BarcodeDetector có sẵn của trình duyệt, không thêm thư viện (2026-12-09, F8)

**Bối cảnh:** cần đọc QR từ camera ở cổng. Thư viện (`html5-qrcode`, `@zxing/browser`, `jsQR`) chạy được mọi nơi
nhưng thêm 50–400 kB và là dependency mới (CLAUDE.md: phải hỏi).
**Chọn:**
- Camera: `BarcodeDetector` (API của trình duyệt) + `getUserMedia`. Có trên Chrome / Edge Android, macOS, ChromeOS, Safari iOS 17+;
  **không** có trên Chrome Windows / Linux, và cần https hoặc localhost. Không có thì trang nói rõ, không ẩn đi.
- Luôn có ô **nhập mã**: máy quét cầm tay (USB / Bluetooth) gõ mã như bàn phím + Enter, nên quầy dùng máy tính vẫn soát được.
  Ô giữ focus sau mỗi lần quét, xoá sau khi gửi.
- Camera thấy cùng một QR liên tục khi khách còn giơ máy → chỉ gửi **lần đầu**, tới khi thấy mã khác
  (nếu không, lần quét thứ 2 trả "đã dùng" và che mất thẻ xanh "Mời vào"). Đang gửi thì bỏ qua mã mới.
- FE chỉ lọc mã chắc chắn sai (không đúng dạng `xxx.yyy` hoặc dài quá 64) để khỏi gọi BE; còn lại BE quyết định hết.
- Kết quả: thẻ lớn xanh "Mời vào" / đỏ "Không cho vào" + tên lý do + bíp (Web Audio) + rung, kèm "Lượt #n" để 2 vé hợp lệ liên tiếp
  vẫn phân biệt được. Lỗi mạng → vàng "chưa biết vé hợp lệ hay không" + "Kiểm tra lại vé này" (không bao giờ hiện như "Mời vào").
- Nhật ký + số đã cho vào chỉ lưu trong trang (mất khi tải lại): BE chưa có thống kê soát vé (Cần BE B21).
- Ảnh QR (`GET /tickets/{id}/qr`) cần token nên không đặt thẳng vào `<img src>`: tải Blob → `URL.createObjectURL`, thu hồi khi đóng hộp.
  QR luôn trên nền trắng kể cả chế độ tối (máy quét cần tương phản).
**Đánh đổi:** máy Windows / Linux không có máy quét cầm tay thì chỉ nhập tay được. Nếu thực tế cần, thêm `jsQR` (~45 kB) làm dự phòng.

## D23. Tách code theo trang bằng `lazy` của React Router (2026-12-09, P1)

**Bối cảnh:** gói JS duy nhất 516 kB (gzip 148 kB), Vite cảnh báo. Khách xem sự kiện phải tải cả code admin, soát vé, form sự kiện.
**Chọn:**
- `lazy` của data router (dạng object `{ Component }`), không dùng `React.lazy` + `<Suspense>`: router tải file **trước** khi đổi trang,
  nên trang cũ đứng yên tới khi trang mới sẵn sàng (không nháy khung trống), và lỗi tải file rơi vào `errorElement` như mọi lỗi route.
- Ranh giới: trang **công khai** trong gói chính (người mới vào thấy ngay); trang cần đăng nhập / theo role tách riêng.
  Hàm `page(load, name)` kiểm bằng kiểu rằng `name` là export có thật và là component.
- Route bọc không `path` dưới Layout mang `errorElement` + `hydrateFallbackElement`: lỗi và khung tải hiện **trong** Layout (còn menu).
  React Router hiện fallback của route gần nhất phía trên route lazy; đặt ở route gốc thì mất cả header.
- Lỗi tải file → `RouteErrorPage` (vàng, "Tải lại trang"); nhận ra bằng câu lỗi của trình duyệt, chỉ để chọn lời nhắn, không hiện ra.
**Đánh đổi:** lần đầu vào một trang role tốn thêm 1 request nhỏ (1–7 kB gzip). Gói chính còn 390 kB do React + React Router;
muốn giảm nữa phải tách thư viện (`manualChunks`) để trình duyệt giữ cache lâu, chưa cần.


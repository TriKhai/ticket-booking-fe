# CLAUDE.md – ticket-booking-fe

Frontend React cho hệ thống đặt vé sự kiện. BE là Spring Boot ở repo anh em `../ticket-booking`
(đọc được để tra API, **không sửa** từ repo này).

## Lệnh

| Lệnh | Việc |
|---|---|
| `nvm use` | Dùng Node 22 (theo `.nvmrc`). React Router 8 cần Node ≥ 22.22 |
| `npm run dev` | Dev server http://localhost:5173, proxy `/api` → http://localhost:8080 (đổi bằng `BE_URL=http://localhost:8081 npm run dev`) |
| `npm run check` | **Cổng chất lượng**: `tsc -b` + `oxlint` + `vite build`. Phải xanh trước khi báo xong |
| `npm run typecheck` / `npm run lint` | Chạy riêng từng bước |
| `cd ../ticket-booking && ./run.sh` | Chạy BE (Postgres, Redis, Mailpit qua Docker + Spring Boot) |

## Stack (cố ý gọn nhẹ)

Vite 8 · React 19 · TypeScript 7 · React Router 8 (data router: `createBrowserRouter`) · Tailwind CSS 4 · oxlint. Font hệ thống.
Gọi API bằng `fetch` + `useState` (qua `useApi`), không dùng axios / React Query / Redux / UI kit.
**Không thêm dependency mới khi chưa hỏi người dùng.** Cần thì nêu lý do và phương án không cần thư viện.

## Cấu trúc

```
src/
  api/         http.ts (fetch thô + ApiError), client.ts (request: gắn token, tự refresh), types.ts (khớp DTO BE), <module>.ts
  auth/        tokenStore (nơi duy nhất giữ token), session (refresh single-flight), AuthProvider + useAuth, validation
  lib/         hook và tiện ích dùng chung (useApi, theme, format ngày/số/tiền, labels)
  components/  component dùng lại nhiều trang (Layout, Notice, ErrorBox, FormField, Section, SearchBox, FilterChips, ConfirmDialog, icons, ...)
  components/ui/  khối giao diện cơ bản: Button + buttonClass, fieldClass, Skeleton, Spinner
  pages/       mỗi màn hình một file <Tên>Page.tsx
  router.tsx   bảng định tuyến
docs/          API.md (hợp đồng với BE), ROADMAP.md (việc cần làm), DECISIONS.md (quyết định kỹ thuật)
```

## Quy ước code

- **Gọi BE chỉ qua `src/api/`**. Component không gọi `fetch` trực tiếp. Thêm endpoint: thêm hàm vào `src/api/<module>.ts`.
- **`src/api/types.ts` khớp 1-1 với DTO của BE.** Đổi kiểu ở đây phải đối chiếu file Java tương ứng và cập nhật `docs/API.md`.
- **Lỗi**: mọi lỗi là `ApiError` (`status`, `code`, `message`, `fieldErrors`). Rẽ nhánh theo `code`
  (vd `CONCURRENT_MODIFICATION`), không theo câu chữ. `VALIDATION_FAILED` → hiện `fieldErrors` cạnh từng ô nhập.
- **Thông báo (D14)**: dùng `<Notice tone>`, không tự tô màu hộp thông báo.
  **Thành công = xanh lá** (`success`), **thất bại = đỏ** (`error`), **cảnh báo = vàng** (`warning`). Luôn có icon + chữ, không chỉ dựa vào màu.
  Lỗi API hiện bằng `<ErrorBox>`: lỗi nghiệp vụ (BE có `code` riêng) → đỏ + câu của BE; lỗi **kỹ thuật**
  (`HTTP_xxx`, 5xx, `INTERNAL_ERROR`, `NETWORK_ERROR`, `UNKNOWN`) → **cảnh báo vàng**, câu dễ hiểu.
  **Không bao giờ** hiện câu chữ kỹ thuật của server (vd "No static resource api/v1/events.") hay mã lỗi lên giao diện.
  Cần câu cho người dùng từ một `ApiError` thì dùng `userMessage()` (`lib/errors.ts`), không dùng thẳng `error.message`.
- **Đọc dữ liệu**: dùng `useApi(key, fetcher)`, hiển thị đủ 3 trạng thái loading / error (`<ErrorBox>`) / success.
- **Xác thực**: user hiện tại lấy từ `useAuth()`. Không đọc/ghi token ngoài `auth/tokenStore.ts`.
  Không gọi `/auth/refresh` ngoài `refreshSession()` (lý do: D7). API `/auth/*` gọi với `auth: false`.
- **Form**: dùng `FormField`. Kiểm tra trên FE theo đúng luật `@Valid` của DTO BE, rồi vẫn hiện `fieldErrors` BE trả về.
- **Ghi dữ liệu** (submit form): gọi hàm trong `src/api/` trong event handler, khoá nút khi đang gửi, bắt `ApiError`.
- **Thời gian**: BE gửi/nhận `Instant` UTC dạng ISO (`...Z`). Hiển thị theo giờ `Asia/Ho_Chi_Minh`.
  Ô `datetime-local` → đổi sang ISO UTC trước khi gửi. Không tự cộng trừ múi giờ bằng tay.
- **Tiền**: VND, số nguyên, hiển thị bằng `Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' })`.
- **Phân quyền**: FE chỉ ẩn/hiện menu cho dễ dùng. BE mới là nơi chặn thật, nên không bao giờ coi việc ẩn nút là bảo mật.
  Trang theo role: thêm route con vào nhóm `RequireRole` trong `router.tsx`, menu thêm vào `NAV_ITEMS` (`auth/access.ts`).
  Trang mới không công khai: route dùng `lazy: page(() => import('./pages/XPage'), 'XPage')`, không import tĩnh ở đầu `router.tsx` (D23).
  Trang ADMIN mới: route con của `admin` (trong `AdminLayout`) + một tab trong `TABS` của `AdminLayout.tsx`, không thêm lên menu chính (D18).
- **Danh sách có bộ lọc**: bộ lọc + trang nằm trên URL, dùng `useUrlFilters` (`lib/useUrlFilters.ts`).
  Tham số boolean 3 trạng thái (`enabled`, `active`) phải qua `triState()` trước `toQuery`, vì `toQuery` bỏ `false` (D19).
- **Giao diện**: chữ tiếng Việt. Style bằng class Tailwind, không tạo file CSS mới (chỉ có `src/index.css`).
- **Màu (D9)**: chỉ dùng màu của bộ token: `bg-paper`, `bg-surface`, `bg-sunken`, `text-ink`, `text-muted`, `border-line`,
  `bg-accent`/`text-on-accent`, `bg-stub`/`text-on-stub`, `danger`, `warn`, `success`. **Không** dùng màu Tailwind có sẵn (`slate-*`, `indigo-*`...)
  vì chúng không tự đổi khi sang chế độ tối. Cần màu mới thì thêm biến vào cả `:root` và `.dark` trong `index.css`.
- **Nút**: `<Button>` cho hành động, `<Link className={buttonClass()}>` cho điều hướng. Đang gửi: `<Button loading>`.
- **Đang tải**: dùng `<Skeleton>` có kích thước gần đúng nội dung thật, không dùng chữ "Đang tải...".
- **Icon**: thêm vào `components/icons.tsx` (SVG nét, `currentColor`). Nút chỉ có icon phải có `aria-label`.
- **Chuyển động**: hạn chế; mọi animation chạy tự động phải có `motion-reduce:animate-none`.
- Component là function + named export (`export function HomePage`). TypeScript strict, không `any`, không `// @ts-ignore`.
- Không để lại `console.log`. Không đưa token vào URL hay log.

## Sự thật về BE cần nhớ (đã kiểm từ code BE)

- Mọi API dưới `/api/v1`. Lỗi là ProblemDetail (RFC 9457) + field `code`. Phân trang trả `PageResponse`
  (`content, page, size, totalElements, totalPages`), query `?page=0&size=20&sort=startsAt,desc`.
- Access token (JWT) sống **15 phút**. Refresh token sống **7 ngày** và **xoay vòng**: mỗi lần refresh nhận cặp mới.
  **Dùng lại refresh token cũ = BE coi là bị đánh cắp và thu hồi mọi phiên.** Vì vậy khi nhiều request cùng gặp 401,
  chỉ được gọi `/auth/refresh` **một lần** (các request khác chờ kết quả đó).
- 401 có `code`: `TOKEN_EXPIRED`, `SESSION_REVOKED` (đăng nhập máy khác / đổi mật khẩu / đổi role), `ACCOUNT_DISABLED` (bị khoá). Xử lý ở `api/client.ts` (D16).
  Spring cho lệch đồng hồ 60 giây: token sống thực tế = TTL + 60 giây.
- **Một phiên mỗi user**: đăng nhập ở nơi khác là phiên cũ bị đá. Khi test: thao tác API bằng một tài khoản TRƯỚC khi đăng nhập tài khoản đó trên giao diện.
  Muốn thử luồng refresh nhanh: chạy BE bằng `APP_JWT_ACCESSTOKENTTL=20s ./run.sh` (token hết hạn sau khoảng 80 giây).
- Role nằm trong JWT. Đổi role → token cũ bị thu hồi (`SESSION_REVOKED`); nâng quyền thì refresh lấy được role mới, FE tự tải lại `/users/me`. Lấy thông tin user bằng `GET /users/me`.
- `GET /venues` trả **trang** (không phải mảng); cần đủ thì dùng `catalogApi.listAllVenues` (D15). Địa điểm / thể loại có `active`; API công khai chỉ trả cái đang dùng.
- ORGANIZER truy cập event không phải của mình → **404** (không phải 403).
- Sửa event phải gửi `version` lấy từ lần đọc trước. Sai version → 409 `CONCURRENT_MODIFICATION` → bảo người dùng tải lại.
- `UserResponse` có field tên `createAt` (BE đặt thiếu chữ d). Giữ nguyên cho tới khi BE sửa.
- BE **không bật CORS**. Dev đi qua Vite proxy.
- **Đặt vé (Mốc 3)**: `POST /bookings` bắt buộc header `Idempotency-Key` (dùng lại key khi bấm lại cùng lựa chọn, D20). Giữ 10 phút, tối đa 8 vé / người / sự kiện.
  Đơn `HELD` quá `holdExpiresAt` có thể chưa đổi trạng thái (job 15 giây) → hiển thị qua `displayStatus()` (`pages/bookings/bookingRules.ts`).
  Đơn chỉ có `eventId` / `ticketTypeId` → lấy tên qua `fetchEventInfo(s)` (`pages/bookings/eventInfo.ts`). Test hết hạn nhanh: BE chạy với `APP_BOOKING_HOLDTTL=45s`.
- **Thanh toán (Mốc 4)**: `POST /bookings/{id}/payment-url` → chuyển trình duyệt sang VNPay → về `/payment/return?vnp_...`. Trang return
  **không** quyết định kết quả: đơn chỉ thành PAID khi IPN tới BE → FE hỏi lại đơn (D21). Local không có IPN thật (cần ngrok);
  test tự ký IPN bằng `VNPAY_HASH_SECRET` (xem `Workspace/dl/anh-fe-f7/test/test-f7b.mjs`).
- **Vé (Mốc 5)**: vé phát hành ngay khi đơn PAID (trong transaction IPN), 1 vé / người. `GET /tickets/{id}/qr` trả PNG cần token → tải Blob.
  Soát vé `POST /checkin {eventId, code}`: chủ sự kiện hoặc STAFF được phân công; BE kiểm chữ ký HMAC của `code`. Camera dùng `BarcodeDetector` (D22).
  BE chạy cần `TICKET_SIGNING_SECRET` trong `.env`. Email (vé, hoàn tiền) xem ở Mailpit http://localhost:8025.
- API công khai `GET /events` chỉ trả event `PUBLISHED`; chi tiết event DRAFT/CANCELLED → 404. Sắp xếp chỉ nhận `startsAt`, `createdAt`, `title` (khác → 400 `INVALID_PARAMETER`). `size` tối đa 50.

## Quy trình làm việc (bắt buộc)

1. Việc cần làm nằm trong `docs/ROADMAP.md`. Mỗi lần làm **một** mục, trên nhánh `feature/<mã>-<tên>` (vd `feature/f1-auth`)
   tách từ `develop` (giống repo BE: `feature/*` → PR → `develop` → PR → `main` khi xong một mốc).
2. Mục lớn (nhiều file, có quyết định kỹ thuật): **lập kế hoạch trước** (file sẽ sửa, luồng dữ liệu, rủi ro),
   chờ người dùng đồng ý rồi mới viết code.
3. Viết code theo quy ước trên. Có quyết định kỹ thuật mới thì ghi vào `docs/DECISIONS.md`.
4. Chạy `npm run check` cho tới khi xanh. Luồng có gọi BE thì chạy thử thật (BE bật) hoặc nói rõ là chưa chạy thử.
5. Cập nhật `docs/ROADMAP.md` (đánh dấu xong, ghi chú) và `docs/API.md` nếu dùng thêm endpoint.
6. Báo cáo: đã làm gì, đã kiểm chứng thế nào, còn gì chưa làm.
   **Xong mục nào commit mục đó** trên nhánh của nó (`feat(fe-auth): ...`, `fix(fe-events): ...`).
   Người dùng tự `git push` và mở PR vào `develop` trên GitHub. Claude không push, không merge.
7. BE thiếu API hoặc có bug: **không sửa BE từ repo này**, ghi vào mục "Cần BE" trong `docs/ROADMAP.md` và báo người dùng.

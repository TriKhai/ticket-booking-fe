# Hợp đồng API với BE

> Nguồn sự thật là code BE (`../ticket-booking`). File này tóm tắt những gì FE dùng, đối chiếu lần cuối: **2026-12-07**
> (BE nhánh `feature/m2-organizer-api`). Bổ sung sự kiện công khai: **2026-12-08** (BE `develop`, PR #7).
> Bổ sung quản trị & tài khoản: **2026-12-09** (BE nhánh `feature/m2-admin-gaps`, migration V7). Kiểu dữ liệu chi tiết nằm ở `src/api/types.ts`.
> Đổi API: sửa BE → sửa `types.ts` → sửa file này. Có thể nhờ Claude chạy `/sync-api` để dò chỗ lệch.

Prefix chung: `/api/v1`. Header xác thực: `Authorization: Bearer <accessToken>`.

## 1. Định dạng chung

**Lỗi** (mọi lỗi, mọi endpoint): ProblemDetail + `code`
```json
{ "status": 409, "title": "Conflict", "detail": "Dữ liệu đã bị người khác thay đổi, vui lòng tải lại",
  "code": "CONCURRENT_MODIFICATION" }
```
Lỗi validation (400) có thêm `errors`:
```json
{ "status": 400, "detail": "Dữ liệu không hợp lệ", "code": "VALIDATION_FAILED",
  "errors": { "title": "must not be blank", "validTimeline": "Phải có saleStartsAt < saleEndsAt <= startsAt" } }
```

**Phân trang** (`PageResponse<T>`): `{ content: T[], page, size, totalElements, totalPages }`.
Query: `?page=0&size=20&sort=startsAt,desc` (`page` đếm từ 0).

**401 từ tầng xác thực** có body ProblemDetail + `code` (từ 2026-12-09, `ProblemAuthenticationEntryPoint`; trước đó body rỗng):

| code | Khi nào | FE làm gì (`api/client.ts`, D16) |
|---|---|---|
| `TOKEN_EXPIRED` | Access token hết hạn | Refresh rồi gửi lại |
| `SESSION_REVOKED` | `token_version` đã đổi: đăng nhập ở máy khác (1 phiên/user, Task 2.6), đổi mật khẩu, đổi role | Vẫn refresh. Được (vừa **nâng** quyền) → tải lại `/users/me`. Hỏng → về `/login`, báo "phiên đã kết thúc" |
| `ACCOUNT_DISABLED` | Admin khoá tài khoản | Không refresh, xoá phiên, về `/login`, báo "bị khoá" |
| `INVALID_TOKEN`, `UNAUTHENTICATED` | Token hỏng / không gửi token | Như hết hạn |

**403** cũng có body + `code: FORBIDDEN` (kể cả 403 ở tầng URL như CUSTOMER gọi `/admin/**`).
Spring Security cho **lệch đồng hồ 60 giây**: token sống thực tế = TTL + 60 giây.

**Thời gian**: chuỗi ISO-8601 UTC, vd `"2026-12-31T13:00:00Z"`. **Tiền**: số nguyên VND.

## 2. Endpoint

### Auth – công khai (`auth/AuthController`)
| Method | Path | Body | Trả về | Lỗi |
|---|---|---|---|---|
| POST | `/auth/register` | `RegisterRequest` | 201 `TokenResponse` | 400, 409 `EMAIL_ALREADY_USED` |
| POST | `/auth/login` | `LoginRequest` | 200 `TokenResponse` | 401 `INVALID_CREDENTIALS` |
| POST | `/auth/refresh` | `RefreshRequest` | 200 `TokenResponse` (cặp token **mới**) | 401 `INVALID_REFRESH_TOKEN` |
| POST | `/auth/logout` | `RefreshRequest` | 204 | |

Đăng ký luôn tạo role `CUSTOMER` và trả token luôn (không cần login sau đó).
Refresh token dùng một lần: gửi lại token đã dùng → 401 và BE thu hồi mọi phiên của user (đã kiểm: log `Refresh token reuse detected`).
**Một phiên mỗi user** (Task 2.6): đăng nhập ở nơi mới thì phiên cũ bị đá (`SESSION_REVOKED`, refresh cũ cũng bị thu hồi).
Đổi role: tăng `token_version` (access token cũ → `SESSION_REVOKED`); **hạ** quyền thì thu hồi cả refresh token, **nâng** quyền thì refresh vẫn dùng được.
Khoá tài khoản: thu hồi hết → `ACCOUNT_DISABLED`. Đăng nhập bằng tài khoản bị khoá → `INVALID_CREDENTIALS` (cùng câu với sai mật khẩu).

### Tài khoản (`auth/AccountController`, `user/UserController`) – F10
| Method | Path | Quyền | Body | Trả về | Lỗi |
|---|---|---|---|---|---|
| PUT | `/users/me` | đã đăng nhập | `{ fullName }` (≤ 100) | `UserResponse` | 400 |
| PUT | `/users/me/password` | đã đăng nhập | `{ currentPassword, newPassword }` (8–72) | `TokenResponse` mới cho máy này; máy khác bị đăng xuất | 400 `WRONG_PASSWORD` |
| POST | `/auth/forgot-password` | công khai | `{ email }` | **luôn 204** (không cho dò email) | 400 |
| POST | `/auth/reset-password` | công khai | `{ token, newPassword }` | 204 | 400 `INVALID_RESET_TOKEN` |

Mail đặt lại mật khẩu chứa link `${FRONTEND_URL}/reset-password?token=...` (mặc định `http://localhost:5173`), sống 30 phút. Dev: xem mail ở Mailpit.

### User – cần đăng nhập
| Method | Path | Quyền | Body | Trả về | Lỗi |
|---|---|---|---|---|---|
| GET | `/users/me` | đã đăng nhập | | `UserResponse` | 401 |
| GET | `/admin/users?q=&role=&enabled=&page=&size=` | ADMIN | | `PageResponse<AdminUserResponse>` (`q` tìm trong email + họ tên; mặc định `createdAt` giảm dần) | |
| PUT | `/admin/users/{id}/role` | ADMIN | `ChangeRoleRequest` (CUSTOMER / ORGANIZER / STAFF) | 200 `UserResponse` | 400 `ROLE_NOT_ASSIGNABLE` (cấp ADMIN, hoặc đổi role của ADMIN), 404 |
| PUT | `/admin/users/{id}/enabled` | ADMIN | `{ enabled }` | `AdminUserResponse` | 400 `USER_NOT_MODIFIABLE` (khoá ADMIN), 404 |
| GET | `/admin/stats` | ADMIN | | `{ usersByRole, disabledUsers, eventsByStatus, tickets: { total, available, taken } }` | |

`AdminUserResponse` có `enabled` và `createdAt` (đúng chính tả); `UserResponse` của `/users/me` vẫn là `createAt` (B2).

### Danh mục (`event/CatalogController`)
| Method | Path | Quyền | Body | Trả về | Lỗi |
|---|---|---|---|---|---|
| GET | `/categories` | công khai | | `CategoryResponse[]`, **chỉ thể loại đang dùng** | |
| GET | `/venues?q=&city=&page=&size=` | công khai | | **`PageResponse<VenueResponse>`** (trước 2026-12-09 là mảng), chỉ địa điểm đang dùng, sắp theo thành phố + tên | |
| GET | `/venues/{id}` | công khai | | `VenueResponse` | 404 (cả khi đã ẩn) |
| GET | `/admin/venues?q=&city=&active=&page=&size=` | ADMIN | | `PageResponse<VenueResponse>`, cả địa điểm đã ẩn | |
| GET | `/admin/venues/{id}` | ADMIN | | `VenueResponse` | 404 |
| POST | `/admin/venues` | ADMIN | `VenueRequest` | 201 `VenueResponse` | 400 |
| PUT | `/admin/venues/{id}` | ADMIN | `VenueRequest` | 200 `VenueResponse` | 400, 404 |
| PUT | `/admin/venues/{id}/active` | ADMIN | `{ active }` | `VenueResponse` | 404 |
| DELETE | `/admin/venues/{id}` | ADMIN | | 204 | 409 `VENUE_IN_USE` (đã có sự kiện → chỉ ẩn được) |
| GET | `/admin/categories` | ADMIN | | `CategoryResponse[]`, cả thể loại đã ẩn | |
| POST | `/admin/categories` | ADMIN | `{ code: [A-Z][A-Z0-9_]*, ≤ 30; name ≤ 100 }` | 201 `CategoryResponse` | 409 `CATEGORY_CODE_DUPLICATED` |
| PUT | `/admin/categories/{id}` | ADMIN | `{ name }` (mã không đổi) | `CategoryResponse` | 404 |
| PUT | `/admin/categories/{id}/active` | ADMIN | `{ active }` | `CategoryResponse` | 404 |

`VenueResponse` và `CategoryResponse` có thêm `active`. Sự kiện **mới** không chọn được địa điểm / thể loại đã ẩn (400 `INVALID_REFERENCE`);
sự kiện cũ **giữ nguyên** được khi sửa. FE cần đủ danh sách (lọc thành phố, chọn địa điểm) thì dùng `catalogApi.listAllVenues` (D15).

### Sự kiện công khai (`event/PublicEventController`) – không cần đăng nhập (F6)
| Method | Path | Query | Trả về | Lỗi |
|---|---|---|---|---|
| GET | `/events` | `q, city, venueId, categoryCodes (lặp), from, to, priceFrom, priceTo, onlyAvailable, page, size (≤ 50), sort` | `PageResponse<EventSummary>` | 400 `INVALID_PARAMETER` (sort lạ) |
| GET | `/events/{id}` | | `PublicEventDetail` (hạng vé xếp giá tăng dần) | 404 `RESOURCE_NOT_FOUND` |

- Chỉ trả event `PUBLISHED`. Nháp / đã huỷ / không có → 404 (không phân biệt).
- `q`: tên chứa chuỗi, **không phân biệt hoa thường**. `city`: khớp đúng tên (không phân biệt hoa thường). `categoryCodes` nhiều giá trị = HOẶC.
- `priceFrom/priceTo/onlyAvailable`: có **ít nhất 1 hạng vé** thoả cùng lúc. `sort` chỉ nhận `startsAt | createdAt | title` (mặc định `startsAt`).
- `onSale` = `saleStartsAt <= now < saleEndsAt`. `minPrice` null khi chưa có hạng vé.

### Sự kiện của ORGANIZER (`event/OrganizerEventController`) – quyền ORGANIZER
Event không phải của mình → **404** ở mọi endpoint.

| Method | Path | Body | Trả về | Lỗi đáng chú ý |
|---|---|---|---|---|
| POST | `/organizer/events` | `EventRequest` (có `ticketTypes`) | 201 `EventResponse` (status `DRAFT`) | 400 `INVALID_REFERENCE` (venue/category không tồn tại), 409 `TICKET_TYPE_NAME_DUPLICATED` |
| GET | `/organizer/events` | | `PageResponse<OrganizerEventSummary>` (mặc định size 20, `startsAt` giảm dần) | |
| GET | `/organizer/events/{id}` | | `EventResponse` | 404 |
| PUT | `/organizer/events/{id}` | `EventRequest` (**bắt buộc `version`**, bỏ qua `ticketTypes`) | `EventResponse` | 409 `CONCURRENT_MODIFICATION`, 409 `EVENT_NOT_EDITABLE` |
| POST | `/organizer/events/{id}/publish` | | `EventResponse` | 409 `EVENT_HAS_NO_TICKET_TYPES`, 409 `INVALID_STATUS_TRANSITION` |
| POST | `/organizer/events/{id}/cancel` | | `EventResponse` | 409 `INVALID_STATUS_TRANSITION` |
| POST | `/organizer/events/{id}/ticket-types` | `TicketTypeRequest` | 201 `TicketTypeResponse` | 409 `EVENT_NOT_EDITABLE`, 409 `TICKET_TYPE_NAME_DUPLICATED` |
| PATCH | `/organizer/events/{id}/ticket-types/{ttId}/quantity` | `QuantityChangeRequest` | `TicketTypeResponse` | 409 `QUANTITY_BELOW_SOLD` |

Quy tắc nghiệp vụ FE nên biết (BE vẫn kiểm lại):
- Sửa được khi `DRAFT`, hoặc `PUBLISHED` nhưng chưa tới `saleStartsAt`.
- Publish: phải là `DRAFT`, có ≥ 1 hạng vé, `saleStartsAt` ở tương lai.
- `categoryIds` 1–3 phần tử. `ticketTypes` tối đa 10. `maxPerOrder` 1–10. `startsAt` ở tương lai.

### Bổ sung cho ORGANIZER (2026-12-09) – F11
| Method | Path | Body | Trả về | Lỗi |
|---|---|---|---|---|
| GET | `/organizer/events?status=&q=&page=&size=` | | `PageResponse<OrganizerEventSummary>` | |
| DELETE | `/organizer/events/{id}` | | 204 | 409 `EVENT_NOT_EDITABLE` (không phải DRAFT) |
| PUT | `/organizer/events/{id}/ticket-types/{ttId}` | `{ name, price, maxPerOrder }` (số lượng vẫn dùng PATCH .../quantity) | `TicketTypeResponse` | 409 `EVENT_NOT_EDITABLE`, `TICKET_TYPE_NAME_DUPLICATED`, `CONCURRENT_MODIFICATION` |
| DELETE | `/organizer/events/{id}/ticket-types/{ttId}` | | 204 | 409 `TICKET_TYPE_IN_USE` (đã có người đặt), `EVENT_HAS_NO_TICKET_TYPES` (hạng cuối của sự kiện đã công bố), `EVENT_NOT_EDITABLE` |
| GET | `/organizer/staff?q=` | | `[{ userId, email, fullName }]`, tối đa 20 STAFF đang hoạt động | |
| GET | `/organizer/events/{id}/staff` | | `StaffResponse[]` | 404 |
| PUT | `/organizer/events/{id}/staff` | `{ userIds: [...] }` (≤ 50, **gán lại toàn bộ**) | `StaffResponse[]` | 400 `INVALID_STAFF` (không phải STAFF / bị khoá) |

### STAFF (`event/StaffAssignmentController`) – F12
| Method | Path | Trả về | Lỗi |
|---|---|---|---|
| GET | `/staff/events` | `OrganizerEventSummary[]` (không phân trang) – sự kiện mình được phân công | |
| GET | `/staff/events/{id}` | `EventResponse` | 404 nếu không được phân công |

### Admin – sự kiện (`event/AdminEventController`) – F13
| Method | Path | Trả về | Lỗi |
|---|---|---|---|
| GET | `/admin/events?q=&status=&organizerId=&from=&to=&page=&size=` | `PageResponse<AdminEventSummary>` (mọi trạng thái, mọi organizer; kèm `organizer {id, email, fullName}`) | |
| GET | `/admin/events/{id}` | `AdminEventDetail { event: EventResponse, organizer }` | 404 |
| POST | `/admin/events/{id}/cancel` | `AdminEventDetail` | 409 `INVALID_STATUS_TRANSITION` |

### Đặt vé (`booking/BookingController`) – mọi role đã đăng nhập (BE Mốc 3, FE F7a)
| Method | Path | Trả về | Lỗi |
|---|---|---|---|
| POST | `/bookings` + header `Idempotency-Key` (1..64 ký tự), body `HoldRequest {eventId, items[{ticketTypeId, quantity}]}` | 201 `BookingResponse` (HELD, giữ 10 phút). Cùng key + cùng body → **200** đơn cũ, không trừ vé lần 2 | 409 `SOLD_OUT`, 409 `EVENT_NOT_ON_SALE`, 400 `QUANTITY_EXCEEDS_LIMIT` (vượt `maxPerOrder` **hoặc** quá 8 vé / người / sự kiện tính cả HELD + PAID), 400 `INVALID_REFERENCE` (hạng vé không thuộc sự kiện), 400 `INVALID_PARAMETER` (trùng hạng vé, key sai độ dài), 422 `IDEMPOTENCY_KEY_REUSED` (cùng key, body khác) |
| GET | `/bookings/me?page=&size=` | `PageResponse<BookingSummary>` mới nhất trước (mặc định `createdAt,desc`, 20) | |
| GET | `/bookings/{id}` | `BookingResponse` (có `items[{ticketTypeId, quantity, unitPrice}]`) | 404 (không có / của người khác) |
| POST | `/bookings/{id}/cancel` | `BookingResponse` (CANCELLED, vé nhả lại ngay) | 409 `BOOKING_NOT_CANCELLABLE` (không còn HELD) |

Ghi chú:
- `BookingStatus`: `HELD → PAID | EXPIRED | CANCELLED`, `PAID → REFUNDED` (PAID / REFUNDED có từ Mốc 4).
- Job hết hạn quét 15 giây / lần: đơn quá `holdExpiresAt` có thể vẫn là `HELD` tới lần quét sau. FE hiển thị là hết hạn (D20).
- Đơn chỉ có `eventId` / `ticketTypeId`, chưa có tên (Cần BE B10). FE lấy tên qua `GET /events/{id}`.
- Cấu hình (`app.booking.hold-ttl` = 10m, `max-tickets-per-user` = 8) chưa có API đọc (Cần BE B12).

### Thanh toán VNPay (`payment/PaymentController`) – BE Mốc 4, FE F7b
| Method | Path | Trả về | Lỗi |
|---|---|---|---|
| POST | `/bookings/{id}/payment-url` (chủ đơn) | `{ paymentUrl }` – link VNPay đã ký, `vnp_ExpireDate` = `holdExpiresAt`, `vnp_ReturnUrl` = `app.payment.vnpay.return-url` (mặc định `http://localhost:5173/payment/return`) | 409 `BOOKING_NOT_PAYABLE` (không còn HELD / đã quá giờ), 404 |
| GET | `/payments/vnpay/return?vnp_...` (không cần đăng nhập) | `{ signatureValid, success, bookingRef, responseCode }` – CHỈ để hiển thị, không đổi DB. `bookingRef` = id đơn bỏ dấu "-" | |
| GET | `/payments/vnpay/ipn?vnp_...` | VNPay gọi server-to-server (FE không gọi). `{RspCode, Message}`. Đơn HELD → PAID; tới sau khi hết hạn: còn vé → PAID, hết vé → REFUNDED; khách huỷ trên VNPay → ghi FAILED, đơn vẫn HELD | |

Ghi chú:
- Thành công khi `vnp_ResponseCode` và `vnp_TransactionStatus` đều `00`. Bảng câu cho mã khác: `pages/bookings/paymentRules.ts`.
- Huỷ sự kiện (organizer / admin): đơn PAID → REFUNDED, đơn HELD → CANCELLED + nhả vé.
- Chạy local không có IPN thật (VNPay không gọi được localhost) → dùng ngrok (BE `task4.md` Phần 4.3) hoặc test tự ký IPN.

### Vé & soát vé (`ticket/TicketController`) – BE Mốc 5, FE F8
| Method | Path | Trả về | Lỗi |
|---|---|---|---|
| GET | `/tickets/me?page&size` | `PageResponse<TicketResponse>` – vé của tôi, xếp theo giờ diễn (sớm trước) | |
| GET | `/tickets/{id}/qr` | ảnh **PNG** 300×300 của `code` (cần token → FE tải Blob, `URL.createObjectURL`) | 404 nếu không phải vé của mình |
| POST | `/checkin` (ORGANIZER chủ sự kiện / STAFF được phân công) | `CheckinRequest {eventId, code}` → `CheckinResponse {ticketId, ticketTypeName, checkedInAt}` | 403 `FORBIDDEN`, 400 `INVALID_TICKET`, 409 `TICKET_WRONG_EVENT` / `ALREADY_CHECKED_IN` / `TICKET_VOIDED` |

Ghi chú:
- `TicketResponse {id, bookingId, eventId, eventTitle, startsAt, ticketTypeName, code, status, checkedInAt}`; `status`: `ISSUED` / `CHECKED_IN` / `VOIDED`.
- Vé phát hành **trong cùng transaction IPN** khi đơn thành PAID (1 vé / 1 người: đơn 3 vé → 3 vé). Đơn REFUNDED → vé chưa dùng thành VOIDED.
- `code` = `base64url(16 byte id) + "." + base64url(16 byte HMAC-SHA256)` (45 ký tự). BE kiểm chữ ký trước khi đụng DB; sửa 1 ký tự → `INVALID_TICKET`.
- Soát vé là `UPDATE ... WHERE status = 'ISSUED'`: 2 cổng quét cùng vé cùng lúc thì chỉ 1 bên được.
- BE gửi email (outbox) khi phát hành vé và khi hoàn tiền: xem Mailpit http://localhost:8025 khi chạy local.

## 3. Bảng mã lỗi (`common/error/ErrorCode.java`)

| code | HTTP | Ý nghĩa |
|---|---|---|
| `VALIDATION_FAILED` | 400 | Body sai, xem `errors` |
| `INVALID_REFERENCE` | 400 | venueId / categoryId không tồn tại |
| `ROLE_NOT_ASSIGNABLE` | 400 | Không cấp được role này |
| `INVALID_CREDENTIALS` | 401 | Sai email/mật khẩu |
| `INVALID_REFRESH_TOKEN` | 401 | Refresh token hết hạn / bị thu hồi → đăng nhập lại |
| `FORBIDDEN` | 403 | Không đủ quyền |
| `RESOURCE_NOT_FOUND` | 404 | Không có, hoặc không phải của mình |
| `EMAIL_ALREADY_USED` | 409 | |
| `CONCURRENT_MODIFICATION` | 409 | Version cũ → tải lại |
| `EVENT_NOT_EDITABLE` | 409 | Đã qua giờ mở bán / đã huỷ |
| `INVALID_STATUS_TRANSITION` | 409 | Chuyển trạng thái sai |
| `EVENT_HAS_NO_TICKET_TYPES` | 409 | Publish khi chưa có hạng vé |
| `QUANTITY_BELOW_SOLD` | 409 | Giảm vé dưới số đã bán |
| `TICKET_TYPE_NAME_DUPLICATED` | 409 | Trùng tên hạng vé trong event |
| `INVALID_STAFF` | 400 | Phân công user không phải STAFF / đã bị khoá |
| `USER_NOT_MODIFIABLE` | 400 | Khoá tài khoản ADMIN |
| `WRONG_PASSWORD` | 400 | Mật khẩu hiện tại không đúng (đổi mật khẩu) |
| `INVALID_RESET_TOKEN` | 400 | Link đặt lại mật khẩu sai / hết hạn / đã dùng |
| `VENUE_IN_USE` | 409 | Xoá địa điểm đã có sự kiện → chỉ ẩn được |
| `CATEGORY_CODE_DUPLICATED` | 409 | |
| `TICKET_TYPE_IN_USE` | 409 | Xoá hạng vé đã có người đặt |
| `SOLD_OUT` | 409 | Không đủ vé (giữ chỗ) |
| `EVENT_NOT_ON_SALE` | 409 | Chưa mở bán / đã ngừng bán / không PUBLISHED |
| `QUANTITY_EXCEEDS_LIMIT` | 400 | Vượt `maxPerOrder` hoặc vượt 8 vé / người / sự kiện (chung một mã, xem B15) |
| `IDEMPOTENCY_KEY_REUSED` | 422 | Cùng `Idempotency-Key` nhưng nội dung đơn khác |
| `BOOKING_NOT_CANCELLABLE` | 409 | Huỷ đơn không còn HELD |
| `BOOKING_NOT_PAYABLE` | 409 | Xin link thanh toán khi đơn không còn HELD hoặc đã quá giờ |
| `INVALID_TICKET` | 400 | Mã vé sai / bị sửa / không tồn tại |
| `TICKET_WRONG_EVENT` | 409 | Vé thật nhưng của sự kiện khác |
| `ALREADY_CHECKED_IN` | 409 | Vé đã soát (BE có ghi giờ trong `detail` nhưng dạng ISO thô, FE không hiện – B20) |
| `TICKET_VOIDED` | 409 | Vé đã bị huỷ (đơn được hoàn tiền) |
| `INTERNAL_ERROR` | 500 | Lỗi không lường trước |

401 tầng xác thực: `TOKEN_EXPIRED`, `SESSION_REVOKED`, `ACCOUNT_DISABLED`, `INVALID_TOKEN`, `UNAUTHENTICATED` (bảng ở mục 1).

Mã do FE tự sinh (không từ BE): `NETWORK_ERROR` (không tới được máy chủ), `HTTP_<status>` (lỗi không có `code`, vd proxy 502 khi BE tắt, 404 "No static resource" khi BE chưa có endpoint), `SESSION_EXPIRED` (refresh thất bại, phải đăng nhập lại), `UNKNOWN`.

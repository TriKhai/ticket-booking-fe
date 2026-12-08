# Hợp đồng API với BE

> Nguồn sự thật là code BE (`../ticket-booking`). File này tóm tắt những gì FE dùng, đối chiếu lần cuối: **2026-12-07**
> (BE nhánh `feature/m2-organizer-api`). Bổ sung sự kiện công khai: **2026-12-08** (BE `develop`, PR #7). Kiểu dữ liệu chi tiết nằm ở `src/api/types.ts`.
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

**401 từ tầng xác thực** (thiếu token, token sai, token hết hạn): body **rỗng**, chỉ có header
`WWW-Authenticate: Bearer error="invalid_token", ...`. FE nhận diện bằng status 401 (mã FE tự đặt: `HTTP_401`). Xem B6 trong ROADMAP.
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
Đổi role / khoá user → BE thu hồi refresh token của user đó → lần refresh sau 401.

### User – cần đăng nhập
| Method | Path | Quyền | Body | Trả về | Lỗi |
|---|---|---|---|---|---|
| GET | `/users/me` | đã đăng nhập | | `UserResponse` | 401 |
| PUT | `/admin/users/{id}/role` | ADMIN | `ChangeRoleRequest` | 200 `UserResponse` | 400 `ROLE_NOT_ASSIGNABLE`, 404 |

Chưa có API liệt kê user, nên muốn đổi role phải biết sẵn `id` của user (xem "Cần BE" trong `ROADMAP.md`).
FE (F5): người dùng xem và sao chép mã ở menu tài khoản, admin dán vào `/admin/users`. Hàm gọi: `adminApi.changeRole` (`src/api/admin.ts`).

### Danh mục (`event/CatalogController`)
| Method | Path | Quyền | Body | Trả về | Lỗi |
|---|---|---|---|---|---|
| GET | `/categories` | công khai | | `CategoryResponse[]` (5 thể loại có sẵn) | |
| GET | `/venues` | công khai | | `VenueResponse[]` | |
| POST | `/admin/venues` | ADMIN | `VenueRequest` | 201 `VenueResponse` | 400, 401, 403 |
| PUT | `/admin/venues/{id}` | ADMIN | `VenueRequest` | 200 `VenueResponse` | 400, 404 |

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
| `INTERNAL_ERROR` | 500 | Lỗi không lường trước |

Mã do FE tự sinh (không từ BE): `NETWORK_ERROR` (không tới được máy chủ), `HTTP_<status>` (lỗi không có body, vd proxy 502 khi BE tắt, 401 token hết hạn), `SESSION_EXPIRED` (refresh thất bại, phải đăng nhập lại), `UNKNOWN`.

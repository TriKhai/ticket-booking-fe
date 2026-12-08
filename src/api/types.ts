// Kiểu dữ liệu khớp 1-1 với DTO (record) của BE: ticket-booking/src/main/java/com/ticketbooking/**/dto.
// Sửa DTO bên BE thì phải sửa ở đây (và docs/API.md) trong cùng một thay đổi.
//
// Quy ước map kiểu Java → TypeScript:
//   UUID → string, Instant → string (ISO-8601, UTC, vd "2026-12-31T13:00:00Z"),
//   BigDecimal (tiền VND, không có phần lẻ) → number, enum → union string.

export type Uuid = string
export type IsoInstant = string

// ---------- Lỗi (ProblemDetail, RFC 9457) ----------
export type ProblemDetail = {
  type?: string
  title?: string
  status?: number
  detail?: string
  instance?: string
  /** Mã lỗi ổn định từ ErrorCode của BE, vd "CONCURRENT_MODIFICATION". FE rẽ nhánh theo field này, không theo câu chữ. */
  code?: string
  /** Chỉ có khi code = "VALIDATION_FAILED": tên field → thông báo lỗi. */
  errors?: Record<string, string>
}

// ---------- Phân trang ----------
export type PageResponse<T> = {
  content: T[]
  page: number // đếm từ 0
  size: number
  totalElements: number
  totalPages: number
}

// ---------- Auth & user ----------
/** Role.java. STAFF: nhân viên soát vé, được organizer phân công theo sự kiện (Task 2.5). */
export type Role = 'CUSTOMER' | 'ORGANIZER' | 'STAFF' | 'ADMIN'

export type RegisterRequest = { email: string; password: string; fullName: string }
/** BE: user/UpdateProfileRequest.java – fullName bắt buộc, ≤ 100. */
export type UpdateProfileRequest = { fullName: string }

/** BE: auth/dto/ChangePasswordRequest.java – newPassword 8–72 ký tự. */
export type ChangePasswordRequest = { currentPassword: string; newPassword: string }

/** BE: auth/dto/ForgotPasswordRequest.java */
export type ForgotPasswordRequest = { email: string }

/** BE: auth/dto/ResetPasswordRequest.java – token lấy từ link trong mail (≤ 100 ký tự). */
export type ResetPasswordRequest = { token: string; newPassword: string }

export type LoginRequest = { email: string; password: string }
export type RefreshRequest = { refreshToken: string }

export type TokenResponse = {
  accessToken: string
  refreshToken: string
  tokenType: 'Bearer'
  /** Số giây access token còn sống (BE đặt 15 phút = 900). */
  expiresIn: number
}

export type UserResponse = {
  id: Uuid
  email: string
  fullName: string
  role: Role
  /** BE đang đặt tên "createAt" (thiếu chữ d) trong UserResponse.java. Giữ đúng tên BE trả về. */
  createAt: IsoInstant
}

export type ChangeRoleRequest = { role: Role }

// ---------- Danh mục ----------
/** active=false: admin đã ẩn. API công khai chỉ trả thể loại đang dùng. */
export type CategoryResponse = { id: number; code: string; name: string; active: boolean }

export type VenueRequest = { name: string; address: string; city: string; capacity: number | null }
export type VenueResponse = {
  id: Uuid
  name: string
  address: string
  city: string
  capacity: number | null
  /** API công khai chỉ trả địa điểm đang dùng (luôn true); admin thấy cả địa điểm đã ẩn. */
  active: boolean
}

/** Tham số GET /venues (công khai) và /admin/venues. Kết quả là PageResponse (trước đây là mảng). */
export type VenueSearchParams = { q?: string; city?: string; active?: boolean; page?: number; size?: number; sort?: string }

// ---------- Sự kiện & hạng vé ----------
export type EventStatus = 'DRAFT' | 'PUBLISHED' | 'CANCELLED'

export type TicketTypeRequest = {
  name: string
  price: number
  totalQuantity: number
  maxPerOrder: number // 1..10
}

export type TicketTypeResponse = {
  id: Uuid
  name: string
  price: number
  totalQuantity: number
  availableQuantity: number
  maxPerOrder: number
}

/** Dùng cho cả tạo và sửa. Tạo: gửi ticketTypes. Sửa: BE bỏ qua ticketTypes, version là bắt buộc. */
export type EventRequest = {
  title: string
  description: string | null
  venueId: Uuid
  categoryIds: number[] // 1..3 phần tử
  startsAt: IsoInstant
  saleStartsAt: IsoInstant
  saleEndsAt: IsoInstant // phải có saleStartsAt < saleEndsAt <= startsAt
  ticketTypes?: TicketTypeRequest[]
  version?: number
}

export type EventResponse = {
  id: Uuid
  title: string
  description: string | null
  venue: VenueResponse
  categories: string[] // mã thể loại, vd ["CONCERT"]
  startsAt: IsoInstant
  saleStartsAt: IsoInstant
  saleEndsAt: IsoInstant
  status: EventStatus
  version: number
  ticketTypes: TicketTypeResponse[]
}

export type OrganizerEventSummary = {
  id: Uuid
  title: string
  venueName: string
  startsAt: IsoInstant
  status: EventStatus
}

/** delta > 0: thêm vé, delta < 0: bớt vé (không thấp hơn số đã bán), khác 0. */
export type QuantityChangeRequest = { delta: number }

/** GET /organizer/events: lọc theo trạng thái + tìm trong tên (đều tuỳ chọn). Mặc định sắp startsAt giảm dần, size 20. */
export type OrganizerEventSearchParams = { status?: EventStatus; q?: string; page?: number; size?: number }

/** event/dto/TicketTypeUpdateRequest.java – sửa hạng vé. Không có số lượng (đổi bằng PATCH .../quantity). */
export type TicketTypeUpdateRequest = { name: string; price: number; maxPerOrder: number }

/** event/dto/StaffCandidate.java – STAFF đang hoạt động, organizer chọn để phân công (GET /organizer/staff). */
export type StaffCandidate = { userId: Uuid; email: string; fullName: string }

/** event/dto/StaffResponse.java – nhân viên đã phân công cho một sự kiện. */
export type StaffResponse = StaffCandidate & { assignedAt: string }

// ---------- Sự kiện công khai (event/PublicEventController, F6) ----------
/** EventSummary.java: một dòng trong kết quả tìm kiếm. Chỉ event PUBLISHED. */
export type EventSummary = {
  id: Uuid
  title: string
  venueName: string
  city: string
  startsAt: IsoInstant
  /** Giá thấp nhất trong các hạng vé; null nếu chưa có hạng vé. */
  minPrice: number | null
  /** saleStartsAt <= bây giờ < saleEndsAt (BE tính lúc trả về). */
  onSale: boolean
}

/** PublicEventDetail.java: không có version, organizerId, status (công chúng không cần biết). */
export type PublicEventDetail = {
  id: Uuid
  title: string
  description: string | null
  venue: VenueResponse
  categories: string[] // mã thể loại
  startsAt: IsoInstant
  saleStartsAt: IsoInstant
  saleEndsAt: IsoInstant
  onSale: boolean
  ticketTypes: TicketTypeResponse[] // BE sắp theo giá tăng dần
}

/** Query của GET /events (EventSearchCriteriaConverter.java). Field bỏ trống = không lọc. */
export type EventSearchParams = {
  q?: string
  city?: string
  venueId?: Uuid
  categoryCodes?: string[]
  from?: IsoInstant
  to?: IsoInstant
  priceFrom?: number
  priceTo?: number
  onlyAvailable?: boolean
  page?: number
  size?: number // BE giới hạn tối đa 50
  /** Chỉ startsAt | createdAt | title (EventSorts.java), vd "startsAt,asc". */
  sort?: string
}

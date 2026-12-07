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
export type Role = 'CUSTOMER' | 'ORGANIZER' | 'ADMIN'

export type RegisterRequest = { email: string; password: string; fullName: string }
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
export type CategoryResponse = { id: number; code: string; name: string }

export type VenueRequest = { name: string; address: string; city: string; capacity: number | null }
export type VenueResponse = {
  id: Uuid
  name: string
  address: string
  city: string
  capacity: number | null
}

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

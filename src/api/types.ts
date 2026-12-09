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

// ---------- Quản trị (F13) ----------
/** user/AdminUserResponse.java – bản cho admin: thêm `enabled`. Ở đây BE đặt đúng tên `createdAt`. */
export type AdminUserResponse = {
  id: Uuid
  email: string
  fullName: string
  role: Role
  /** false = đã bị khoá: mọi phiên bị đá, không đăng nhập được. */
  enabled: boolean
  createdAt: IsoInstant
}

/** GET /admin/users: q tìm trong email và họ tên. Mặc định size 20, sắp createdAt giảm dần. */
export type AdminUserSearchParams = { q?: string; role?: Role; enabled?: boolean; page?: number; size?: number }

/** user/EnabledRequest.java – khoá (false) / mở khoá (true). */
export type EnabledRequest = { enabled: boolean }

/** event/dto/ActiveRequest.java – ẩn (false) / dùng lại (true) địa điểm, thể loại. */
export type ActiveRequest = { active: boolean }

/** admin/AdminStatsResponse.java. Map có đủ mọi role / trạng thái (chưa có thì = 0). */
export type AdminStatsResponse = {
  usersByRole: Record<Role, number>
  disabledUsers: number
  eventsByStatus: Record<EventStatus, number>
  /** Vé của các sự kiện đang PUBLISHED. taken = total - available = đang giữ chỗ + đã bán. */
  tickets: { total: number; available: number; taken: number }
}

/** event/dto/OrganizerInfo.java – ban tổ chức. BE ghi có thể null (về lý thuyết, khi user bị xoá). */
export type OrganizerInfo = { id: Uuid; email: string; fullName: string }

/** event/dto/AdminEventSummary.java – một dòng trong GET /admin/events (mọi trạng thái, mọi organizer). */
export type AdminEventSummary = {
  id: Uuid
  title: string
  venueName: string
  city: string
  startsAt: IsoInstant
  status: EventStatus
  organizer: OrganizerInfo | null
}

/** event/dto/AdminEventDetail.java – đúng chi tiết organizer thấy + ai là ban tổ chức. */
export type AdminEventDetail = { event: EventResponse; organizer: OrganizerInfo | null }

/** GET /admin/events. Khoảng [from, to) áp vào startsAt. Mặc định size 20, sắp startsAt giảm dần. */
export type AdminEventSearchParams = {
  q?: string
  status?: EventStatus
  organizerId?: Uuid
  from?: IsoInstant
  to?: IsoInstant
  page?: number
  size?: number
}

/** event/dto/CategoryCreateRequest.java – code: A-Z, 0-9, _ (bắt đầu bằng chữ), ≤ 30; name ≤ 100. */
export type CategoryCreateRequest = { code: string; name: string }

/** event/dto/CategoryUpdateRequest.java – chỉ đổi tên, code cố định. */
export type CategoryUpdateRequest = { name: string }

// ---------- Đặt vé (booking/, Mốc 3 – F7a) ----------
/**
 * BookingStatus.java. Mốc 3 làm HELD / EXPIRED / CANCELLED; PAID, REFUNDED có từ Mốc 4.
 * HELD mà holdExpiresAt đã qua: job của BE (quét 15 giây/lần) chưa kịp đổi → FE coi là hết hạn (D20).
 */
export type BookingStatus = 'HELD' | 'PAID' | 'EXPIRED' | 'CANCELLED' | 'REFUNDED'

/** booking/HoldRequest.java – 1..10 dòng, không trùng hạng vé; mỗi dòng 1..10 vé và ≤ maxPerOrder của hạng. */
export type HoldRequest = {
  eventId: Uuid
  items: { ticketTypeId: Uuid; quantity: number }[]
}

/** booking/dto/BookingResponse.java. Chưa có tên sự kiện / tên hạng vé (Cần BE B10). */
export type BookingResponse = {
  id: Uuid
  eventId: Uuid
  status: BookingStatus
  totalAmount: number
  holdExpiresAt: IsoInstant
  createdAt: IsoInstant
  /** unitPrice: giá chốt lúc giữ chỗ (organizer đổi giá sau đó không ảnh hưởng). */
  items: { ticketTypeId: Uuid; quantity: number; unitPrice: number }[]
}

/** booking/dto/BookingSummary.java – một dòng của GET /bookings/me. */
export type BookingSummary = Omit<BookingResponse, 'items'>

// ---------- Thanh toán (payment/PaymentController, Mốc 4 – F7b) ----------
/** PaymentController.PaymentUrlResponse – link trang VNPay, hết hạn cùng lúc với giữ chỗ (vnp_ExpireDate). */
export type PaymentUrlResponse = { paymentUrl: string }

/**
 * PaymentController.ReturnResponse – BE kiểm chữ ký các tham số vnp_* VNPay gắn vào URL khi đưa khách về.
 * CHỈ để hiển thị: đơn chỉ thành PAID khi IPN (VNPay gọi thẳng BE) tới.
 * bookingRef = vnp_TxnRef = id đơn bỏ dấu "-" (32 ký tự hex). responseCode = vnp_ResponseCode ("00" = thành công).
 */
export type VnpayReturnResponse = {
  signatureValid: boolean
  success: boolean
  bookingRef: string | null
  responseCode: string | null
}

// ---------- Vé & soát vé (ticket/, Mốc 5 – F8) ----------
/** TicketStatus.java. VOIDED: đơn bị hoàn tiền (vd sự kiện huỷ) → vé chưa dùng bị huỷ, quét sẽ bị từ chối. */
export type TicketStatus = 'ISSUED' | 'CHECKED_IN' | 'VOIDED'

/** ticket/dto/TicketResponse.java. 1 vé = 1 người vào cổng (đơn 3 vé → 3 dòng). Phát hành ngay khi đơn PAID. */
export type TicketResponse = {
  id: Uuid
  bookingId: Uuid
  eventId: Uuid
  eventTitle: string
  startsAt: IsoInstant
  ticketTypeName: string
  /** Chuỗi in trong QR (~45 ký tự, có chữ ký HMAC). Nhập tay được ở cổng khi máy không quét được. */
  code: string
  status: TicketStatus
  checkedInAt: IsoInstant | null
}

/** ticket/dto/CheckinRequest.java – eventId: cổng đang soát cho sự kiện nào; code ≤ 64 ký tự. */
export type CheckinRequest = { eventId: Uuid; code: string }

/** ticket/dto/CheckinResponse.java – chỉ trả khi soát THÀNH CÔNG. */
export type CheckinResponse = { ticketId: Uuid; ticketTypeName: string; checkedInAt: IsoInstant }

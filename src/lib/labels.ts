import type { BookingStatus, EventStatus, Role, TicketStatus } from '../api/types'

/** Tên hiển thị của role. Dùng chung cho menu tài khoản, trang quản trị (F5)... */
export const ROLE_LABEL: Record<Role, string> = {
  CUSTOMER: 'Khách hàng',
  ORGANIZER: 'Nhà tổ chức',
  STAFF: 'Nhân viên',
  ADMIN: 'Quản trị viên',
}

/** Tên hiển thị trạng thái sự kiện (EventStatus.java). */
export const EVENT_STATUS_LABEL: Record<EventStatus, string> = {
  DRAFT: 'Nháp',
  PUBLISHED: 'Đã công bố',
  CANCELLED: 'Đã huỷ',
}

/** Tên hiển thị trạng thái đơn đặt vé (BookingStatus.java). */
export const BOOKING_STATUS_LABEL: Record<BookingStatus, string> = {
  HELD: 'Đang giữ chỗ',
  PAID: 'Đã thanh toán',
  EXPIRED: 'Hết hạn',
  CANCELLED: 'Đã huỷ',
  REFUNDED: 'Đã hoàn tiền',
}

/** Tên hiển thị trạng thái vé (TicketStatus.java). */
export const TICKET_STATUS_LABEL: Record<TicketStatus, string> = {
  ISSUED: 'Chưa sử dụng',
  CHECKED_IN: 'Đã vào cổng',
  VOIDED: 'Đã huỷ',
}

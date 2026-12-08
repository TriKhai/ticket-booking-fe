import type { EventStatus, Role } from '../api/types'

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

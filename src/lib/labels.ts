import type { Role } from '../api/types'

/** Tên hiển thị của role. Dùng chung cho menu tài khoản, trang quản trị (F5)... */
export const ROLE_LABEL: Record<Role, string> = {
  CUSTOMER: 'Khách hàng',
  ORGANIZER: 'Nhà tổ chức',
  ADMIN: 'Quản trị viên',
}

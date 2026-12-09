import type { Role } from '../api/types'

/**
 * Ai thấy menu nào, ai vào được trang nào (F2).
 * Nhắc lại: đây chỉ là cho dễ dùng. BE mới là nơi chặn thật (403/404), FE ẩn menu không phải là bảo mật.
 *
 * BE KHÔNG có phân cấp role (SecurityConfig không khai báo RoleHierarchy):
 * - /api/v1/organizer/** chỉ ORGANIZER (ADMIN gọi vào cũng 403)
 * - /api/v1/admin/**     chỉ ADMIN
 * nên FE cũng không cho ADMIN vào trang của ORGANIZER.
 */
export type NavItem = {
  to: string
  label: string
  /** undefined = ai cũng thấy, kể cả chưa đăng nhập. */
  roles?: Role[]
  /** NavLink `end`: chỉ sáng khi khớp đúng URL (dùng cho "/"). */
  end?: boolean
}

export const NAV_ITEMS: NavItem[] = [
  { to: '/', label: 'Trang chủ', end: true },
  { to: '/events', label: 'Sự kiện' },
  // Role khác cũng đặt được vé (BE cho phép); họ vào "Đơn của tôi" qua menu tài khoản để thanh menu đỡ chật.
  { to: '/bookings', label: 'Đơn của tôi', roles: ['CUSTOMER'] },
  { to: '/tickets', label: 'Vé của tôi', roles: ['CUSTOMER'] },
  { to: '/organizer/events', label: 'Sự kiện của tôi', roles: ['ORGANIZER'] },
  { to: '/staff/events', label: 'Sự kiện được giao', roles: ['STAFF'] },
  // Các trang quản trị gom dưới một mục; thanh tab con nằm trong AdminLayout (D18).
  { to: '/admin', label: 'Quản trị', roles: ['ADMIN'] },
]

export function canSee(item: NavItem, role: Role | undefined) {
  return !item.roles || (role !== undefined && item.roles.includes(role))
}

/**
 * Tham số `?next=` sau khi đăng nhập. Chỉ nhận đường dẫn nội bộ ("/organizer/events?page=2").
 * Chặn "//evil.com" hay "https://evil.com": nếu không, kẻ xấu gửi link /login?next=https://evil.com
 * và người dùng đăng nhập xong bị đưa sang trang giả (lỗi "open redirect").
 */
export function safeNext(next: string | null): string | null {
  if (!next || !next.startsWith('/') || next.startsWith('//') || next.startsWith('/\\')) return null
  return next
}

/** Đường dẫn trang login kèm chỗ cần quay lại. */
export function loginPath(next: string) {
  return `/login?next=${encodeURIComponent(next)}`
}

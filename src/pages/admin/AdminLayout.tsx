import { NavLink, Outlet } from 'react-router'

/** Các trang quản trị. `end`: "Tổng quan" (/admin) chỉ sáng khi đúng /admin, không sáng ở /admin/users. */
const TABS = [
  { to: '/admin', label: 'Tổng quan', end: true },
  { to: '/admin/users', label: 'Người dùng' },
  { to: '/admin/events', label: 'Sự kiện' },
  { to: '/admin/venues', label: 'Địa điểm' },
  { to: '/admin/categories', label: 'Thể loại' },
]

/**
 * Khung chung của /admin/** (F13): một mục "Quản trị" trên menu chính + thanh tab con ở đây,
 * thay vì 5 mục ADMIN chen lên menu chính (D18). Màn hẹp: thanh tab cuộn ngang.
 */
export function AdminLayout() {
  return (
    <div>
      <nav aria-label="Quản trị" className="-mx-4 mb-8 overflow-x-auto border-b border-line px-4 sm:mx-0 sm:px-0">
        <ul className="flex gap-1">
          {TABS.map((tab) => (
            <li key={tab.to}>
              <NavLink
                to={tab.to}
                end={tab.end}
                className={({ isActive }) =>
                  `-mb-px block border-b-2 px-3 py-2.5 text-sm font-semibold whitespace-nowrap transition-colors ${
                    isActive ? 'border-accent text-ink' : 'border-transparent text-muted hover:text-ink'
                  }`
                }
              >
                {tab.label}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
      <Outlet />
    </div>
  )
}

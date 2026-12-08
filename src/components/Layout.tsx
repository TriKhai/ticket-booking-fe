import { NavLink, Outlet } from 'react-router'
import type { Role } from '../api/types'
import { useAuth } from '../auth/authContext'

const navClass = ({ isActive }: { isActive: boolean }) =>
  isActive ? 'font-semibold text-indigo-700' : 'text-slate-600 hover:text-slate-900'

const ROLE_LABEL: Record<Role, string> = {
  CUSTOMER: 'Khách hàng',
  ORGANIZER: 'Nhà tổ chức',
  ADMIN: 'Quản trị',
}

/** Khung chung của mọi trang: thanh trên cùng + vùng nội dung (<Outlet /> là trang con theo URL). */
export function Layout() {
  const { status, user, logout } = useAuth()

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <nav className="mx-auto flex max-w-5xl items-center gap-6 px-4 py-3">
          <NavLink to="/" className="text-lg font-bold text-indigo-700">
            Ticket Booking
          </NavLink>
          <NavLink to="/" end className={navClass}>
            Trang chủ
          </NavLink>
          {/* F2: menu theo role (Sự kiện của tôi, Quản trị). */}

          <div className="ml-auto flex items-center gap-4 text-sm">
            {status === 'authenticated' && user && (
              <>
                <span className="text-slate-700">
                  {user.fullName}
                  <span className="ml-2 rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-600">
                    {ROLE_LABEL[user.role]}
                  </span>
                </span>
                <button type="button" onClick={() => void logout()} className="text-slate-600 hover:text-slate-900">
                  Đăng xuất
                </button>
              </>
            )}
            {status === 'anonymous' && (
              <>
                <NavLink to="/login" className={navClass}>
                  Đăng nhập
                </NavLink>
                <NavLink
                  to="/register"
                  className="rounded-md bg-indigo-600 px-3 py-1.5 font-medium text-white hover:bg-indigo-700"
                >
                  Đăng ký
                </NavLink>
              </>
            )}
            {/* status 'loading': đang khôi phục phiên, không hiện gì để tránh nháy "Đăng nhập" rồi đổi thành tên user. */}
          </div>
        </nav>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-8">
        <Outlet />
      </main>
    </div>
  )
}

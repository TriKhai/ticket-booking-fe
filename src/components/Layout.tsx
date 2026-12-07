import { NavLink, Outlet } from 'react-router'

const navClass = ({ isActive }: { isActive: boolean }) =>
  isActive ? 'font-semibold text-indigo-700' : 'text-slate-600 hover:text-slate-900'

/** Khung chung của mọi trang: thanh trên cùng + vùng nội dung (<Outlet /> là trang con theo URL). */
export function Layout() {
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
          {/* F1: thêm Đăng nhập / Đăng ký, hoặc tên user + Đăng xuất. F2: menu theo role. */}
        </nav>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-8">
        <Outlet />
      </main>
    </div>
  )
}

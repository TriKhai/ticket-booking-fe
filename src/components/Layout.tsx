import { NavLink, Outlet } from 'react-router'
import { useAuth } from '../auth/authContext'
import { Logo } from './Logo'
import { ThemeToggle } from './ThemeToggle'
import { buttonClass } from './ui/buttonClass'
import { Skeleton } from './ui/Skeleton'
import { UserMenu } from './UserMenu'

const navClass = ({ isActive }: { isActive: boolean }) =>
  `rounded-md px-3 py-2 text-sm font-medium transition-colors ${
    isActive ? 'text-ink' : 'text-muted hover:text-ink'
  }`

/** Khung chung của mọi trang: thanh trên cùng (dính khi cuộn) + nội dung theo URL (<Outlet />) + chân trang. */
export function Layout() {
  const { status, user, logout } = useAuth()

  return (
    <div className="flex min-h-screen flex-col">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-surface focus:px-4 focus:py-2 focus:shadow-card"
      >
        Bỏ qua menu
      </a>

      <header className="sticky top-0 z-30 border-b border-line bg-paper/85 backdrop-blur-md">
        <nav className="mx-auto flex h-16 max-w-6xl items-center gap-2 px-4 sm:gap-6 sm:px-6">
          <Logo />
          <div className="hidden items-center sm:flex">
            <NavLink to="/" end className={navClass}>
              Trang chủ
            </NavLink>
            {/* F2: menu theo role (Sự kiện của tôi, Quản trị). */}
          </div>

          <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
            <ThemeToggle />
            {status === 'authenticated' && user && <UserMenu user={user} onLogout={() => void logout()} />}
            {status === 'anonymous' && (
              <>
                <NavLink to="/login" className={buttonClass({ variant: 'ghost', size: 'sm' })}>
                  Đăng nhập
                </NavLink>
                <NavLink to="/register" className={buttonClass({ size: 'sm' })}>
                  Đăng ký
                </NavLink>
              </>
            )}
            {/* Đang khôi phục phiên: giữ chỗ bằng skeleton, tránh nháy "Đăng nhập" rồi đổi thành tên user. */}
            {status === 'loading' && <Skeleton className="h-9 w-32 rounded-full" />}
          </div>
        </nav>
      </header>

      <main id="main" className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6 sm:py-14">
        <Outlet />
      </main>

      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-6xl flex-col gap-1 px-4 py-6 text-sm text-muted sm:flex-row sm:justify-between sm:px-6">
          <p>© 2026 Ticket Booking</p>
          <p>Dự án học tập: Spring Boot và React</p>
        </div>
      </footer>
    </div>
  )
}

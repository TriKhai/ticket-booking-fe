import { NavLink, Outlet, useNavigation } from 'react-router'
import { canSee, NAV_ITEMS } from '../auth/access'
import { useAuth } from '../auth/authContext'
import { Logo } from './Logo'
import { ThemeToggle } from './ThemeToggle'
import { buttonClass } from './ui/buttonClass'
import { Skeleton } from './ui/Skeleton'
import { UserMenu } from './UserMenu'

const navClass = ({ isActive }: { isActive: boolean }) =>
  `shrink-0 rounded-md px-3 py-2 text-sm font-medium whitespace-nowrap transition-colors ${
    isActive ? 'bg-sunken text-ink' : 'text-muted hover:text-ink'
  }`

/** Khung chung của mọi trang: thanh trên cùng (dính khi cuộn) + nội dung theo URL (<Outlet />) + chân trang. */
export function Layout() {
  const { status, user, logout } = useAuth()
  // Đang chuyển sang trang lazy chưa tải (P1): router giữ trang cũ tới khi file JS về → báo bằng thanh mảnh trên cùng.
  const navigating = useNavigation().state !== 'idle'
  const navItems = NAV_ITEMS.filter((item) => canSee(item, user?.role))
  const navLinks = navItems.map((item) => (
    <NavLink key={item.to} to={item.to} end={item.end} className={navClass}>
      {item.label}
    </NavLink>
  ))

  return (
    <div className="flex min-h-screen flex-col">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-surface focus:px-4 focus:py-2 focus:shadow-card"
      >
        Bỏ qua menu
      </a>

      <header className="sticky top-0 z-30 border-b border-line bg-paper/85 backdrop-blur-md">
        {navigating && (
          <div role="progressbar" aria-label="Đang mở trang" className="absolute inset-x-0 top-0 h-0.5 overflow-hidden">
            <div className="h-full w-1/3 animate-pulse bg-accent motion-reduce:animate-none" />
          </div>
        )}
        <nav aria-label="Thanh trên cùng" className="mx-auto flex h-16 max-w-6xl items-center gap-2 px-4 sm:gap-6 sm:px-6">
          <Logo />
          <div className="hidden items-center md:flex">{navLinks}</div>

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
        {/* Màn hẹp: menu thành một hàng riêng dưới header, kéo ngang được nếu nhiều mục. */}
        {navItems.length > 1 && (
          <nav aria-label="Menu chính" className="border-t border-line md:hidden">
            <div className="mx-auto flex max-w-6xl gap-1 overflow-x-auto px-2 py-1 sm:px-4">{navLinks}</div>
          </nav>
        )}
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

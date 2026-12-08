import { Navigate, Outlet, useLocation } from 'react-router'
import type { Role } from '../api/types'
import { Spinner } from '../components/ui/Spinner'
import { ForbiddenPage } from '../pages/ForbiddenPage'
import { loginPath } from './access'
import { useAuth } from './authContext'

/**
 * Route "bảo vệ": đặt làm element của một route cha, các trang con nằm trong <Outlet />.
 *   { element: <RequireRole roles={['ORGANIZER']} />, children: [...] }
 *
 * - Đang khôi phục phiên (F5 trang): chờ, KHÔNG đá về /login. Nếu không, người đã đăng nhập bấm F5
 *   ở /organizer/events sẽ bị đưa sang /login trong tích tắc rồi mới quay lại.
 * - Chưa đăng nhập: sang /login?next=<trang hiện tại>, đăng nhập xong quay lại đúng trang.
 * - Đăng nhập nhưng sai role: trang "Không có quyền" ngay tại URL đó (không đổi URL, F5 vẫn thấy lý do).
 * - `roles` không truyền: chỉ cần đăng nhập.
 */
export function RequireRole({ roles }: { roles?: Role[] }) {
  const { status, user } = useAuth()
  const location = useLocation()

  if (status === 'loading') {
    return (
      <div className="grid place-items-center py-24 text-muted" role="status">
        <Spinner className="size-6" />
        <span className="sr-only">Đang kiểm tra đăng nhập</span>
      </div>
    )
  }
  if (status === 'anonymous' || !user) {
    return <Navigate to={loginPath(location.pathname + location.search)} replace />
  }
  if (roles && !roles.includes(user.role)) {
    return <ForbiddenPage role={user.role} />
  }
  return <Outlet />
}

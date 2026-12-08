import { createBrowserRouter } from 'react-router'
import { AuthProvider } from './auth/AuthProvider'
import { RequireRole } from './auth/RequireRole'
import { ComingSoon } from './components/ComingSoon'
import { Layout } from './components/Layout'
import { EventDetailPage } from './pages/EventDetailPage'
import { EventsPage } from './pages/EventsPage'
import { HomePage } from './pages/HomePage'
import { LoginPage } from './pages/LoginPage'
import { NotFoundPage } from './pages/NotFoundPage'
import { MyEventsPage } from './pages/organizer/MyEventsPage'
import { RegisterPage } from './pages/RegisterPage'

/**
 * Bảng định tuyến: URL nào → trang nào. Mọi trang nằm trong Layout (thanh menu chung).
 * AuthProvider bọc ở route gốc (bên trong router) để nó dùng được useNavigate khi phiên hết hạn.
 * Nhóm route có RequireRole: chỉ role đó vào được (F2). Route cha không có `path` = chỉ để bọc.
 */
export const router = createBrowserRouter([
  {
    path: '/',
    element: (
      <AuthProvider>
        <Layout />
      </AuthProvider>
    ),
    children: [
      { index: true, element: <HomePage /> },
      { path: 'events', element: <EventsPage /> },
      { path: 'events/:id', element: <EventDetailPage /> },
      { path: 'login', element: <LoginPage /> },
      { path: 'register', element: <RegisterPage /> },
      {
        element: <RequireRole roles={['ORGANIZER']} />,
        children: [
          { path: 'organizer/events', element: <MyEventsPage /> },
          // F4 thay 2 trang dưới bằng form tạo/sửa và trang chi tiết.
          { path: 'organizer/events/new', element: <ComingSoon title="Tạo sự kiện" /> },
          { path: 'organizer/events/:id', element: <ComingSoon title="Chi tiết sự kiện" /> },
        ],
      },
      {
        element: <RequireRole roles={['ADMIN']} />,
        children: [
          { path: 'admin/venues', element: <ComingSoon title="Địa điểm" /> },
          { path: 'admin/users', element: <ComingSoon title="Người dùng" /> },
        ],
      },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
])

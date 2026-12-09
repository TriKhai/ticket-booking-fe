import type { ComponentType } from 'react'
import { createBrowserRouter } from 'react-router'
import { AuthProvider } from './auth/AuthProvider'
import { RequireRole } from './auth/RequireRole'
import { Layout } from './components/Layout'
import { PageSkeleton } from './components/ui/Skeleton'
import { EventDetailPage } from './pages/EventDetailPage'
import { EventsPage } from './pages/EventsPage'
import { HomePage } from './pages/HomePage'
import { LoginPage } from './pages/LoginPage'
import { NotFoundPage } from './pages/NotFoundPage'
import { RegisterPage } from './pages/RegisterPage'
import { RouteErrorPage } from './pages/RouteErrorPage'

/**
 * Route tải trang khi cần: `lazy: page(() => import('./pages/AccountPage'), 'AccountPage')`.
 * Vite thấy `import('...')` viết sẵn nên tách file đó thành một file JS riêng.
 * Kiểu bắt buộc `name` là một export có thật của file và là component, gõ sai tên → lỗi lúc tsc.
 */
function page<M extends Record<K, ComponentType>, K extends keyof M>(load: () => Promise<M>, name: K) {
  return { Component: async () => (await load())[name] }
}

/**
 * Bảng định tuyến: URL nào → trang nào. Mọi trang nằm trong Layout (thanh menu chung).
 * AuthProvider bọc ở route gốc (bên trong router) để nó dùng được useNavigate khi phiên hết hạn.
 * Nhóm route có RequireRole: chỉ role đó vào được (F2). Route cha không có `path` = chỉ để bọc.
 *
 * Tách code theo trang (P1, D23): trang công khai (import ở trên) nằm trong gói chính để mở nhanh;
 * trang cần đăng nhập / theo role dùng `lazy` → mỗi file trang thành một file JS riêng, chỉ tải khi vào lần đầu.
 * Lúc đang tải, router giữ trang cũ và Layout hiện thanh chạy trên cùng (useNavigation).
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
      {
        // Route bọc không có path: lỗi khi tải / vẽ trang con hiện trong Layout (vẫn còn menu),
        // và mở thẳng một trang lazy (gõ URL, F5) thì hiện khung xám trong lúc tải file JS của trang.
        errorElement: <RouteErrorPage />,
        hydrateFallbackElement: <PageSkeleton />,
        children: [
          { index: true, element: <HomePage /> },
          { path: 'events', element: <EventsPage /> },
          { path: 'events/:id', element: <EventDetailPage /> },
          { path: 'login', element: <LoginPage /> },
          { path: 'register', element: <RegisterPage /> },
          { path: 'forgot-password', lazy: page(() => import('./pages/ForgotPasswordPage'), 'ForgotPasswordPage') },
          { path: 'reset-password', lazy: page(() => import('./pages/ResetPasswordPage'), 'ResetPasswordPage') },
          {
            element: <RequireRole />, // chỉ cần đăng nhập, role nào cũng được
            children: [
              { path: 'account', lazy: page(() => import('./pages/AccountPage'), 'AccountPage') },
              // Đặt vé: BE cho mọi role đã đăng nhập (F7a)
              { path: 'bookings', lazy: page(() => import('./pages/bookings/MyBookingsPage'), 'MyBookingsPage') },
              { path: 'bookings/:id', lazy: page(() => import('./pages/bookings/BookingPage'), 'BookingPage') },
              { path: 'tickets', lazy: page(() => import('./pages/tickets/MyTicketsPage'), 'MyTicketsPage') },
              // VNPay đưa trình duyệt về đây (BE: app.payment.vnpay.return-url). Cần đăng nhập để xem đơn (F7b)
              { path: 'payment/return', lazy: page(() => import('./pages/bookings/PaymentReturnPage'), 'PaymentReturnPage') },
            ],
          },
          {
            element: <RequireRole roles={['ORGANIZER']} />,
            children: [
              { path: 'organizer/events', lazy: page(() => import('./pages/organizer/MyEventsPage'), 'MyEventsPage') },
              { path: 'organizer/events/new', lazy: page(() => import('./pages/organizer/EventFormPage'), 'CreateEventPage') },
              { path: 'organizer/events/:id', lazy: page(() => import('./pages/organizer/OrganizerEventPage'), 'OrganizerEventPage') },
              { path: 'organizer/events/:id/edit', lazy: page(() => import('./pages/organizer/EventFormPage'), 'EditEventPage') },
            ],
          },
          {
            element: <RequireRole roles={['STAFF']} />,
            children: [
              { path: 'staff/events', lazy: page(() => import('./pages/staff/StaffEventsPage'), 'StaffEventsPage') },
              { path: 'staff/events/:id', lazy: page(() => import('./pages/staff/StaffEventsPage'), 'StaffEventPage') },
            ],
          },
          {
            // Soát vé: chủ sự kiện hoặc nhân viên được phân công (BE kiểm từng sự kiện).
            element: <RequireRole roles={['ORGANIZER', 'STAFF']} />,
            children: [{ path: 'checkin/:eventId', lazy: page(() => import('./pages/checkin/CheckinPage'), 'CheckinPage') }],
          },
          {
            element: <RequireRole roles={['ADMIN']} />,
            children: [
              {
                path: 'admin',
                lazy: page(() => import('./pages/admin/AdminLayout'), 'AdminLayout'),
                children: [
                  { index: true, lazy: page(() => import('./pages/admin/AdminOverviewPage'), 'AdminOverviewPage') },
                  { path: 'users', lazy: page(() => import('./pages/admin/UsersPage'), 'UsersPage') },
                  { path: 'events', lazy: page(() => import('./pages/admin/AdminEventsPage'), 'AdminEventsPage') },
                  { path: 'events/:id', lazy: page(() => import('./pages/admin/AdminEventsPage'), 'AdminEventPage') },
                  { path: 'venues', lazy: page(() => import('./pages/admin/VenuesPage'), 'VenuesPage') },
                  { path: 'categories', lazy: page(() => import('./pages/admin/CategoriesPage'), 'CategoriesPage') },
                ],
              },
            ],
          },
          { path: '*', element: <NotFoundPage /> },
        ],
      },
    ],
  },
])


import { createBrowserRouter } from 'react-router'
import { AuthProvider } from './auth/AuthProvider'
import { RequireRole } from './auth/RequireRole'
import { Layout } from './components/Layout'
import { AccountPage } from './pages/AccountPage'
import { EventDetailPage } from './pages/EventDetailPage'
import { EventsPage } from './pages/EventsPage'
import { ForgotPasswordPage } from './pages/ForgotPasswordPage'
import { HomePage } from './pages/HomePage'
import { LoginPage } from './pages/LoginPage'
import { NotFoundPage } from './pages/NotFoundPage'
import { BookingPage } from './pages/bookings/BookingPage'
import { MyBookingsPage } from './pages/bookings/MyBookingsPage'
import { CheckinPage } from './pages/checkin/CheckinPage'
import { MyTicketsPage } from './pages/tickets/MyTicketsPage'
import { PaymentReturnPage } from './pages/bookings/PaymentReturnPage'
import { AdminEventPage, AdminEventsPage } from './pages/admin/AdminEventsPage'
import { AdminLayout } from './pages/admin/AdminLayout'
import { AdminOverviewPage } from './pages/admin/AdminOverviewPage'
import { CategoriesPage } from './pages/admin/CategoriesPage'
import { UsersPage } from './pages/admin/UsersPage'
import { VenuesPage } from './pages/admin/VenuesPage'
import { CreateEventPage, EditEventPage } from './pages/organizer/EventFormPage'
import { MyEventsPage } from './pages/organizer/MyEventsPage'
import { OrganizerEventPage } from './pages/organizer/OrganizerEventPage'
import { RegisterPage } from './pages/RegisterPage'
import { StaffEventPage, StaffEventsPage } from './pages/staff/StaffEventsPage'
import { ResetPasswordPage } from './pages/ResetPasswordPage'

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
      { path: 'forgot-password', element: <ForgotPasswordPage /> },
      { path: 'reset-password', element: <ResetPasswordPage /> },
      {
        element: <RequireRole />, // chỉ cần đăng nhập, role nào cũng được
        children: [
          { path: 'account', element: <AccountPage /> },
          // Đặt vé: BE cho mọi role đã đăng nhập (F7a)
          { path: 'bookings', element: <MyBookingsPage /> },
          { path: 'bookings/:id', element: <BookingPage /> },
          { path: 'tickets', element: <MyTicketsPage /> },
          // VNPay đưa trình duyệt về đây (BE: app.payment.vnpay.return-url). Cần đăng nhập để xem đơn (F7b)
          { path: 'payment/return', element: <PaymentReturnPage /> },
        ],
      },
      {
        element: <RequireRole roles={['ORGANIZER']} />,
        children: [
          { path: 'organizer/events', element: <MyEventsPage /> },
          { path: 'organizer/events/new', element: <CreateEventPage /> },
          { path: 'organizer/events/:id', element: <OrganizerEventPage /> },
          { path: 'organizer/events/:id/edit', element: <EditEventPage /> },
        ],
      },
      {
        element: <RequireRole roles={['STAFF']} />,
        children: [
          { path: 'staff/events', element: <StaffEventsPage /> },
          { path: 'staff/events/:id', element: <StaffEventPage /> },
        ],
      },
      {
        // Soát vé: chủ sự kiện hoặc nhân viên được phân công (BE kiểm từng sự kiện).
        element: <RequireRole roles={['ORGANIZER', 'STAFF']} />,
        children: [{ path: 'checkin/:eventId', element: <CheckinPage /> }],
      },
      {
        element: <RequireRole roles={['ADMIN']} />,
        children: [
          {
            path: 'admin',
            element: <AdminLayout />,
            children: [
              { index: true, element: <AdminOverviewPage /> },
              { path: 'users', element: <UsersPage /> },
              { path: 'events', element: <AdminEventsPage /> },
              { path: 'events/:id', element: <AdminEventPage /> },
              { path: 'venues', element: <VenuesPage /> },
              { path: 'categories', element: <CategoriesPage /> },
            ],
          },
        ],
      },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
])

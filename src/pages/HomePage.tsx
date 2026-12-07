import { catalogApi } from '../api/catalog'
import { ErrorBox } from '../components/ErrorBox'
import { useApi } from '../lib/useApi'

/**
 * F0: trang kiểm tra đường ống FE → Vite proxy → BE → Postgres.
 * Gọi 2 API công khai (không cần đăng nhập). Thấy dữ liệu là cả chuỗi đã thông.
 * F6 sẽ thay trang này bằng danh sách sự kiện công khai (chờ BE Task 2.3).
 */
export function HomePage() {
  const categories = useApi('categories', (signal) => catalogApi.listCategories(signal))
  const venues = useApi('venues', (signal) => catalogApi.listVenues(signal))

  return (
    <div className="space-y-8">
      <section>
        <h1 className="text-2xl font-bold">Ticket Booking</h1>
        <p className="mt-1 text-slate-600">Đặt vé sự kiện. Trang này đang kiểm tra kết nối tới BE.</p>
      </section>

      <section>
        <h2 className="mb-3 text-lg font-semibold">Thể loại</h2>
        {categories.status === 'loading' && <p className="text-slate-500">Đang tải...</p>}
        {categories.status === 'error' && <ErrorBox error={categories.error} onRetry={categories.reload} />}
        {categories.status === 'success' && (
          <ul className="flex flex-wrap gap-2">
            {categories.data.map((c) => (
              <li key={c.id} className="rounded-full bg-indigo-100 px-3 py-1 text-sm text-indigo-800">
                {c.name}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <h2 className="mb-3 text-lg font-semibold">Địa điểm</h2>
        {venues.status === 'loading' && <p className="text-slate-500">Đang tải...</p>}
        {venues.status === 'error' && <ErrorBox error={venues.error} onRetry={venues.reload} />}
        {venues.status === 'success' &&
          (venues.data.length === 0 ? (
            <p className="text-slate-500">Chưa có địa điểm nào. ADMIN tạo bằng POST /api/v1/admin/venues.</p>
          ) : (
            <ul className="divide-y divide-slate-200 rounded-md border border-slate-200 bg-white">
              {venues.data.map((v) => (
                <li key={v.id} className="px-4 py-3">
                  <p className="font-medium">{v.name}</p>
                  <p className="text-sm text-slate-600">
                    {v.address}, {v.city}
                    {v.capacity != null && ` · ${v.capacity} chỗ`}
                  </p>
                </li>
              ))}
            </ul>
          ))}
      </section>
    </div>
  )
}

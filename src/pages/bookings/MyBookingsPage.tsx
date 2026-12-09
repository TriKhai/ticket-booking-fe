import { Link } from 'react-router'
import { bookingsApi } from '../../api/bookings'
import type { BookingSummary } from '../../api/types'
import { BookingStatusBadge } from '../../components/BookingStatusBadge'
import { ErrorBox } from '../../components/ErrorBox'
import { Pagination } from '../../components/Pagination'
import { buttonClass } from '../../components/ui/buttonClass'
import { Skeleton } from '../../components/ui/Skeleton'
import { formatDateTime, formatMoney } from '../../lib/format'
import { useApi } from '../../lib/useApi'
import { useNow } from '../../lib/useNow'
import { useUrlFilters } from '../../lib/useUrlFilters'
import { displayStatus, formatCountdown, remainingMs, shortId } from './bookingRules'
import { fetchEventInfos, UNKNOWN_EVENT } from './eventInfo'

/** /bookings – đơn của tôi, mới nhất trước, phân trang trên URL (F7a). */
export function MyBookingsPage() {
  const { page, hrefFor } = useUrlFilters('/bookings')
  const bookings = useApi(`my-bookings?page=${page}`, (signal) => bookingsApi.mine(page, signal))

  return (
    <div className="max-w-3xl">
      <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Đơn của tôi</h1>
      <p className="mt-2 text-muted">Vé bạn đang giữ chỗ và đã mua, mới nhất ở trên.</p>
      <div className="mt-8">
        {bookings.status === 'loading' && <ListSkeleton />}
        {bookings.status === 'error' && <ErrorBox error={bookings.error} onRetry={bookings.reload} />}
        {bookings.status === 'success' &&
          (bookings.data.content.length === 0 ? (
            <div className="rounded-2xl border-2 border-dashed border-line px-6 py-14 text-center">
              <p className="font-semibold">{page === 0 ? 'Bạn chưa có đơn nào.' : 'Trang này không có đơn nào.'}</p>
              <p className="mt-1 text-sm text-muted">Chọn một sự kiện, chọn hạng vé rồi bấm Giữ chỗ.</p>
              <Link to="/events" className={`${buttonClass()} mt-6`}>
                Xem sự kiện
              </Link>
            </div>
          ) : (
            <>
              <BookingList bookings={bookings.data.content} />
              <div className="mt-8">
                <Pagination page={bookings.data.page} totalPages={bookings.data.totalPages} hrefFor={hrefFor} />
              </div>
            </>
          ))}
      </div>
    </div>
  )
}

function BookingList({ bookings }: { bookings: BookingSummary[] }) {
  const ids = [...new Set(bookings.map((b) => b.eventId))].sort()
  const events = useApi(`booking-events:${ids.join(',')}`, (signal) => fetchEventInfos(ids, signal))
  const ticking = bookings.some((b) => b.status === 'HELD')
  const now = useNow(1000, ticking)

  return (
    <ul className="divide-y divide-line overflow-hidden rounded-2xl bg-surface ring-1 ring-line">
      {bookings.map((b) => {
        const status = displayStatus(b, now)
        const info = events.status === 'success' ? events.data.get(b.eventId) : undefined
        return (
          <li key={b.id}>
            <Link to={`/bookings/${b.id}`} className="block px-5 py-4 hover:bg-sunken/40">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  {events.status === 'loading' ? (
                    <Skeleton className="h-5 w-48" />
                  ) : (
                    <p className="font-semibold">{info?.title ?? UNKNOWN_EVENT}</p>
                  )}
                  {info && (
                    <p className="mt-0.5 text-sm text-muted">
                      {formatDateTime(info.startsAt)} · {info.venue.name}
                    </p>
                  )}
                </div>
                <BookingStatusBadge status={status} />
              </div>
              <div className="mt-2 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 text-sm">
                <span className="text-muted">
                  Đơn {shortId(b.id)} · đặt lúc {formatDateTime(b.createdAt)}
                </span>
                <span className="flex items-baseline gap-3">
                  {status === 'HELD' && (
                    <span className="font-semibold text-warn tabular-nums">Còn {formatCountdown(remainingMs(b, now))}</span>
                  )}
                  <span className="font-extrabold tabular-nums">{formatMoney(b.totalAmount)}</span>
                </span>
              </div>
            </Link>
          </li>
        )
      })}
    </ul>
  )
}

function ListSkeleton() {
  return (
    <div className="space-y-px overflow-hidden rounded-2xl ring-1 ring-line" aria-hidden="true">
      {Array.from({ length: 4 }, (_, i) => (
        <Skeleton key={i} className="h-20 rounded-none" />
      ))}
    </div>
  )
}

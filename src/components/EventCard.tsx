import { Link } from 'react-router'
import type { EventSummary } from '../api/types'
import { dateParts, formatPrice } from '../lib/format'
import { IconMapPin } from './icons'
import { Skeleton } from './ui/Skeleton'

/**
 * Thẻ sự kiện dạng cuống vé: khối ngày vàng bên trái, đường xé nét đứt, thông tin bên phải.
 * Cả thẻ là một link tới trang chi tiết.
 */
export function EventCard({ event }: { event: EventSummary }) {
  const when = dateParts(event.startsAt)

  return (
    <Link
      to={`/events/${event.id}`}
      className="group relative flex overflow-hidden rounded-2xl bg-surface ring-1 ring-line transition-shadow hover:shadow-card"
    >
      <div className="relative flex w-20 shrink-0 flex-col items-center justify-center border-r-2 border-dashed border-on-stub/25 bg-stub px-2 py-4 text-on-stub">
        <span className="text-[0.6875rem] font-semibold opacity-75">Tháng {when.month}</span>
        <span className="text-3xl leading-none font-extrabold tabular-nums">{when.day}</span>
        <span className="mt-1.5 text-xs font-semibold tabular-nums">{when.time}</span>
        {/* vết khuyết trên/dưới, bị mép thẻ cắt còn nửa hình tròn */}
        <span aria-hidden="true" className="absolute -top-2 -right-2 size-4 rounded-full bg-paper" />
        <span aria-hidden="true" className="absolute -right-2 -bottom-2 size-4 rounded-full bg-paper" />
      </div>

      <div className="flex min-w-0 flex-1 flex-col p-4">
        <p className="text-xs text-muted">
          {when.weekday}, {when.year}
        </p>
        <h3 className="mt-0.5 line-clamp-2 font-bold group-hover:text-accent">{event.title}</h3>
        <p className="mt-1 flex items-start gap-1 text-sm text-muted">
          <IconMapPin className="mt-0.5 size-3.5 shrink-0" />
          <span className="line-clamp-1">
            {event.venueName}, {event.city}
          </span>
        </p>
        <div className="mt-auto flex items-center justify-between gap-2 pt-3">
          <p className="text-sm">
            {event.minPrice !== null && event.minPrice > 0 && <span className="text-muted">Từ </span>}
            <span className="font-bold tabular-nums">{formatPrice(event.minPrice)}</span>
          </p>
          {event.onSale && (
            <span className="rounded-full bg-accent-soft px-2 py-0.5 text-xs font-semibold text-accent">Đang mở bán</span>
          )}
        </div>
      </div>
    </Link>
  )
}

/** Khung chờ cùng kích thước thẻ thật. */
export function EventCardSkeleton() {
  return <Skeleton className="h-[8.5rem] rounded-2xl" />
}

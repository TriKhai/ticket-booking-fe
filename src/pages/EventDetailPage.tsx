import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { catalogApi } from '../api/catalog'
import { eventsApi } from '../api/events'
import type { PublicEventDetail, TicketTypeResponse } from '../api/types'
import { Barcode } from '../components/Barcode'
import { ErrorBox } from '../components/ErrorBox'
import { CategoryIcon, IconMapPin, IconTicket } from '../components/icons'
import { Button } from '../components/ui/Button'
import { buttonClass } from '../components/ui/buttonClass'
import { Skeleton } from '../components/ui/Skeleton'
import { dateParts, formatDateTime, formatNumber, formatPrice } from '../lib/format'
import { useApi } from '../lib/useApi'

/** /events/:id — chi tiết công khai. Đặt vé (F7) chờ BE Mốc 3–4. */
export function EventDetailPage() {
  const { id = '' } = useParams()
  const event = useApi(`event:${id}`, (signal) => eventsApi.detail(id, signal))

  if (event.status === 'loading') return <DetailSkeleton />
  if (event.status === 'error') {
    // 404: không có / chưa công bố / đã huỷ. 400: id không phải UUID (gõ tay URL sai).
    if (event.error.code === 'RESOURCE_NOT_FOUND' || event.error.status === 400) return <EventNotFound />
    return <ErrorBox error={event.error} onRetry={event.reload} />
  }
  return <EventDetail event={event.data} />
}

function EventDetail({ event }: { event: PublicEventDetail }) {
  const categories = useApi('categories', (signal) => catalogApi.listCategories(signal))
  const categoryName = (code: string) =>
    (categories.status === 'success' && categories.data.find((c) => c.code === code)?.name) || code
  const when = dateParts(event.startsAt)

  return (
    <article>
      <nav aria-label="Đường dẫn" className="text-sm text-muted">
        <Link to="/events" className="hover:text-ink hover:underline">
          Sự kiện
        </Link>
        <span aria-hidden="true" className="mx-2">
          /
        </span>
        <span className="text-ink">{event.title}</span>
      </nav>

      <div className="mt-6 grid gap-10 lg:grid-cols-[1fr_24rem] lg:gap-14">
        <div className="min-w-0">
          <ul className="flex flex-wrap gap-2">
            {event.categories.map((code) => (
              <li key={code}>
                <Link
                  to={`/events?cat=${code}`}
                  className="flex items-center gap-1.5 rounded-full bg-accent-soft px-3 py-1 text-sm font-semibold text-accent hover:underline"
                >
                  <CategoryIcon code={code} className="size-4" />
                  {categoryName(code)}
                </Link>
              </li>
            ))}
          </ul>
          <h1 className="mt-4 text-3xl leading-tight font-extrabold tracking-tight text-balance sm:text-[2.75rem]">
            {event.title}
          </h1>

          <dl className="mt-8 grid gap-6 sm:grid-cols-2">
            <div className="flex gap-4">
              <div className="flex w-16 shrink-0 flex-col items-center justify-center rounded-xl bg-stub py-2 text-on-stub">
                <span className="text-[0.6875rem] font-semibold opacity-75">Tháng {when.month}</span>
                <span className="text-2xl leading-none font-extrabold tabular-nums">{when.day}</span>
              </div>
              <div>
                <dt className="text-sm text-muted">Thời gian</dt>
                <dd className="mt-0.5 font-semibold">
                  {when.weekday}, {when.day}/{when.month}/{when.year}
                </dd>
                <dd className="text-muted tabular-nums">Bắt đầu lúc {when.time}</dd>
              </div>
            </div>
            <div className="flex gap-4">
              <div className="grid size-16 shrink-0 place-items-center rounded-xl bg-sunken text-accent">
                <IconMapPin className="size-7" />
              </div>
              <div className="min-w-0">
                <dt className="text-sm text-muted">Địa điểm</dt>
                <dd className="mt-0.5 font-semibold">{event.venue.name}</dd>
                <dd className="text-muted">
                  {event.venue.address}, {event.venue.city}
                </dd>
              </div>
            </div>
          </dl>

          <section aria-labelledby="about-title" className="mt-12">
            <h2 id="about-title" className="text-xl font-extrabold tracking-tight">
              Giới thiệu
            </h2>
            {event.description ? (
              <p className="mt-3 max-w-[68ch] leading-relaxed whitespace-pre-line text-ink/90">{event.description}</p>
            ) : (
              <p className="mt-3 text-muted">Ban tổ chức chưa viết giới thiệu cho sự kiện này.</p>
            )}
          </section>
        </div>

        <aside aria-labelledby="tickets-title" className="lg:sticky lg:top-24 lg:self-start">
          <TicketPanel event={event} />
        </aside>
      </div>
    </article>
  )
}

/** Trạng thái mở bán tính từ 3 mốc thời gian (onSale do BE tính; còn lại để báo rõ "sắp mở" hay "đã đóng"). */
function SaleStatus({ event }: { event: PublicEventDetail }) {
  const [now] = useState(() => Date.now())
  if (event.onSale) {
    return (
      <p className="text-sm">
        <span className="font-semibold text-accent">Đang mở bán</span>
        <span className="text-muted"> đến {formatDateTime(event.saleEndsAt)}</span>
      </p>
    )
  }
  if (now < new Date(event.saleStartsAt).getTime()) {
    return (
      <p className="text-sm text-muted">
        Mở bán lúc <span className="font-semibold text-ink">{formatDateTime(event.saleStartsAt)}</span>
      </p>
    )
  }
  return <p className="text-sm text-muted">Đã ngừng bán vé.</p>
}

function TicketPanel({ event }: { event: PublicEventDetail }) {
  return (
    <div className="overflow-hidden rounded-2xl bg-surface shadow-card ring-1 ring-line">
      <div className="border-b-2 border-dashed border-line p-5">
        <h2 id="tickets-title" className="flex items-center gap-2 text-lg font-extrabold tracking-tight">
          <IconTicket className="size-5 text-accent" />
          Hạng vé
        </h2>
        <div className="mt-1.5">
          <SaleStatus event={event} />
        </div>
      </div>

      {event.ticketTypes.length === 0 ? (
        <p className="p-5 text-sm text-muted">Chưa có hạng vé.</p>
      ) : (
        <ul className="divide-y divide-line">
          {event.ticketTypes.map((t) => (
            <TicketTypeRow key={t.id} ticket={t} />
          ))}
        </ul>
      )}

      <div className="border-t border-line bg-sunken/50 p-5">
        <Button block disabled>
          Đặt vé
        </Button>
        <p className="mt-2.5 text-center text-xs text-muted">Đặt vé trực tuyến sẽ mở khi hệ thống thanh toán hoàn tất.</p>
      </div>
    </div>
  )
}

function TicketTypeRow({ ticket }: { ticket: TicketTypeResponse }) {
  const soldOut = ticket.availableQuantity === 0
  const ratio = ticket.totalQuantity > 0 ? ticket.availableQuantity / ticket.totalQuantity : 0

  return (
    <li className="p-5">
      <div className="flex items-baseline justify-between gap-3">
        <p className="font-semibold">{ticket.name}</p>
        <p className={`font-extrabold tabular-nums ${soldOut ? 'text-muted line-through' : ''}`}>
          {formatPrice(ticket.price)}
        </p>
      </div>
      <div aria-hidden="true" className="mt-3 h-1.5 overflow-hidden rounded-full bg-sunken">
        <div className="h-full rounded-full bg-stub" style={{ width: `${Math.round(ratio * 100)}%` }} />
      </div>
      <div className="mt-2 flex justify-between text-xs text-muted">
        <span>
          {soldOut ? (
            <span className="font-semibold text-danger">Hết vé</span>
          ) : (
            <>
              Còn <span className="font-semibold text-ink tabular-nums">{formatNumber(ticket.availableQuantity)}</span>/
              {formatNumber(ticket.totalQuantity)} vé
            </>
          )}
        </span>
        <span>Tối đa {ticket.maxPerOrder} vé mỗi đơn</span>
      </div>
    </li>
  )
}

function DetailSkeleton() {
  return (
    <div className="grid gap-10 lg:grid-cols-[1fr_24rem]" aria-hidden="true">
      <div className="space-y-4">
        <Skeleton className="h-4 w-40" />
        <Skeleton className="h-12 w-3/4" />
        <Skeleton className="h-16 w-full" />
        <Skeleton className="h-40 w-full" />
      </div>
      <Skeleton className="h-80 rounded-2xl" />
    </div>
  )
}

function EventNotFound() {
  return (
    <div className="flex flex-col items-center py-12 text-center">
      <div className="w-40 -rotate-3 rounded-2xl bg-stub px-6 py-5 text-on-stub shadow-ticket">
        <Barcode className="h-10 opacity-60" />
      </div>
      <h1 className="mt-10 text-3xl font-extrabold tracking-tight text-balance">Không tìm thấy sự kiện</h1>
      <p className="mt-2 max-w-md text-muted">Sự kiện có thể đã bị huỷ, chưa công bố, hoặc đường dẫn không đúng.</p>
      <Link to="/events" className={`${buttonClass()} mt-8`}>
        Xem các sự kiện khác
      </Link>
    </div>
  )
}

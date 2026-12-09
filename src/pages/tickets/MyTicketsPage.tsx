import { useState } from 'react'
import { Link } from 'react-router'
import { ticketsApi } from '../../api/tickets'
import type { TicketResponse } from '../../api/types'
import { ErrorBox } from '../../components/ErrorBox'
import { Pagination } from '../../components/Pagination'
import { buttonClass } from '../../components/ui/buttonClass'
import { Skeleton } from '../../components/ui/Skeleton'
import { formatDateTime } from '../../lib/format'
import { useApi } from '../../lib/useApi'
import { useUrlFilters } from '../../lib/useUrlFilters'
import { TicketList } from './TicketList'

/** /tickets – vé của tôi, gom theo sự kiện (BE đã xếp theo giờ diễn), phân trang trên URL (F8). */
export function MyTicketsPage() {
  const { page, hrefFor } = useUrlFilters('/tickets')
  const tickets = useApi(`my-tickets?page=${page}`, (signal) => ticketsApi.mine(page, signal))

  return (
    <div className="max-w-3xl">
      <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Vé của tôi</h1>
      <p className="mt-2 text-muted">Đưa mã QR cho nhân viên quét ở cổng. Mỗi vé dùng cho một người, vào cổng một lần.</p>
      <div className="mt-8">
        {tickets.status === 'loading' && <Skeleton className="h-56 rounded-2xl" />}
        {tickets.status === 'error' && <ErrorBox error={tickets.error} onRetry={tickets.reload} />}
        {tickets.status === 'success' &&
          (tickets.data.content.length === 0 ? (
            <div className="rounded-2xl border-2 border-dashed border-line px-6 py-14 text-center">
              <p className="font-semibold">{page === 0 ? 'Bạn chưa có vé nào.' : 'Trang này không có vé nào.'}</p>
              <p className="mt-1 text-sm text-muted">Vé hiện ở đây ngay sau khi thanh toán thành công.</p>
              <Link to="/events" className={`${buttonClass()} mt-6`}>
                Xem sự kiện
              </Link>
            </div>
          ) : (
            <>
              <EventGroups tickets={tickets.data.content} />
              <div className="mt-8">
                <Pagination page={tickets.data.page} totalPages={tickets.data.totalPages} hrefFor={hrefFor} />
              </div>
            </>
          ))}
      </div>
    </div>
  )
}

function EventGroups({ tickets }: { tickets: TicketResponse[] }) {
  const [now] = useState(() => Date.now())
  // Giữ đúng thứ tự BE trả (theo giờ diễn), gom các vé liền nhau cùng sự kiện.
  const groups: { eventId: string; items: TicketResponse[] }[] = []
  for (const t of tickets) {
    const last = groups.at(-1)
    if (last?.eventId === t.eventId) last.items.push(t)
    else groups.push({ eventId: t.eventId, items: [t] })
  }
  return (
    <div className="space-y-6">
      {groups.map(({ eventId, items }) => {
        const first = items[0]
        const past = new Date(first.startsAt).getTime() < now
        return (
          <section key={eventId} aria-label={first.eventTitle} className="overflow-hidden rounded-2xl bg-surface ring-1 ring-line">
            <div className="border-b-2 border-dashed border-line px-5 py-4">
              <h2 className="text-lg font-extrabold tracking-tight">{first.eventTitle}</h2>
              <p className="mt-0.5 text-sm text-muted">
                {formatDateTime(first.startsAt)}
                {past && ' · đã diễn ra'} · {items.length} vé
              </p>
            </div>
            <TicketList tickets={items} />
          </section>
        )
      })}
    </div>
  )
}

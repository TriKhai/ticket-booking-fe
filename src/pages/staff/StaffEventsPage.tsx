import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { staffApi } from '../../api/staff'
import type { OrganizerEventSummary } from '../../api/types'
import { ErrorBox } from '../../components/ErrorBox'
import { IconScan } from '../../components/icons'
import { Section } from '../../components/Section'
import { StatusBadge } from '../../components/StatusBadge'
import { buttonClass } from '../../components/ui/buttonClass'
import { Skeleton } from '../../components/ui/Skeleton'
import { formatDateTime, formatNumber, formatPrice } from '../../lib/format'
import { useApi } from '../../lib/useApi'

/** /staff/events – sự kiện mình được phân công (F12). Chia "sắp diễn ra" và "đã qua / đã huỷ". */
export function StaffEventsPage() {
  const events = useApi('staff-events', (signal) => staffApi.myEvents(signal))
  const [now] = useState(() => Date.now())

  return (
    <div className="max-w-3xl">
      <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Sự kiện được giao</h1>
      <p className="mt-2 text-muted">Các sự kiện ban tổ chức phân công bạn soát vé.</p>
      <div className="mt-8">
        {events.status === 'loading' && <Skeleton className="h-48 rounded-2xl" />}
        {events.status === 'error' && <ErrorBox error={events.error} onRetry={events.reload} />}
        {events.status === 'success' &&
          (events.data.length === 0 ? (
            <div className="rounded-2xl border-2 border-dashed border-line px-6 py-14 text-center">
              <p className="font-semibold">Bạn chưa được phân công sự kiện nào.</p>
              <p className="mt-1 text-sm text-muted">Khi ban tổ chức thêm bạn vào một sự kiện, sự kiện đó sẽ hiện ở đây.</p>
            </div>
          ) : (
            <Groups events={events.data} now={now} />
          ))}
      </div>
    </div>
  )
}

function Groups({ events, now }: { events: OrganizerEventSummary[]; now: number }) {
  const upcoming = events.filter((e) => e.status !== 'CANCELLED' && new Date(e.startsAt).getTime() >= now)
  const past = events.filter((e) => !upcoming.includes(e))
  return (
    <div className="space-y-8">
      <EventList title="Sắp diễn ra" events={upcoming} empty="Không có sự kiện sắp diễn ra." />
      {past.length > 0 && <EventList title="Đã qua hoặc đã huỷ" events={[...past].reverse()} />}
    </div>
  )
}

function EventList({ title, events, empty }: { title: string; events: OrganizerEventSummary[]; empty?: string }) {
  return (
    <section>
      <h2 className="text-lg font-extrabold tracking-tight">{title}</h2>
      {events.length === 0 ? (
        <p className="mt-2 text-sm text-muted">{empty}</p>
      ) : (
        <ul className="mt-3 divide-y divide-line overflow-hidden rounded-2xl bg-surface ring-1 ring-line">
          {events.map((e) => (
            <li key={e.id}>
              <Link to={`/staff/events/${e.id}`} className="flex items-start justify-between gap-3 px-5 py-4 hover:bg-sunken/40">
                <div className="min-w-0">
                  <p className="font-semibold">{e.title}</p>
                  <p className="mt-0.5 text-sm text-muted">
                    {e.venueName}, {formatDateTime(e.startsAt)}
                  </p>
                </div>
                <StatusBadge status={e.status} />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

/** /staff/events/:id – xem sự kiện được giao (chỉ đọc). Soát vé sẽ có khi BE xong Mốc 5. */
export function StaffEventPage() {
  const { id = '' } = useParams()
  const event = useApi(`staff-event:${id}`, (signal) => staffApi.get(id, signal))

  if (event.status === 'loading') return <Skeleton className="h-64 rounded-2xl" />
  if (event.status === 'error') {
    if (event.error.code === 'RESOURCE_NOT_FOUND' || event.error.status === 400) {
      return (
        <div className="py-12 text-center">
          <h1 className="text-2xl font-extrabold tracking-tight">Không tìm thấy sự kiện</h1>
          <p className="mt-2 text-muted">Sự kiện không tồn tại hoặc bạn không còn được phân công.</p>
          <Link to="/staff/events" className={`${buttonClass({ variant: 'secondary' })} mt-6`}>
            Về danh sách
          </Link>
        </div>
      )
    }
    return <ErrorBox error={event.error} onRetry={event.reload} />
  }

  const e = event.data
  return (
    <div className="max-w-3xl">
      <nav aria-label="Đường dẫn" className="text-sm text-muted">
        <Link to="/staff/events" className="hover:text-ink hover:underline">
          Sự kiện được giao
        </Link>
        <span aria-hidden="true" className="mx-2">
          /
        </span>
        <span className="text-ink">{e.title}</span>
      </nav>
      <div className="mt-4">
        <StatusBadge status={e.status} />
        <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-balance sm:text-4xl">{e.title}</h1>
      </div>
      {e.status === 'PUBLISHED' && (
        <Link to={`/checkin/${e.id}`} className={`${buttonClass()} mt-6`}>
          <IconScan className="size-4" />
          Mở màn hình soát vé
        </Link>
      )}
      <div className="mt-6 space-y-6">
        <Section title="Thông tin">
          <dl className="grid gap-x-6 gap-y-3 text-sm sm:grid-cols-[9rem_1fr]">
            <dt className="text-muted">Địa điểm</dt>
            <dd>
              {e.venue.name}
              <span className="block text-muted">
                {e.venue.address}, {e.venue.city}
              </span>
            </dd>
            <dt className="text-muted">Bắt đầu</dt>
            <dd>{formatDateTime(e.startsAt)}</dd>
          </dl>
        </Section>
        <Section title="Hạng vé">
          <ul className="divide-y divide-line text-sm">
            {e.ticketTypes.map((t) => (
              <li key={t.id} className="flex justify-between gap-4 py-2.5">
                <span className="font-semibold">{t.name}</span>
                <span className="text-muted tabular-nums">
                  {formatPrice(t.price)}, đã bán {formatNumber(t.totalQuantity - t.availableQuantity)}/{formatNumber(t.totalQuantity)}
                </span>
              </li>
            ))}
          </ul>
        </Section>
      </div>
    </div>
  )
}

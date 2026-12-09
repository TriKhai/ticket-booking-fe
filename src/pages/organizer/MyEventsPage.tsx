import { useState } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router'
import { organizerApi } from '../../api/organizer'
import type { EventStatus, OrganizerEventSummary } from '../../api/types'
import { ErrorBox } from '../../components/ErrorBox'
import { FilterChips } from '../../components/FilterChips'
import { Notice } from '../../components/Notice'
import { Pagination } from '../../components/Pagination'
import { SearchBox } from '../../components/SearchBox'
import { StatusBadge } from '../../components/StatusBadge'
import { Button } from '../../components/ui/Button'
import { buttonClass } from '../../components/ui/buttonClass'
import { Skeleton } from '../../components/ui/Skeleton'
import { formatDateTime, formatNumber } from '../../lib/format'
import { EVENT_STATUS_LABEL } from '../../lib/labels'
import { useApi } from '../../lib/useApi'
import type { EventNoticeState } from './EventFormPage'

const PAGE_SIZE = 10
const STATUSES: EventStatus[] = ['DRAFT', 'PUBLISHED', 'CANCELLED']
const STATUS_OPTIONS = [
  { value: '' as const, label: 'Tất cả' },
  ...STATUSES.map((s) => ({ value: s, label: EVENT_STATUS_LABEL[s] })),
]

/**
 * /organizer/events (F3, lọc thêm ở F11): sự kiện của ORGANIZER đang đăng nhập, mới nhất trước (BE sắp startsAt giảm dần).
 * Bộ lọc + trang nằm trên URL (?q=nhạc&status=DRAFT&page=2, trang đếm từ 1) để F5 / gửi link vẫn đúng.
 */
export function MyEventsPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const page = Math.max(0, (Number(searchParams.get('page')) || 1) - 1)
  const q = searchParams.get('q') ?? ''
  const rawStatus = searchParams.get('status')
  const status = STATUSES.find((s) => s === rawStatus)
  const filtered = q !== '' || status !== undefined

  const events = useApi(`organizer-events?${searchParams.toString()}`, (signal) =>
    organizerApi.list({ q: q || undefined, status, page, size: PAGE_SIZE }, signal),
  )
  const [now] = useState(() => Date.now())
  // Thông báo từ trang khác (vd "Đã xoá bản nháp ..."). Chốt lúc vào trang; đổi bộ lọc thì ẩn.
  const location = useLocation()
  const [notice, setNotice] = useState(() => (location.state as EventNoticeState | null)?.notice ?? null)

  /** Đổi một tham số lọc → về trang 1. Giá trị rỗng = bỏ tham số khỏi URL. */
  function setFilter(key: 'q' | 'status', value: string) {
    const next = new URLSearchParams(searchParams)
    if (value) next.set(key, value)
    else next.delete(key)
    next.delete('page')
    setSearchParams(next)
    setNotice(null)
  }
  const hrefFor = (p: number) => {
    const sp = new URLSearchParams(searchParams)
    if (p === 0) sp.delete('page')
    else sp.set('page', String(p + 1))
    const text = sp.toString()
    return text ? `/organizer/events?${text}` : '/organizer/events'
  }

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Sự kiện của tôi</h1>
          <p className="mt-2 text-muted">
            {events.status === 'success' && events.data.totalElements > 0
              ? filtered
                ? `${formatNumber(events.data.totalElements)} sự kiện khớp bộ lọc.`
                : `${formatNumber(events.data.totalElements)} sự kiện bạn đã tạo.`
              : 'Các sự kiện bạn tổ chức.'}
          </p>
        </div>
        <Link to="/organizer/events/new" className={buttonClass()}>
          Tạo sự kiện
        </Link>
      </div>

      {notice && (
        <Notice tone="success" className="mt-6">
          {notice}
        </Notice>
      )}

      <div className="mt-8 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <SearchBox
          label="Tìm sự kiện của tôi"
          value={q}
          placeholder="Tìm theo tên sự kiện"
          onSearch={(value) => setFilter('q', value)}
          className="lg:w-96"
        />
        <FilterChips label="Trạng thái" options={STATUS_OPTIONS} value={status ?? ''} onChange={(v) => setFilter('status', v)} />
      </div>

      <div className="mt-6">
        {events.status === 'loading' && <TableSkeleton />}
        {events.status === 'error' && <ErrorBox error={events.error} onRetry={events.reload} />}
        {events.status === 'success' &&
          (events.data.totalElements === 0 ? (
            filtered ? (
              <div className="rounded-2xl border-2 border-dashed border-line px-6 py-14 text-center">
                <p className="font-semibold">Không có sự kiện nào khớp bộ lọc.</p>
                <p className="mt-1 text-sm text-muted">Thử từ khoá khác, hoặc xem tất cả trạng thái.</p>
                <Button variant="secondary" size="sm" className="mt-5" onClick={() => setSearchParams({})}>
                  Xoá bộ lọc
                </Button>
              </div>
            ) : (
              <div className="rounded-2xl border-2 border-dashed border-line px-6 py-14 text-center">
                <p className="font-semibold">Bạn chưa có sự kiện nào.</p>
                <p className="mt-1 text-sm text-muted">Tạo sự kiện đầu tiên, thêm hạng vé rồi công bố để mọi người thấy.</p>
                <Link to="/organizer/events/new" className={`${buttonClass({ size: 'sm' })} mt-5`}>
                  Tạo sự kiện
                </Link>
              </div>
            )
          ) : (
            <>
              <EventTable events={events.data.content} now={now} />
              <div className="mt-8">
                <Pagination page={events.data.page} totalPages={events.data.totalPages} hrefFor={hrefFor} />
              </div>
            </>
          ))}
      </div>
    </div>
  )
}

function EventTable({ events, now }: { events: OrganizerEventSummary[]; now: number }) {
  const isPast = (e: OrganizerEventSummary) => new Date(e.startsAt).getTime() < now

  return (
    <div className="overflow-hidden rounded-2xl bg-surface ring-1 ring-line">
      {/* Màn rộng: bảng */}
      <table className="hidden w-full text-left text-sm md:table">
        <thead className="border-b border-line bg-sunken/60 text-muted">
          <tr>
            <th scope="col" className="px-5 py-3 font-semibold">
              Sự kiện
            </th>
            <th scope="col" className="px-5 py-3 font-semibold">
              Địa điểm
            </th>
            <th scope="col" className="px-5 py-3 font-semibold">
              Bắt đầu
            </th>
            <th scope="col" className="px-5 py-3 font-semibold">
              Trạng thái
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {events.map((e) => (
            <tr key={e.id} className="hover:bg-sunken/40">
              <td className="px-5 py-4">
                <Link to={`/organizer/events/${e.id}`} className="font-semibold hover:text-accent hover:underline">
                  {e.title}
                </Link>
              </td>
              <td className="px-5 py-4 text-muted">{e.venueName}</td>
              <td className="px-5 py-4 whitespace-nowrap tabular-nums">
                {formatDateTime(e.startsAt)}
                {isPast(e) && <span className="block text-xs text-muted">Đã diễn ra</span>}
              </td>
              <td className="px-5 py-4">
                <StatusBadge status={e.status} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {/* Màn hẹp: danh sách thẻ (bảng 4 cột không vừa 390px) */}
      <ul className="divide-y divide-line md:hidden">
        {events.map((e) => (
          <li key={e.id}>
            <Link to={`/organizer/events/${e.id}`} className="block px-4 py-4 hover:bg-sunken/40">
              <div className="flex items-start justify-between gap-3">
                <p className="font-semibold">{e.title}</p>
                <StatusBadge status={e.status} />
              </div>
              <p className="mt-1 text-sm text-muted">{e.venueName}</p>
              <p className="mt-0.5 text-sm tabular-nums">
                {formatDateTime(e.startsAt)}
                {isPast(e) && <span className="text-muted"> (đã diễn ra)</span>}
              </p>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}

function TableSkeleton() {
  return (
    <div className="space-y-px overflow-hidden rounded-2xl ring-1 ring-line" aria-hidden="true">
      <Skeleton className="h-11 rounded-none" />
      {Array.from({ length: 5 }, (_, i) => (
        <Skeleton key={i} className="h-16 rounded-none" />
      ))}
    </div>
  )
}

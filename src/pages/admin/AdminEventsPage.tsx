import { useState, type ReactNode } from 'react'
import { Link, useParams } from 'react-router'
import { adminApi } from '../../api/admin'
import { catalogApi } from '../../api/catalog'
import { toApiError, type ApiError } from '../../api/client'
import type { AdminEventSummary, EventStatus, OrganizerInfo } from '../../api/types'
import { ConfirmDialog } from '../../components/ConfirmDialog'
import { ErrorBox } from '../../components/ErrorBox'
import { FilterChips } from '../../components/FilterChips'
import { CategoryIcon, IconExternal, IconX } from '../../components/icons'
import { Notice } from '../../components/Notice'
import { Pagination } from '../../components/Pagination'
import { SearchBox } from '../../components/SearchBox'
import { StatusBadge } from '../../components/StatusBadge'
import { Button } from '../../components/ui/Button'
import { buttonClass } from '../../components/ui/buttonClass'
import { Skeleton } from '../../components/ui/Skeleton'
import { formatDateTime, formatNumber, formatPrice } from '../../lib/format'
import { EVENT_STATUS_LABEL } from '../../lib/labels'
import { useApi } from '../../lib/useApi'
import { useUrlFilters } from '../../lib/useUrlFilters'

const PAGE_SIZE = 20
const STATUSES: EventStatus[] = ['DRAFT', 'PUBLISHED', 'CANCELLED']
const STATUS_OPTIONS = [{ value: '' as const, label: 'Tất cả' }, ...STATUSES.map((s) => ({ value: s, label: EVENT_STATUS_LABEL[s] }))]

const organizerLabel = (o: OrganizerInfo | null) => (o ? o.fullName : 'Không rõ')

/**
 * /admin/events (F13): mọi sự kiện của mọi ban tổ chức, mọi trạng thái (BE sắp giờ diễn ra giảm dần).
 * Bấm tên ban tổ chức → lọc theo người đó (?organizerId=), tên hiện lại từ dòng đầu kết quả.
 */
export function AdminEventsPage() {
  const filters = useUrlFilters('/admin/events')
  const q = filters.get('q')
  const status = STATUSES.find((s) => s === filters.get('status'))
  const organizerId = filters.get('organizerId')
  const filtered = q !== '' || status !== undefined || organizerId !== ''

  const events = useApi(`admin-events?${filters.key}`, (signal) =>
    adminApi.searchEvents(
      { q: q || undefined, status, organizerId: organizerId || undefined, page: filters.page, size: PAGE_SIZE },
      signal,
    ),
  )
  const organizerName =
    organizerId && events.status === 'success' ? events.data.content.find((e) => e.organizer?.id === organizerId)?.organizer : undefined

  return (
    <div>
      <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Sự kiện</h1>
      <p className="mt-2 text-muted">
        {events.status === 'success'
          ? `${formatNumber(events.data.totalElements)} sự kiện${filtered ? ' khớp bộ lọc' : ''}, gồm cả nháp và đã huỷ.`
          : 'Mọi sự kiện của mọi ban tổ chức.'}
      </p>

      <div className="mt-8 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <SearchBox label="Tìm sự kiện" value={q} placeholder="Tìm theo tên sự kiện" onSearch={(v) => filters.set({ q: v })} className="lg:w-96" />
        <FilterChips label="Trạng thái" options={STATUS_OPTIONS} value={status ?? ''} onChange={(v) => filters.set({ status: v })} />
      </div>
      {organizerId && (
        <p className="mt-4 flex flex-wrap items-center gap-2 text-sm">
          <span className="text-muted">Ban tổ chức:</span>
          <span className="inline-flex items-center gap-1 rounded-full bg-sunken py-0.5 pr-1 pl-3 font-semibold">
            {organizerName ? `${organizerName.fullName} (${organizerName.email})` : 'đã chọn'}
            <button
              type="button"
              onClick={() => filters.set({ organizerId: '' })}
              aria-label="Bỏ lọc theo ban tổ chức"
              className="grid size-6 place-items-center rounded-full text-muted hover:bg-line hover:text-ink"
            >
              <IconX className="size-3.5" />
            </button>
          </span>
        </p>
      )}

      <div className="mt-6">
        {events.status === 'loading' && <Skeleton className="h-96 rounded-2xl" />}
        {events.status === 'error' && <ErrorBox error={events.error} onRetry={events.reload} />}
        {events.status === 'success' &&
          (events.data.totalElements === 0 ? (
            <div className="rounded-2xl border-2 border-dashed border-line px-6 py-14 text-center">
              <p className="font-semibold">{filtered ? 'Không có sự kiện nào khớp bộ lọc.' : 'Chưa có sự kiện nào.'}</p>
              {filtered && (
                <Button variant="secondary" size="sm" className="mt-5" onClick={filters.clear}>
                  Xoá bộ lọc
                </Button>
              )}
            </div>
          ) : (
            <>
              <EventTable events={events.data.content} onOrganizer={(id) => filters.set({ organizerId: id })} />
              <div className="mt-8">
                <Pagination page={events.data.page} totalPages={events.data.totalPages} hrefFor={filters.hrefFor} />
              </div>
            </>
          ))}
      </div>
    </div>
  )
}

function EventTable({ events, onOrganizer }: { events: AdminEventSummary[]; onOrganizer: (id: string) => void }) {
  const organizerButton = ({ organizer }: AdminEventSummary) =>
    organizer ? (
      <button
        type="button"
        onClick={() => onOrganizer(organizer.id)}
        title={`Chỉ xem sự kiện của ${organizer.email}`}
        className="text-left hover:text-accent hover:underline"
      >
        {organizer.fullName}
      </button>
    ) : (
      <span className="text-muted">{organizerLabel(null)}</span>
    )

  return (
    <div className="overflow-hidden rounded-2xl bg-surface ring-1 ring-line">
      <table className="hidden w-full text-left text-sm md:table">
        <thead className="border-b border-line bg-sunken/60 text-muted">
          <tr>
            <th scope="col" className="px-5 py-3 font-semibold">Sự kiện</th>
            <th scope="col" className="px-5 py-3 font-semibold">Ban tổ chức</th>
            <th scope="col" className="px-5 py-3 font-semibold">Bắt đầu</th>
            <th scope="col" className="px-5 py-3 font-semibold">Trạng thái</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {events.map((e) => (
            <tr key={e.id} className="hover:bg-sunken/40">
              <td className="px-5 py-4">
                <Link to={`/admin/events/${e.id}`} className="font-semibold hover:text-accent hover:underline">
                  {e.title}
                </Link>
                <span className="block text-muted">
                  {e.venueName}, {e.city}
                </span>
              </td>
              <td className="px-5 py-4">{organizerButton(e)}</td>
              <td className="px-5 py-4 whitespace-nowrap tabular-nums">{formatDateTime(e.startsAt)}</td>
              <td className="px-5 py-4">
                <StatusBadge status={e.status} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <ul className="divide-y divide-line md:hidden">
        {events.map((e) => (
          <li key={e.id} className="px-4 py-4">
            <div className="flex items-start justify-between gap-3">
              <Link to={`/admin/events/${e.id}`} className="font-semibold hover:text-accent hover:underline">
                {e.title}
              </Link>
              <StatusBadge status={e.status} />
            </div>
            <p className="mt-1 text-sm text-muted">
              {e.venueName}, {formatDateTime(e.startsAt)}
            </p>
            <p className="mt-0.5 text-sm">
              <span className="text-muted">Ban tổ chức: </span>
              {organizerButton(e)}
            </p>
          </li>
        ))}
      </ul>
    </div>
  )
}

/** /admin/events/:id (F13): xem mọi sự kiện (cả nháp) + ban tổ chức; buộc huỷ sự kiện vi phạm. */
export function AdminEventPage() {
  const { id = '' } = useParams()
  const detail = useApi(`admin-event:${id}`, (signal) => adminApi.getEvent(id, signal))
  const categories = useApi('admin-categories', (signal) => catalogApi.adminListCategories(signal))
  const [dialog, setDialog] = useState(false)
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState<{ tone: 'success' } | { tone: 'error'; error: ApiError } | null>(null)

  const categoryName = (code: string) =>
    (categories.status === 'success' && categories.data.find((c) => c.code === code)?.name) || code

  async function cancel() {
    setBusy(true)
    try {
      await adminApi.cancelEvent(id)
      setResult({ tone: 'success' })
      detail.reload()
    } catch (err) {
      setResult({ tone: 'error', error: toApiError(err) })
    } finally {
      setBusy(false)
      setDialog(false)
    }
  }

  if (detail.status === 'loading') return <Skeleton className="h-96 rounded-2xl" />
  if (detail.status === 'error') {
    if (detail.error.code === 'RESOURCE_NOT_FOUND' || detail.error.status === 400) {
      return (
        <div className="py-12 text-center">
          <h1 className="text-2xl font-extrabold tracking-tight">Không tìm thấy sự kiện</h1>
          <p className="mt-2 text-muted">Mã sự kiện không đúng, hoặc sự kiện đã bị xoá (bản nháp).</p>
          <Link to="/admin/events" className={`${buttonClass({ variant: 'secondary' })} mt-6`}>
            Về danh sách
          </Link>
        </div>
      )
    }
    return <ErrorBox error={detail.error} onRetry={detail.reload} />
  }

  const { event: e, organizer } = detail.data
  return (
    <div>
      <nav aria-label="Đường dẫn" className="text-sm text-muted">
        <Link to="/admin/events" className="hover:text-ink hover:underline">
          Sự kiện
        </Link>
        <span aria-hidden="true" className="mx-2">
          /
        </span>
        <span className="text-ink">{e.title}</span>
      </nav>

      <div className="mt-4 flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <StatusBadge status={e.status} />
          <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-balance sm:text-4xl">{e.title}</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          {e.status === 'PUBLISHED' && (
            <Link to={`/events/${e.id}`} className={buttonClass({ variant: 'secondary', size: 'sm' })}>
              <IconExternal className="size-4" />
              Trang công khai
            </Link>
          )}
          {e.status !== 'CANCELLED' && (
            <Button variant="danger" size="sm" onClick={() => { setResult(null); setDialog(true) }}>
              Buộc huỷ
            </Button>
          )}
        </div>
      </div>

      <div aria-live="polite">
        {result?.tone === 'success' && (
          <Notice tone="success" className="mt-6">
            Đã huỷ sự kiện. Sự kiện không còn trên trang công khai; ban tổ chức thấy trạng thái "Đã huỷ".
          </Notice>
        )}
        {result?.tone === 'error' && <ErrorBox error={result.error} className="mt-6" />}
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-[22rem_1fr]">
        <section className="self-start rounded-2xl bg-surface p-5 ring-1 ring-line sm:p-6">
          <h2 className="text-lg font-extrabold tracking-tight">Thông tin</h2>
          <dl className="mt-4 space-y-4 text-sm">
            <Info label="Ban tổ chức">
              {organizer ? (
                <>
                  <Link to={`/admin/events?organizerId=${organizer.id}`} className="hover:text-accent hover:underline">
                    {organizer.fullName}
                  </Link>
                  <span className="block text-muted">{organizer.email}</span>
                </>
              ) : (
                <span className="text-muted">Không rõ</span>
              )}
            </Info>
            <Info label="Địa điểm">
              {e.venue.name}
              {!e.venue.active && <span className="text-muted"> (đã ẩn)</span>}
              <span className="block text-muted">
                {e.venue.address}, {e.venue.city}
              </span>
            </Info>
            <Info label="Sự kiện bắt đầu">{formatDateTime(e.startsAt)}</Info>
            <Info label="Bán vé">
              {formatDateTime(e.saleStartsAt)} – {formatDateTime(e.saleEndsAt)}
            </Info>
            <Info label="Thể loại">
              <span className="flex flex-wrap gap-1.5">
                {e.categories.map((code) => (
                  <span key={code} className="flex items-center gap-1 rounded-full bg-sunken px-2.5 py-0.5 text-xs font-semibold">
                    <CategoryIcon code={code} className="size-3.5" />
                    {categoryName(code)}
                  </span>
                ))}
              </span>
            </Info>
            <Info label="Giới thiệu">
              {e.description ? (
                <span className="line-clamp-8 whitespace-pre-line">{e.description}</span>
              ) : (
                <span className="text-muted">Chưa có.</span>
              )}
            </Info>
          </dl>
        </section>

        <section className="self-start rounded-2xl bg-surface p-5 ring-1 ring-line sm:p-6">
          <h2 className="text-lg font-extrabold tracking-tight">Hạng vé</h2>
          {e.ticketTypes.length === 0 ? (
            <p className="mt-3 text-sm text-muted">Chưa có hạng vé.</p>
          ) : (
            <ul className="mt-4 divide-y divide-line">
              {e.ticketTypes.map((t) => {
                const sold = t.totalQuantity - t.availableQuantity
                return (
                  <li key={t.id} className="py-3">
                    <div className="flex flex-wrap justify-between gap-x-4 text-sm">
                      <span className="font-semibold">{t.name}</span>
                      <span className="text-muted tabular-nums">
                        {formatPrice(t.price)}, tối đa {t.maxPerOrder}/đơn
                      </span>
                    </div>
                    <div className="mt-2 flex items-center gap-3">
                      <div
                        role="meter"
                        aria-label={`${t.name}: đã giữ hoặc bán ${sold} trên ${t.totalQuantity}`}
                        aria-valuemin={0}
                        aria-valuemax={t.totalQuantity}
                        aria-valuenow={sold}
                        className="h-2 flex-1 overflow-hidden rounded-full bg-accent-soft"
                      >
                        {sold > 0 && (
                          <div className="h-full min-w-1 rounded-full bg-accent" style={{ width: `${(sold / t.totalQuantity) * 100}%` }} />
                        )}
                      </div>
                      <span className="w-24 text-right text-sm tabular-nums">
                        {formatNumber(sold)}/{formatNumber(t.totalQuantity)}
                      </span>
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </section>
      </div>

      <ConfirmDialog
        open={dialog}
        title="Buộc huỷ sự kiện này?"
        confirmLabel="Huỷ sự kiện"
        tone="danger"
        busy={busy}
        onConfirm={() => void cancel()}
        onClose={() => setDialog(false)}
      >
        <strong className="text-ink">{e.title}</strong> của {organizerLabel(organizer)} sẽ bị gỡ khỏi trang công khai và{' '}
        <strong className="text-ink">không khôi phục lại được</strong>. Các đơn đã thanh toán được hoàn tiền, đơn đang giữ chỗ bị huỷ.
        Chỉ dùng cho sự kiện vi phạm hoặc sai thông tin nghiêm trọng.
      </ConfirmDialog>
    </div>
  )
}

function Info({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <dt className="text-muted">{label}</dt>
      <dd className="mt-0.5 font-medium">{children}</dd>
    </div>
  )
}

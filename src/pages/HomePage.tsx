import { useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import { catalogApi } from '../api/catalog'
import { eventsApi } from '../api/events'
import { toQuery } from '../api/query'
import type { EventSearchParams, EventSummary, VenueResponse } from '../api/types'
import { useAuth } from '../auth/authContext'
import { Barcode } from '../components/Barcode'
import { ErrorBox } from '../components/ErrorBox'
import { EventCard, EventCardSkeleton } from '../components/EventCard'
import { CategoryIcon, IconMapPin, IconSeat } from '../components/icons'
import { LogoMark } from '../components/Logo'
import { buttonClass } from '../components/ui/buttonClass'
import { Skeleton } from '../components/ui/Skeleton'
import { dateParts, formatDate, formatNumber, formatPrice } from '../lib/format'
import { useApi, type ApiState } from '../lib/useApi'

/**
 * Trang chủ: banner + tấm vé của sự kiện gần nhất, 6 sự kiện sắp diễn ra, thể loại (bấm để lọc), địa điểm.
 */
export function HomePage() {
  // Mốc "bây giờ" chốt 1 lần (xem EventsPage): key của useApi phải ổn định giữa các lần render.
  const [from] = useState(() => new Date().toISOString())
  const upcomingParams: EventSearchParams = { from, size: 6, sort: 'startsAt,asc' }
  const upcoming = useApi(`events${toQuery(upcomingParams)}`, (signal) => eventsApi.search(upcomingParams, signal))
  const categories = useApi('categories', (signal) => catalogApi.listCategories(signal))
  const venues = useApi('venues', (signal) => catalogApi.listAllVenues(signal))

  const cityCount = venues.status === 'success' ? new Set(venues.data.map((v) => v.city)).size : null

  return (
    <>
      <section className="grid items-center gap-14 lg:grid-cols-[1.15fr_1fr] lg:gap-16">
        <HeroCopy />
        <div className="mx-auto w-full max-w-md -rotate-3 animate-ticket-in px-2 motion-reduce:animate-none sm:px-0">
          {upcoming.status === 'success' && upcoming.data.content.length > 0 ? (
            <FeaturedTicket event={upcoming.data.content[0]} />
          ) : (
            <StatsTicket
              loading={upcoming.status === 'loading'}
              categoryCount={ticketValue(categories, (data) => data.length)}
              venueCount={ticketValue(venues, (data) => data.length)}
              cityCount={ticketValue(venues, (data) => new Set(data.map((v) => v.city)).size)}
            />
          )}
        </div>
      </section>

      <section aria-labelledby="upcoming-title" className="mt-20 sm:mt-28">
        <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
          <div>
            <h2 id="upcoming-title" className="text-2xl font-extrabold tracking-tight">
              Sắp diễn ra
            </h2>
            <p className="mt-1.5 text-muted">Các sự kiện gần nhất, xếp theo ngày diễn ra.</p>
          </div>
          {upcoming.status === 'success' && upcoming.data.totalElements > 0 && (
            <Link to="/events" className="text-sm font-semibold text-accent hover:underline">
              Xem tất cả {formatNumber(upcoming.data.totalElements)} sự kiện
            </Link>
          )}
        </div>
        <div className="mt-6">
          {upcoming.status === 'loading' && (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 3 }, (_, i) => (
                <EventCardSkeleton key={i} />
              ))}
            </div>
          )}
          {upcoming.status === 'error' && <ErrorBox error={upcoming.error} onRetry={upcoming.reload} />}
          {upcoming.status === 'success' &&
            (upcoming.data.content.length === 0 ? (
              <p className="rounded-2xl border-2 border-dashed border-line px-6 py-10 text-center text-muted">
                Chưa có sự kiện nào được công bố. Quay lại sau nhé.
              </p>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {upcoming.data.content.map((e) => (
                  <EventCard key={e.id} event={e} />
                ))}
              </div>
            ))}
        </div>
      </section>

      <section aria-labelledby="categories-title" className="mt-16 sm:mt-20">
        <h2 id="categories-title" className="text-2xl font-extrabold tracking-tight">
          Thể loại
        </h2>
        <p className="mt-1.5 text-muted">Chọn một thể loại để xem các sự kiện thuộc thể loại đó.</p>

        <div className="mt-6">
          {categories.status === 'loading' && (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
              {Array.from({ length: 5 }, (_, i) => (
                <Skeleton key={i} className="h-[4.5rem] rounded-xl" />
              ))}
            </div>
          )}
          {categories.status === 'error' && <ErrorBox error={categories.error} onRetry={categories.reload} />}
          {categories.status === 'success' && (
            <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
              {categories.data.map((c) => (
                <li key={c.id}>
                  <Link
                    to={`/events?cat=${c.code}`}
                    className="group flex items-center gap-3 rounded-xl bg-surface p-4 ring-1 ring-line transition-shadow hover:shadow-card"
                  >
                    <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-accent-soft text-accent">
                      <CategoryIcon code={c.code} className="size-5" />
                    </span>
                    <span className="font-semibold group-hover:text-accent">{c.name}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      <section aria-labelledby="venues-title" className="mt-16 sm:mt-20">
        <h2 id="venues-title" className="text-2xl font-extrabold tracking-tight">
          Địa điểm tổ chức
        </h2>
        <p className="mt-1.5 text-muted">
          {venues.status === 'success' && venues.data.length > 0
            ? `${formatNumber(venues.data.length)} địa điểm ở ${formatNumber(cityCount ?? 0)} thành phố.`
            : 'Nơi các sự kiện diễn ra.'}
        </p>

        <div className="mt-6">
          {venues.status === 'loading' && (
            <div className="space-y-px overflow-hidden rounded-2xl ring-1 ring-line">
              {Array.from({ length: 3 }, (_, i) => (
                <Skeleton key={i} className="h-[4.75rem] rounded-none" />
              ))}
            </div>
          )}
          {venues.status === 'error' && <ErrorBox error={venues.error} onRetry={venues.reload} />}
          {venues.status === 'success' &&
            (venues.data.length === 0 ? (
              <p className="rounded-2xl border-2 border-dashed border-line px-6 py-10 text-center text-muted">
                Chưa có địa điểm nào. Quản trị viên thêm địa điểm trong trang quản trị.
              </p>
            ) : (
              <ul className="divide-y divide-line overflow-hidden rounded-2xl bg-surface ring-1 ring-line">
                {venues.data.map((v) => (
                  <VenueRow key={v.id} venue={v} />
                ))}
              </ul>
            ))}
        </div>
      </section>
    </>
  )
}

function HeroCopy() {
  const { status } = useAuth()

  return (
    <div>
      <h1 className="text-4xl leading-[1.12] font-extrabold tracking-tight text-balance sm:text-5xl lg:text-[3.5rem]">
        Vé cho những đêm đáng nhớ
      </h1>
      <p className="mt-5 max-w-[34rem] text-lg leading-relaxed text-muted">
        Hòa nhạc, lễ hội, kịch, thể thao và hội thảo, tìm và đặt vé ở cùng một nơi.
      </p>
      <div className="mt-8 flex min-h-11 flex-wrap gap-3">
        <Link to="/events" className={buttonClass()}>
          Xem sự kiện
        </Link>
        {status === 'anonymous' && (
          <Link to="/register" className={buttonClass({ variant: 'secondary' })}>
            Tạo tài khoản
          </Link>
        )}
      </div>
    </div>
  )
}

/** Khung tấm vé vàng: phần chính bên trái + cuống (ngày dọc + mã vạch) bên phải. */
function TicketShell({ children, stubDate }: { children: ReactNode; stubDate: string }) {
  return (
    <div className="flex rounded-2xl bg-stub text-on-stub shadow-ticket">
      <div className="min-w-0 flex-1 p-6 sm:p-7">{children}</div>
      <div className="relative flex w-20 shrink-0 flex-col items-center justify-between border-l-2 border-dashed border-on-stub/30 py-6 sm:w-24">
        <span aria-hidden="true" className="absolute -top-3.5 -left-3.5 size-7 rounded-full bg-paper" />
        <span aria-hidden="true" className="absolute -bottom-3.5 -left-3.5 size-7 rounded-full bg-paper" />
        <span className="rotate-180 text-xs font-semibold tabular-nums opacity-75 [writing-mode:vertical-rl]">
          {stubDate}
        </span>
        <Barcode vertical className="w-9 opacity-80" />
      </div>
    </div>
  )
}

/** Tấm vé của sự kiện gần nhất: là vé thật, bấm vào xem chi tiết. */
function FeaturedTicket({ event }: { event: EventSummary }) {
  const when = dateParts(event.startsAt)
  return (
    <Link to={`/events/${event.id}`} aria-label={`Sự kiện gần nhất: ${event.title}`} className="group block rounded-2xl">
      <TicketShell stubDate={`${when.day}/${when.month}/${when.year}`}>
        <div className="flex items-center justify-between">
          <LogoMark className="size-8" />
          <span className="text-sm font-semibold opacity-75">Sự kiện gần nhất</span>
        </div>
        <p className="mt-6 line-clamp-2 text-2xl leading-tight font-extrabold tracking-tight text-balance group-hover:underline sm:text-[1.75rem]">
          {event.title}
        </p>
        <p className="mt-2 line-clamp-1 text-sm font-medium opacity-80">
          {event.venueName}, {event.city}
        </p>
        <dl className="mt-6 grid grid-cols-3 gap-3 border-t-2 border-on-stub/15 pt-5">
          <TicketField label="Ngày">{`${when.day}/${when.month}`}</TicketField>
          <TicketField label="Giờ">{when.time}</TicketField>
          <TicketField label="Giá từ" small>
            {formatPrice(event.minPrice)}
          </TicketField>
        </dl>
      </TicketShell>
    </Link>
  )
}

/** Số liệu trên tấm vé: số đã tải xong, hoặc trạng thái 'loading' / 'error' của useApi. */
type TicketValue = number | 'loading' | 'error'

function ticketValue<T>(state: ApiState<T>, count: (data: T) => number): TicketValue {
  return state.status === 'success' ? count(state.data) : state.status
}

/** Chưa có sự kiện nào (hoặc đang tải): tấm vé hiện số liệu thật về danh mục. */
function StatsTicket({
  loading,
  categoryCount,
  venueCount,
  cityCount,
}: { loading: boolean } & Record<'categoryCount' | 'venueCount' | 'cityCount', TicketValue>) {
  // Ngày in trên vé: tính 1 lần (new Date() trong render là "không thuần").
  const [today] = useState(() => formatDate(new Date()))
  return (
    <TicketShell stubDate={today}>
      <div className="flex items-center justify-between">
        <LogoMark className="size-8" />
        <span className="text-sm font-semibold opacity-75">Vé vào cửa</span>
      </div>
      {loading ? (
        <span className="mt-7 block h-8 w-3/4 animate-pulse rounded bg-on-stub/15 motion-reduce:animate-none" />
      ) : (
        <p className="mt-7 text-2xl leading-tight font-extrabold tracking-tight text-balance sm:text-3xl">
          Mùa diễn sắp mở
        </p>
      )}
      <dl className="mt-7 grid grid-cols-3 gap-3 border-t-2 border-on-stub/15 pt-5">
        <TicketField label="Thể loại">
          <TicketNumber value={categoryCount} />
        </TicketField>
        <TicketField label="Địa điểm">
          <TicketNumber value={venueCount} />
        </TicketField>
        <TicketField label="Thành phố">
          <TicketNumber value={cityCount} />
        </TicketField>
      </dl>
    </TicketShell>
  )
}

function TicketField({ label, small = false, children }: { label: string; small?: boolean; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs font-medium opacity-70">{label}</dt>
      <dd className={`mt-1 font-extrabold tabular-nums ${small ? 'text-base leading-8' : 'text-2xl'}`}>{children}</dd>
    </div>
  )
}

function TicketNumber({ value }: { value: TicketValue }) {
  if (value === 'loading') {
    return <span className="block h-8 w-10 animate-pulse rounded bg-on-stub/15 motion-reduce:animate-none" />
  }
  if (value === 'error') return <span aria-label="Không tải được">–</span>
  return <>{formatNumber(value)}</>
}

function VenueRow({ venue }: { venue: VenueResponse }) {
  return (
    <li className="flex flex-col gap-2 px-5 py-4 sm:flex-row sm:items-center sm:gap-6">
      <div className="min-w-0 flex-1">
        <p className="font-semibold">{venue.name}</p>
        <p className="mt-0.5 flex items-start gap-1.5 text-sm text-muted">
          <IconMapPin className="mt-0.5 size-4 shrink-0" />
          <span>
            {venue.address}, {venue.city}
          </span>
        </p>
      </div>
      <p className="flex items-center gap-1.5 text-sm text-muted sm:justify-end">
        <IconSeat className="size-4 shrink-0" />
        {venue.capacity != null ? (
          <span>
            <span className="font-semibold text-ink tabular-nums">{formatNumber(venue.capacity)}</span> chỗ
          </span>
        ) : (
          'Chưa rõ sức chứa'
        )}
      </p>
    </li>
  )
}

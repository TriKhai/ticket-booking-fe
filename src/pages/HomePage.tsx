import { useState } from 'react'
import { Link } from 'react-router'
import { catalogApi } from '../api/catalog'
import type { VenueResponse } from '../api/types'
import { useAuth } from '../auth/authContext'
import { Barcode } from '../components/Barcode'
import { ErrorBox } from '../components/ErrorBox'
import { CategoryIcon, IconMapPin, IconSeat } from '../components/icons'
import { LogoMark } from '../components/Logo'
import { buttonClass } from '../components/ui/buttonClass'
import { Skeleton } from '../components/ui/Skeleton'
import { formatDate, formatNumber } from '../lib/format'
import { useApi, type ApiState } from '../lib/useApi'

/**
 * Trang chủ. Hiện chỉ gọi 2 API công khai (thể loại, địa điểm); F6 sẽ thêm danh sách sự kiện
 * khi BE có API công khai (Task 2.3).
 */
export function HomePage() {
  const categories = useApi('categories', (signal) => catalogApi.listCategories(signal))
  const venues = useApi('venues', (signal) => catalogApi.listVenues(signal))

  const cityCount = venues.status === 'success' ? new Set(venues.data.map((v) => v.city)).size : null

  return (
    <>
      <section className="grid items-center gap-14 lg:grid-cols-[1.15fr_1fr] lg:gap-16">
        <HeroCopy />
        <HeroTicket
          categoryCount={ticketValue(categories, (data) => data.length)}
          venueCount={ticketValue(venues, (data) => data.length)}
          cityCount={ticketValue(venues, (data) => new Set(data.map((v) => v.city)).size)}
        />
      </section>

      <section aria-labelledby="categories-title" className="mt-20 sm:mt-28">
        <h2 id="categories-title" className="text-2xl font-extrabold tracking-tight">
          Thể loại
        </h2>
        <p className="mt-1.5 text-muted">Mỗi sự kiện thuộc một đến ba thể loại dưới đây.</p>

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
                <li key={c.id} className="flex items-center gap-3 rounded-xl bg-surface p-4 ring-1 ring-line">
                  <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-accent-soft text-accent">
                    <CategoryIcon code={c.code} className="size-5" />
                  </span>
                  <span className="font-semibold">{c.name}</span>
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
  const { status, user } = useAuth()
  const givenName = user?.fullName.trim().split(/\s+/).at(-1)

  return (
    <div>
      <h1 className="text-4xl leading-[1.12] font-extrabold tracking-tight text-balance sm:text-5xl lg:text-[3.5rem]">
        Vé cho những đêm đáng nhớ
      </h1>
      <p className="mt-5 max-w-[34rem] text-lg leading-relaxed text-muted">
        Hòa nhạc, lễ hội, kịch, thể thao và hội thảo, đặt vé ở cùng một nơi. Danh sách sự kiện sắp mở bán.
      </p>

      <div className="mt-8 min-h-11">
        {status === 'anonymous' && (
          <div className="flex flex-wrap gap-3">
            <Link to="/register" className={buttonClass()}>
              Tạo tài khoản
            </Link>
            <Link to="/login" className={buttonClass({ variant: 'secondary' })}>
              Đăng nhập
            </Link>
          </div>
        )}
        {status === 'authenticated' && (
          <p className="max-w-[34rem] rounded-xl bg-surface px-4 py-3 ring-1 ring-line">
            Chào {givenName}. Sự kiện sẽ hiện ở đây ngay khi mở bán.
          </p>
        )}
      </div>
    </div>
  )
}

/** Số liệu trên tấm vé: số đã tải xong, hoặc trạng thái 'loading' / 'error' của useApi. */
type TicketValue = number | 'loading' | 'error'

function ticketValue<T>(state: ApiState<T>, count: (data: T) => number): TicketValue {
  return state.status === 'success' ? count(state.data) : state.status
}

/**
 * Tấm vé vàng ở banner: điểm nhấn thị giác duy nhất của trang (và là chỗ duy nhất có chuyển động khi tải trang).
 * Số liệu trên vé là dữ liệu thật từ BE, không phải hình minh hoạ.
 */
function HeroTicket({ categoryCount, venueCount, cityCount }: Record<'categoryCount' | 'venueCount' | 'cityCount', TicketValue>) {
  // Ngày in trên vé: tính 1 lần lúc vé hiện ra. Gọi new Date() thẳng trong render là "không thuần"
  // (mỗi lần render một kết quả khác), nên đặt trong hàm khởi tạo của useState.
  const [today] = useState(() => formatDate(new Date()))

  return (
    <div className="mx-auto w-full max-w-md -rotate-3 animate-ticket-in px-2 motion-reduce:animate-none sm:px-0">
      <div className="flex rounded-2xl bg-stub text-on-stub shadow-ticket">
        <div className="min-w-0 flex-1 p-6 sm:p-7">
          <div className="flex items-center justify-between">
            <LogoMark className="size-8" />
            <span className="text-sm font-semibold opacity-75">Vé vào cửa</span>
          </div>
          <p className="mt-7 text-2xl leading-tight font-extrabold tracking-tight text-balance sm:text-3xl">Mùa diễn sắp mở</p>
          <dl className="mt-7 grid grid-cols-3 gap-3 border-t-2 border-on-stub/15 pt-5">
            <TicketField label="Thể loại" value={categoryCount} />
            <TicketField label="Địa điểm" value={venueCount} />
            <TicketField label="Thành phố" value={cityCount} />
          </dl>
        </div>

        <div className="relative flex w-20 shrink-0 flex-col items-center justify-between border-l-2 border-dashed border-on-stub/30 py-6 sm:w-24">
          <span aria-hidden="true" className="absolute -top-3.5 -left-3.5 size-7 rounded-full bg-paper" />
          <span aria-hidden="true" className="absolute -bottom-3.5 -left-3.5 size-7 rounded-full bg-paper" />
          <span className="rotate-180 text-xs font-semibold tabular-nums opacity-75 [writing-mode:vertical-rl]">
            {today}
          </span>
          <Barcode vertical className="w-9 opacity-80" />
        </div>
      </div>
    </div>
  )
}

function TicketField({ label, value }: { label: string; value: TicketValue }) {
  return (
    <div>
      <dt className="text-xs font-medium opacity-70">{label}</dt>
      <dd className="mt-1 text-2xl font-extrabold tabular-nums">
        {value === 'loading' && (
          <span className="block h-8 w-10 animate-pulse rounded bg-on-stub/15 motion-reduce:animate-none" />
        )}
        {value === 'error' && <span aria-label="Không tải được">–</span>}
        {typeof value === 'number' && formatNumber(value)}
      </dd>
    </div>
  )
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

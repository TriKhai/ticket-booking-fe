import { useState, type FormEvent } from 'react'
import { useSearchParams } from 'react-router'
import { catalogApi } from '../api/catalog'
import { eventsApi } from '../api/events'
import { toQuery } from '../api/query'
import type { EventSearchParams } from '../api/types'
import { ErrorBox } from '../components/ErrorBox'
import { EventCard, EventCardSkeleton } from '../components/EventCard'
import { CategoryIcon } from '../components/icons'
import { Pagination } from '../components/Pagination'
import { Button } from '../components/ui/Button'
import { formatMoney, formatNumber } from '../lib/format'
import { useApi } from '../lib/useApi'

const PAGE_SIZE = 12

const SORTS = {
  soon: { label: 'Sắp diễn ra trước', value: 'startsAt,asc' },
  new: { label: 'Mới đăng', value: 'createdAt,desc' },
  az: { label: 'Tên A → Z', value: 'title,asc' },
} as const
type SortKey = keyof typeof SORTS

const PRICE_LIMITS = [200_000, 500_000, 1_000_000, 2_000_000]

/**
 * Bộ lọc nằm trên URL (nguồn sự thật duy nhất), vd /events?q=rock&cat=CONCERT&cat=FESTIVAL&city=Hà+Nội&page=2
 * → F5, nút Back, gửi link cho bạn bè đều giữ nguyên kết quả. `page` trên URL đếm từ 1 cho dễ đọc; gửi BE thì trừ 1.
 */
function readFilters(sp: URLSearchParams) {
  const sort = sp.get('sort')
  return {
    q: sp.get('q') ?? '',
    city: sp.get('city') ?? '',
    categories: sp.getAll('cat'),
    priceTo: Number(sp.get('price')) || undefined,
    onlyAvailable: sp.get('avail') === '1',
    sort: (sort && sort in SORTS ? sort : 'soon') as SortKey,
    page: Math.max(0, (Number(sp.get('page')) || 1) - 1),
  }
}

export function EventsPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const filters = readFilters(searchParams)
  // Chỉ hiện sự kiện chưa diễn ra. Mốc "bây giờ" chốt 1 lần khi mở trang: nếu tính lại mỗi lần render
  // thì key của useApi đổi liên tục → gọi API không ngừng.
  const [from] = useState(() => new Date().toISOString())

  const params: EventSearchParams = {
    q: filters.q.trim() || undefined,
    city: filters.city || undefined,
    categoryCodes: filters.categories,
    priceTo: filters.priceTo,
    onlyAvailable: filters.onlyAvailable,
    from,
    page: filters.page,
    size: PAGE_SIZE,
    sort: SORTS[filters.sort].value,
  }
  const events = useApi(`events${toQuery(params)}`, (signal) => eventsApi.search(params, signal))
  const categories = useApi('categories', (signal) => catalogApi.listCategories(signal))
  const venues = useApi('venues', (signal) => catalogApi.listAllVenues(signal))
  const cities = venues.status === 'success' ? [...new Set(venues.data.map((v) => v.city))].sort() : []

  /** Đổi bộ lọc = đổi URL. Mọi thay đổi (trừ chuyển trang) đưa về trang 1. */
  function update(change: (sp: URLSearchParams) => void) {
    const next = new URLSearchParams(searchParams)
    change(next)
    next.delete('page')
    setSearchParams(next)
  }
  const setOrDelete = (sp: URLSearchParams, key: string, value: string) =>
    value ? sp.set(key, value) : sp.delete(key)

  function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const q = String(new FormData(event.currentTarget).get('q') ?? '').trim()
    update((sp) => setOrDelete(sp, 'q', q))
  }

  function toggleCategory(code: string) {
    update((sp) => {
      const selected = sp.getAll('cat')
      sp.delete('cat')
      const nextSelected = selected.includes(code) ? selected.filter((c) => c !== code) : [...selected, code]
      nextSelected.forEach((c) => sp.append('cat', c))
    })
  }

  const hasFilters =
    filters.q || filters.city || filters.categories.length > 0 || filters.priceTo || filters.onlyAvailable

  const hrefFor = (page: number) => {
    const sp = new URLSearchParams(searchParams)
    if (page === 0) sp.delete('page')
    else sp.set('page', String(page + 1))
    const text = sp.toString()
    return text ? `/events?${text}` : '/events'
  }

  const selectClass =
    'h-10 rounded-lg border border-line bg-surface px-3 text-sm text-ink outline-none focus:border-accent focus:ring-4 focus:ring-accent/15'

  return (
    <div>
      <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Sự kiện</h1>
      <p className="mt-2 text-muted">Tìm theo tên, lọc theo thể loại, thành phố hoặc mức giá.</p>

      {/* key = q trên URL: đổi URL (vd bấm Xoá bộ lọc) thì ô tìm kiếm hiện lại đúng giá trị mới. */}
      <form key={filters.q} onSubmit={handleSearch} role="search" className="mt-8 flex gap-2">
        <label htmlFor="event-search" className="sr-only">
          Tìm sự kiện
        </label>
        <input
          id="event-search"
          name="q"
          type="search"
          defaultValue={filters.q}
          placeholder="Tên sự kiện, vd: Hòa nhạc mùa đông"
          className="h-11 min-w-0 flex-1 rounded-lg border border-line bg-surface px-3.5 text-[0.9375rem] outline-none placeholder:text-muted/70 focus:border-accent focus:ring-4 focus:ring-accent/15"
        />
        <Button type="submit">Tìm</Button>
      </form>

      <div className="mt-4 flex flex-wrap gap-2" aria-label="Thể loại">
        {categories.status === 'success' &&
          categories.data.map((c) => {
            const active = filters.categories.includes(c.code)
            return (
              <button
                key={c.id}
                type="button"
                aria-pressed={active}
                onClick={() => toggleCategory(c.code)}
                className={`flex h-9 items-center gap-1.5 rounded-full px-3.5 text-sm font-semibold transition-colors ${
                  active ? 'bg-accent text-on-accent' : 'bg-surface text-ink ring-1 ring-line ring-inset hover:bg-sunken'
                }`}
              >
                <CategoryIcon code={c.code} className="size-4" />
                {c.name}
              </button>
            )
          })}
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <select
          aria-label="Thành phố"
          value={filters.city}
          onChange={(e) => update((sp) => setOrDelete(sp, 'city', e.target.value))}
          className={selectClass}
        >
          <option value="">Mọi thành phố</option>
          {cities.map((city) => (
            <option key={city} value={city}>
              {city}
            </option>
          ))}
        </select>
        <select
          aria-label="Mức giá"
          value={filters.priceTo ?? ''}
          onChange={(e) => update((sp) => setOrDelete(sp, 'price', e.target.value))}
          className={selectClass}
        >
          <option value="">Mọi mức giá</option>
          {PRICE_LIMITS.map((limit) => (
            <option key={limit} value={limit}>
              Có vé đến {formatMoney(limit)}
            </option>
          ))}
        </select>
        <select
          aria-label="Sắp xếp"
          value={filters.sort}
          onChange={(e) => update((sp) => setOrDelete(sp, 'sort', e.target.value === 'soon' ? '' : e.target.value))}
          className={selectClass}
        >
          {Object.entries(SORTS).map(([key, s]) => (
            <option key={key} value={key}>
              {s.label}
            </option>
          ))}
        </select>
        <label className="flex h-10 cursor-pointer items-center gap-2 text-sm font-medium">
          <input
            type="checkbox"
            checked={filters.onlyAvailable}
            onChange={(e) => update((sp) => setOrDelete(sp, 'avail', e.target.checked ? '1' : ''))}
            className="size-4 accent-[var(--c-accent)]"
          />
          Chỉ hiện sự kiện còn vé
        </label>
        {hasFilters && (
          <Button variant="ghost" size="sm" onClick={() => setSearchParams({})} className="ml-auto">
            Xoá bộ lọc
          </Button>
        )}
      </div>

      <section aria-live="polite" className="mt-8">
        {events.status === 'loading' && (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }, (_, i) => (
              <EventCardSkeleton key={i} />
            ))}
          </div>
        )}
        {events.status === 'error' && <ErrorBox error={events.error} onRetry={events.reload} />}
        {events.status === 'success' &&
          (events.data.totalElements === 0 ? (
            <div className="rounded-2xl border-2 border-dashed border-line px-6 py-14 text-center">
              <p className="font-semibold">Không có sự kiện nào khớp bộ lọc.</p>
              <p className="mt-1 text-sm text-muted">Thử bỏ bớt điều kiện hoặc tìm bằng từ khác.</p>
              {hasFilters && (
                <Button variant="secondary" size="sm" onClick={() => setSearchParams({})} className="mt-5">
                  Xoá bộ lọc
                </Button>
              )}
            </div>
          ) : (
            <>
              <p className="mb-4 text-sm text-muted">
                {formatNumber(events.data.totalElements)} sự kiện
                {events.data.totalPages > 1 && `, trang ${events.data.page + 1}/${events.data.totalPages}`}
              </p>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {events.data.content.map((e) => (
                  <EventCard key={e.id} event={e} />
                ))}
              </div>
              <div className="mt-10">
                <Pagination page={events.data.page} totalPages={events.data.totalPages} hrefFor={hrefFor} />
              </div>
            </>
          ))}
      </section>
    </div>
  )
}

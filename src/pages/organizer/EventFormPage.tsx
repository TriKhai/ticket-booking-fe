import { useState, type FormEvent, type ReactNode } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { catalogApi } from '../../api/catalog'
import { toApiError, type ApiError } from '../../api/client'
import { organizerApi } from '../../api/organizer'
import type { EventRequest, EventResponse, EventSummary } from '../../api/types'
import type { FieldErrors } from '../../auth/validation'
import { ErrorBox } from '../../components/ErrorBox'
import { EventCard } from '../../components/EventCard'
import { FormField, SelectField, TextAreaField } from '../../components/FormField'
import { Notice } from '../../components/Notice'
import { CategoryIcon, IconPlus, IconX } from '../../components/icons'
import { Button } from '../../components/ui/Button'
import { buttonClass } from '../../components/ui/buttonClass'
import { Skeleton } from '../../components/ui/Skeleton'
import { fromVnInput, toVnInput } from '../../lib/datetime'
import {
  MAX_TICKET_TYPES,
  mapEventFieldErrors,
  validateEvent,
  type EventFormValues,
  type TicketDraft,
} from '../../lib/eventValidation'
import { formatMoney } from '../../lib/format'
import { useApi } from '../../lib/useApi'
import { isEditable } from './eventRules'

/** Trạng thái truyền sang trang chi tiết sau khi lưu, để hiện thông báo thành công. */
export type EventNoticeState = { notice: string }

const newTicket = (): TicketDraft => ({ key: crypto.randomUUID(), name: '', price: '', totalQuantity: '', maxPerOrder: '4' })

/** /organizer/events/new */
export function CreateEventPage() {
  const [initial] = useState<EventFormValues>(() => ({
    title: '',
    description: '',
    venueId: '',
    categoryIds: [],
    startsAt: '',
    saleStartsAt: '',
    saleEndsAt: '',
    ticketTypes: [{ ...newTicket(), name: 'Vé thường' }],
  }))
  return <EventForm mode="create" initial={initial} />
}

/** /organizer/events/:id/edit — sửa thông tin (không sửa hạng vé ở đây: BE bỏ qua ticketTypes khi PUT). */
export function EditEventPage() {
  const { id = '' } = useParams()
  const event = useApi(`organizer-event:${id}`, (signal) => organizerApi.get(id, signal))
  const [now] = useState(() => Date.now())

  if (event.status === 'loading') return <FormSkeleton />
  if (event.status === 'error') return <ErrorBox error={event.error} onRetry={event.reload} />
  if (!isEditable(event.data, now)) {
    return (
      <div className="mx-auto max-w-lg py-10 text-center">
        <h1 className="text-2xl font-extrabold tracking-tight">Sự kiện này không còn sửa được</h1>
        <p className="mt-3 text-muted">
          {event.data.status === 'CANCELLED'
            ? 'Sự kiện đã bị huỷ.'
            : 'Sự kiện đã tới giờ mở bán. Chỉ sửa được khi còn là nháp hoặc trước giờ mở bán.'}
        </p>
        <Link to={`/organizer/events/${id}`} className={`${buttonClass({ variant: 'secondary' })} mt-6`}>
          Về trang sự kiện
        </Link>
      </div>
    )
  }
  // key = version: tải lại bản mới (sau CONCURRENT_MODIFICATION) thì form khởi tạo lại từ dữ liệu mới.
  return <EventForm key={event.data.version} mode="edit" event={event.data} initial={toValues(event.data)} onReload={event.reload} />
}

function toValues(e: EventResponse): EventFormValues {
  return {
    title: e.title,
    description: e.description ?? '',
    venueId: e.venue.id,
    categoryIds: [], // điền sau khi có danh sách thể loại (EventResponse chỉ có mã, form cần id)
    startsAt: toVnInput(e.startsAt),
    saleStartsAt: toVnInput(e.saleStartsAt),
    saleEndsAt: toVnInput(e.saleEndsAt),
    ticketTypes: [],
  }
}

type FormProps =
  | { mode: 'create'; initial: EventFormValues; event?: undefined; onReload?: undefined }
  | { mode: 'edit'; initial: EventFormValues; event: EventResponse; onReload: () => void }

function EventForm({ mode, initial, event, onReload }: FormProps) {
  const navigate = useNavigate()
  const venues = useApi('venues', (signal) => catalogApi.listAllVenues(signal))
  const categories = useApi('categories', (signal) => catalogApi.listCategories(signal))

  const [values, setValues] = useState(initial)
  // Ngày giữ chỗ cho thẻ xem trước khi chưa chọn giờ bắt đầu (chốt 1 lần, render phải thuần).
  const [placeholderStart] = useState(() => new Date(Date.now() + 30 * 86_400_000).toISOString())
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({})
  const [error, setError] = useState<ApiError | null>(null)
  const [submitting, setSubmitting] = useState(false)

  // Sửa: EventResponse có mã thể loại ("CONCERT"), form làm việc với id (1). Đổi mã → id khi danh sách thể loại về.
  // Tính lúc render (không setState trong effect): người dùng chưa chạm vào thể loại thì lấy từ event.
  const [touchedCategories, setTouchedCategories] = useState(mode === 'create')
  const categoryIds =
    touchedCategories || categories.status !== 'success' || !event
      ? values.categoryIds
      : categories.data.filter((c) => event.categories.includes(c.code)).map((c) => c.id)
  // Thể loại của sự kiện mà admin đã ẩn: API công khai không trả nữa nên FE không biết id để gửi lại → lưu sẽ bị bỏ.
  const hiddenCategoryCodes =
    event && categories.status === 'success'
      ? event.categories.filter((code) => !categories.data.some((c) => c.code === code))
      : []

  // Địa điểm đang dùng + địa điểm cũ của sự kiện nếu admin đã ẩn nó (BE cho phép GIỮ nguyên, không cho chọn mới).
  const venueOptions =
    venues.status !== 'success'
      ? []
      : event && !venues.data.some((v) => v.id === event.venue.id)
        ? [...venues.data, event.venue]
        : venues.data

  const set = <K extends keyof EventFormValues>(key: K, value: EventFormValues[K]) =>
    setValues((prev) => ({ ...prev, [key]: value }))

  const setTicket = (index: number, patch: Partial<TicketDraft>) =>
    setValues((prev) => ({ ...prev, ticketTypes: prev.ticketTypes.map((t, i) => (i === index ? { ...t, ...patch } : t)) }))

  function toggleCategory(id: number) {
    setTouchedCategories(true)
    set('categoryIds', categoryIds.includes(id) ? categoryIds.filter((c) => c !== id) : [...categoryIds, id])
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const current = { ...values, categoryIds }
    const errors = validateEvent(current, Date.now(), { withTickets: mode === 'create' })
    setFieldErrors(errors)
    setError(null)
    if (Object.keys(errors).length > 0) {
      // Đưa con trỏ tới ô lỗi đầu tiên, SAU khi React vẽ lại (lúc này aria-invalid mới có trên DOM).
      requestAnimationFrame(() => document.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus())
      return
    }

    const body: EventRequest = {
      title: current.title.trim(),
      description: current.description.trim() || null,
      venueId: current.venueId,
      categoryIds: current.categoryIds,
      startsAt: fromVnInput(current.startsAt)!, // đã kiểm hợp lệ ở validateEvent
      saleStartsAt: fromVnInput(current.saleStartsAt)!,
      saleEndsAt: fromVnInput(current.saleEndsAt)!,
      ...(mode === 'create'
        ? {
            ticketTypes: current.ticketTypes.map((t) => ({
              name: t.name.trim(),
              price: Number(t.price),
              totalQuantity: Number(t.totalQuantity),
              maxPerOrder: Number(t.maxPerOrder),
            })),
          }
        : { version: event.version }),
    }

    setSubmitting(true)
    try {
      const saved = mode === 'create' ? await organizerApi.create(body) : await organizerApi.update(event.id, body)
      const notice = mode === 'create' ? 'Đã tạo sự kiện ở trạng thái nháp. Kiểm tra lại rồi bấm Công bố.' : 'Đã lưu thay đổi.'
      navigate(`/organizer/events/${saved.id}`, { state: { notice } satisfies EventNoticeState })
    } catch (err) {
      const apiError = toApiError(err)
      if (apiError.code === 'VALIDATION_FAILED') setFieldErrors(mapEventFieldErrors(apiError.fieldErrors))
      setError(apiError)
    } finally {
      setSubmitting(false)
    }
  }

  // Thẻ xem trước: đúng component khách sẽ thấy ở trang công khai.
  const venue = venueOptions.find((v) => v.id === values.venueId)
  const prices = values.ticketTypes.filter((t) => t.price !== '').map((t) => Number(t.price)).filter(isPrice)
  const preview: EventSummary = {
    id: 'preview',
    title: values.title.trim() || 'Tên sự kiện',
    venueName: venue?.name ?? 'Địa điểm',
    city: venue?.city ?? 'Thành phố',
    startsAt: fromVnInput(values.startsAt) ?? event?.startsAt ?? placeholderStart,
    minPrice: mode === 'edit' ? minOf(event.ticketTypes.map((t) => t.price)) : minOf(prices),
    onSale: false,
  }

  const title = mode === 'create' ? 'Tạo sự kiện' : 'Sửa sự kiện'
  const backTo = mode === 'create' ? '/organizer/events' : `/organizer/events/${event.id}`

  return (
    <form onSubmit={handleSubmit} noValidate>
      <nav aria-label="Đường dẫn" className="text-sm text-muted">
        <Link to="/organizer/events" className="hover:text-ink hover:underline">
          Sự kiện của tôi
        </Link>
        <span aria-hidden="true" className="mx-2">
          /
        </span>
        <span className="text-ink">{mode === 'create' ? 'Tạo mới' : event.title}</span>
      </nav>
      <h1 className="mt-3 text-3xl font-extrabold tracking-tight sm:text-4xl">{title}</h1>

      {error && <SubmitError error={error} onReload={onReload} />}

      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_20rem]">
        <div className="space-y-6">
          <Section title="Thông tin">
            <div className="space-y-5">
              <FormField
                label="Tên sự kiện"
                value={values.title}
                onChange={(v) => set('title', v)}
                error={fieldErrors.title}
                maxLength={200}
                placeholder="vd: Hòa nhạc mùa đông 2027"
              />
              <TextAreaField
                label="Giới thiệu"
                value={values.description}
                onChange={(v) => set('description', v)}
                error={fieldErrors.description}
                hint={`Không bắt buộc. ${values.description.length}/5000 ký tự.`}
              />
              <SelectField
                label="Địa điểm"
                value={values.venueId}
                onChange={(v) => set('venueId', v)}
                error={fieldErrors.venueId}
                disabled={venues.status !== 'success'}
              >
                <option value="">{venues.status === 'loading' ? 'Đang tải địa điểm...' : 'Chọn địa điểm'}</option>
                {venueOptions.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.name} ({v.city}){v.active ? '' : ' – đã ngừng sử dụng'}
                  </option>
                ))}
              </SelectField>
              <fieldset>
                <legend className="mb-1.5 text-sm font-semibold">Thể loại</legend>
                <div className="flex flex-wrap gap-2">
                  {categories.status === 'success' &&
                    categories.data.map((c) => {
                      const active = categoryIds.includes(c.id)
                      return (
                        <button
                          key={c.id}
                          type="button"
                          aria-pressed={active}
                          disabled={!active && categoryIds.length >= 3}
                          onClick={() => toggleCategory(c.id)}
                          className={`flex h-9 items-center gap-1.5 rounded-full px-3.5 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
                            active ? 'bg-accent text-on-accent' : 'bg-surface text-ink ring-1 ring-line ring-inset hover:bg-sunken'
                          }`}
                        >
                          <CategoryIcon code={c.code} className="size-4" />
                          {c.name}
                        </button>
                      )
                    })}
                </div>
                <p className={`mt-1.5 text-sm ${fieldErrors.categoryIds ? 'text-danger' : 'text-muted'}`}>
                  {fieldErrors.categoryIds ?? `Chọn 1 đến 3 thể loại (đã chọn ${categoryIds.length}).`}
                </p>
                {hiddenCategoryCodes.length > 0 && (
                  <Notice tone="warning" className="mt-3">
                    Sự kiện đang có thể loại đã ngừng sử dụng ({hiddenCategoryCodes.join(', ')}). Lưu thay đổi sẽ bỏ thể loại
                    này khỏi sự kiện.
                  </Notice>
                )}
              </fieldset>
            </div>
          </Section>

          <Section title="Thời gian" description="Giờ Việt Nam (GMT+7). Thứ tự: mở bán, đóng bán, rồi sự kiện bắt đầu.">
            <div className="grid gap-5 sm:grid-cols-3">
              <FormField
                label="Mở bán"
                type="datetime-local"
                value={values.saleStartsAt}
                onChange={(v) => set('saleStartsAt', v)}
                error={fieldErrors.saleStartsAt}
              />
              <FormField
                label="Đóng bán"
                type="datetime-local"
                value={values.saleEndsAt}
                onChange={(v) => set('saleEndsAt', v)}
                error={fieldErrors.saleEndsAt}
              />
              <FormField
                label="Sự kiện bắt đầu"
                type="datetime-local"
                value={values.startsAt}
                onChange={(v) => set('startsAt', v)}
                error={fieldErrors.startsAt}
              />
            </div>
          </Section>

          {mode === 'create' ? (
            <Section
              title="Hạng vé"
              description={`Tối đa ${MAX_TICKET_TYPES} hạng. Cần ít nhất 1 hạng vé để công bố; có thể thêm sau ở trang sự kiện.`}
            >
              <ol className="space-y-4">
                {values.ticketTypes.map((t, i) => (
                  <li key={t.key} className="rounded-xl bg-sunken/50 p-4 ring-1 ring-line">
                    <div className="mb-3 flex items-center justify-between">
                      <p className="text-sm font-semibold text-muted">Hạng vé {i + 1}</p>
                      <button
                        type="button"
                        onClick={() => set('ticketTypes', values.ticketTypes.filter((_, j) => j !== i))}
                        aria-label={`Xoá hạng vé ${i + 1}`}
                        className="grid size-8 place-items-center rounded-lg text-muted hover:bg-sunken hover:text-danger"
                      >
                        <IconX className="size-4" />
                      </button>
                    </div>
                    <TicketFields
                      ticket={t}
                      errors={fieldErrors}
                      prefix={`ticketTypes[${i}]`}
                      onChange={(patch) => setTicket(i, patch)}
                    />
                  </li>
                ))}
              </ol>
              {fieldErrors.ticketTypes && <p className="mt-3 text-sm text-danger">{fieldErrors.ticketTypes}</p>}
              <Button
                variant="secondary"
                size="sm"
                className="mt-4"
                disabled={values.ticketTypes.length >= MAX_TICKET_TYPES}
                onClick={() => set('ticketTypes', [...values.ticketTypes, newTicket()])}
              >
                <IconPlus className="size-4" />
                Thêm hạng vé
              </Button>
            </Section>
          ) : (
            <p className="rounded-xl bg-sunken/60 px-4 py-3 text-sm text-muted">
              Hạng vé được thêm và đổi số lượng ở trang sự kiện, không sửa ở đây.
            </p>
          )}
        </div>

        <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
          <div>
            <p className="mb-2 text-sm font-semibold text-muted">Xem trước trên trang công khai</p>
            {/* inert: thẻ xem trước không bấm / focus được (nó là link thật). */}
            <div inert>
              <EventCard event={preview} />
            </div>
          </div>
          <div className="flex gap-2 lg:flex-col">
            <Button type="submit" loading={submitting} className="flex-1 lg:flex-none">
              {submitting ? 'Đang lưu...' : mode === 'create' ? 'Tạo sự kiện' : 'Lưu thay đổi'}
            </Button>
            <Link to={backTo} className={`${buttonClass({ variant: 'ghost' })} flex-1 lg:flex-none`}>
              Huỷ bỏ
            </Link>
          </div>
        </aside>
      </div>
    </form>
  )
}

const isPrice = (p: number) => Number.isFinite(p) && p >= 0
const minOf = (list: number[]) => (list.length ? Math.min(...list) : null)

/** 4 ô của một hạng vé. Dùng lại ở trang chi tiết (form "Thêm hạng vé"). */
export function TicketFields({
  ticket,
  errors,
  prefix,
  onChange,
}: {
  ticket: Omit<TicketDraft, 'key'>
  errors: FieldErrors
  prefix: string
  onChange: (patch: Partial<TicketDraft>) => void
}) {
  const price = Number(ticket.price)
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-[1.4fr_1fr_1fr_0.8fr]">
      <FormField
        label="Tên hạng"
        value={ticket.name}
        onChange={(name) => onChange({ name })}
        error={errors[`${prefix}.name`]}
        maxLength={100}
        placeholder="vd: Hạng A"
      />
      <FormField
        label="Giá (VND)"
        type="number"
        inputMode="numeric"
        min={0}
        step={1000}
        value={ticket.price}
        onChange={(v) => onChange({ price: v })}
        error={errors[`${prefix}.price`]}
        hint={ticket.price !== '' && isPrice(price) ? (price === 0 ? 'Miễn phí' : formatMoney(price)) : undefined}
      />
      <FormField
        label="Số lượng"
        type="number"
        inputMode="numeric"
        min={1}
        value={ticket.totalQuantity}
        onChange={(v) => onChange({ totalQuantity: v })}
        error={errors[`${prefix}.totalQuantity`]}
      />
      <FormField
        label="Tối đa/đơn"
        type="number"
        inputMode="numeric"
        min={1}
        max={10}
        value={ticket.maxPerOrder}
        onChange={(v) => onChange({ maxPerOrder: v })}
        error={errors[`${prefix}.maxPerOrder`]}
      />
    </div>
  )
}

function Section({ title, description, children }: { title: string; description?: string; children: ReactNode }) {
  return (
    <section className="rounded-2xl bg-surface p-5 ring-1 ring-line sm:p-6">
      <h2 className="text-lg font-extrabold tracking-tight">{title}</h2>
      {description && <p className="mt-1 text-sm text-muted">{description}</p>}
      <div className="mt-5">{children}</div>
    </section>
  )
}

/** Lỗi khi lưu. Sửa trùng lúc với người khác (version cũ) thì cho tải bản mới nhất. */
function SubmitError({ error, onReload }: { error: ApiError; onReload?: () => void }) {
  if (error.code === 'CONCURRENT_MODIFICATION' && onReload) {
    return (
      <Notice
        tone="error"
        className="mt-6"
        title="Chưa lưu được: sự kiện vừa được sửa ở nơi khác (tab khác hoặc người khác)."
        action={
          <Button variant="secondary" size="sm" onClick={onReload}>
            Tải bản mới nhất
          </Button>
        }
      >
        Để không ghi đè lên thay đổi đó, hãy tải bản mới nhất rồi sửa lại. Những gì bạn vừa nhập ở đây sẽ mất.
      </Notice>
    )
  }
  if (error.code === 'VALIDATION_FAILED') {
    return (
      <Notice tone="error" className="mt-6">
        Chưa lưu được: một số ô chưa hợp lệ, xem lỗi màu đỏ bên dưới.
      </Notice>
    )
  }
  return <ErrorBox error={error} className="mt-6" />
}

function FormSkeleton() {
  return (
    <div className="space-y-6" aria-hidden="true">
      <Skeleton className="h-10 w-64" />
      <Skeleton className="h-72 rounded-2xl" />
      <Skeleton className="h-32 rounded-2xl" />
    </div>
  )
}

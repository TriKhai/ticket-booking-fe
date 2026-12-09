import { useState, type FormEvent, type ReactNode } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router'
import { catalogApi } from '../../api/catalog'
import { toApiError, type ApiError } from '../../api/client'
import { organizerApi } from '../../api/organizer'
import type { EventResponse, TicketTypeResponse } from '../../api/types'
import type { FieldErrors } from '../../auth/validation'
import { ConfirmDialog } from '../../components/ConfirmDialog'
import { ErrorBox } from '../../components/ErrorBox'
import { FormField } from '../../components/FormField'
import { Notice } from '../../components/Notice'
import { CategoryIcon, IconExternal, IconPencil, IconPlus, IconScan } from '../../components/icons'
import { StatusBadge } from '../../components/StatusBadge'
import { Button } from '../../components/ui/Button'
import { buttonClass } from '../../components/ui/buttonClass'
import { Skeleton } from '../../components/ui/Skeleton'
import { validateTicket, MAX_TICKET_TYPES, type TicketDraft } from '../../lib/eventValidation'
import { userMessage } from '../../lib/errors'
import { formatDateTime, formatNumber, formatPrice } from '../../lib/format'
import { useApi } from '../../lib/useApi'
import { TicketFields, type EventNoticeState } from './EventFormPage'
import { canCancel, canChangeQuantity, canDeleteDraft, isEditable, publishBlocker, ticketDeleteBlocker } from './eventRules'
import { StaffSection } from './StaffSection'

type Notice = { tone: 'success'; text: string } | { tone: 'error'; error: ApiError }

/** /organizer/events/:id — xem và quản lý một sự kiện của mình (F4). */
export function OrganizerEventPage() {
  const { id = '' } = useParams()
  const location = useLocation()
  const event = useApi(`organizer-event:${id}`, (signal) => organizerApi.get(id, signal))
  const fromForm = (location.state as EventNoticeState | null)?.notice
  const [notice, setNotice] = useState<Notice | null>(fromForm ? { tone: 'success', text: fromForm } : null)

  if (event.status === 'loading') {
    return (
      <div className="space-y-6" aria-hidden="true">
        <Skeleton className="h-10 w-2/3" />
        <Skeleton className="h-40 rounded-2xl" />
        <Skeleton className="h-64 rounded-2xl" />
      </div>
    )
  }
  if (event.status === 'error') {
    if (event.error.code === 'RESOURCE_NOT_FOUND' || event.error.status === 400) {
      return (
        <div className="py-12 text-center">
          <h1 className="text-2xl font-extrabold tracking-tight">Không tìm thấy sự kiện</h1>
          <p className="mt-2 text-muted">Sự kiện không tồn tại hoặc không phải của bạn.</p>
          <Link to="/organizer/events" className={`${buttonClass({ variant: 'secondary' })} mt-6`}>
            Về danh sách
          </Link>
        </div>
      )
    }
    return <ErrorBox error={event.error} onRetry={event.reload} />
  }

  // Mỗi hành động xong: hiện thông báo + tải lại sự kiện (version, trạng thái, số vé mới từ BE).
  const done = (text: string) => {
    setNotice({ tone: 'success', text })
    event.reload()
  }
  const failed = (error: ApiError) => setNotice({ tone: 'error', error })

  return <EventManager event={event.data} notice={notice} onDone={done} onFailed={failed} />
}

type ManagerProps = {
  event: EventResponse
  notice: Notice | null
  onDone: (text: string) => void
  onFailed: (error: ApiError) => void
}

function EventManager({ event, notice, onDone, onFailed }: ManagerProps) {
  // "Bây giờ" chốt lúc trang hiện (render phải thuần). Đủ chính xác cho việc ẩn/hiện nút; BE vẫn kiểm lại.
  const [now] = useState(() => Date.now())
  const navigate = useNavigate()
  const [dialog, setDialog] = useState<'publish' | 'cancel' | 'delete' | null>(null)
  const [busy, setBusy] = useState(false)
  const categories = useApi('categories', (signal) => catalogApi.listCategories(signal))
  const categoryName = (code: string) =>
    (categories.status === 'success' && categories.data.find((c) => c.code === code)?.name) || code

  const editable = isEditable(event, now)
  const blocker = publishBlocker(event, now)

  async function runAction(action: 'publish' | 'cancel' | 'delete') {
    setBusy(true)
    try {
      if (action === 'delete') {
        await organizerApi.deleteDraft(event.id)
        const state: EventNoticeState = { notice: `Đã xoá bản nháp "${event.title}".` }
        navigate('/organizer/events', { replace: true, state })
        return
      }
      if (action === 'publish') await organizerApi.publish(event.id)
      else await organizerApi.cancel(event.id)
      onDone(action === 'publish' ? 'Đã công bố. Sự kiện đã hiện trên trang công khai.' : 'Đã huỷ sự kiện.')
    } catch (err) {
      onFailed(toApiError(err))
    } finally {
      setBusy(false)
      setDialog(null)
    }
  }

  return (
    <div>
      <nav aria-label="Đường dẫn" className="text-sm text-muted">
        <Link to="/organizer/events" className="hover:text-ink hover:underline">
          Sự kiện của tôi
        </Link>
        <span aria-hidden="true" className="mx-2">
          /
        </span>
        <span className="text-ink">{event.title}</span>
      </nav>

      <div className="mt-4 flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <StatusBadge status={event.status} />
          <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-balance sm:text-4xl">{event.title}</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          {event.status === 'PUBLISHED' && (
            <Link to={`/events/${event.id}`} className={buttonClass({ variant: 'ghost', size: 'sm' })}>
              <IconExternal className="size-4" />
              Trang công khai
            </Link>
          )}
          {event.status === 'PUBLISHED' && (
            <Link to={`/checkin/${event.id}`} className={buttonClass({ variant: 'secondary', size: 'sm' })}>
              <IconScan className="size-4" />
              Soát vé
            </Link>
          )}
          {editable && (
            <Link to={`/organizer/events/${event.id}/edit`} className={buttonClass({ variant: 'secondary', size: 'sm' })}>
              <IconPencil className="size-4" />
              Sửa
            </Link>
          )}
          {canDeleteDraft(event) && (
            <Button variant="secondary" size="sm" onClick={() => setDialog('delete')}>
              Xoá nháp
            </Button>
          )}
          {canCancel(event) && !canDeleteDraft(event) && (
            <Button variant="secondary" size="sm" onClick={() => setDialog('cancel')}>
              Huỷ sự kiện
            </Button>
          )}
          {event.status === 'DRAFT' && (
            <Button size="sm" onClick={() => setDialog('publish')} disabled={blocker !== null}>
              Công bố
            </Button>
          )}
        </div>
      </div>
      {event.status === 'DRAFT' && blocker && <p className="mt-3 text-sm text-muted">{blocker}</p>}

      <div aria-live="polite">
        {notice?.tone === 'success' && (
          <Notice tone="success" className="mt-6">
            {notice.text}
          </Notice>
        )}
        {notice?.tone === 'error' && <ErrorBox error={notice.error} className="mt-6" />}
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-[22rem_1fr]">
        <section aria-labelledby="info-title" className="self-start rounded-2xl bg-surface p-5 ring-1 ring-line sm:p-6">
          <h2 id="info-title" className="text-lg font-extrabold tracking-tight">
            Thông tin
          </h2>
          <dl className="mt-4 space-y-4 text-sm">
            <Info label="Địa điểm">
              {event.venue.name}
              <span className="block text-muted">
                {event.venue.address}, {event.venue.city}
              </span>
            </Info>
            <Info label="Sự kiện bắt đầu">{formatDateTime(event.startsAt)}</Info>
            <Info label="Mở bán">{formatDateTime(event.saleStartsAt)}</Info>
            <Info label="Đóng bán">{formatDateTime(event.saleEndsAt)}</Info>
            <Info label="Thể loại">
              <span className="flex flex-wrap gap-1.5">
                {event.categories.map((code) => (
                  <span key={code} className="flex items-center gap-1 rounded-full bg-sunken px-2.5 py-0.5 text-xs font-semibold">
                    <CategoryIcon code={code} className="size-3.5" />
                    {categoryName(code)}
                  </span>
                ))}
              </span>
            </Info>
            <Info label="Giới thiệu">
              {event.description ? (
                <span className="line-clamp-6 whitespace-pre-line">{event.description}</span>
              ) : (
                <span className="text-muted">Chưa có.</span>
              )}
            </Info>
          </dl>
          <p className="mt-5 border-t border-line pt-4 text-xs text-muted">
            {editable
              ? 'Sửa được tới giờ mở bán.'
              : event.status === 'CANCELLED'
                ? 'Sự kiện đã huỷ, không sửa được nữa.'
                : 'Đã tới giờ mở bán, không sửa thông tin được nữa.'}
          </p>
        </section>

        <div className="space-y-6">
          <TicketTypesSection event={event} editable={editable} now={now} onDone={onDone} onFailed={onFailed} />
          <StaffSection event={event} />
        </div>
      </div>

      <ConfirmDialog
        open={dialog === 'publish'}
        title="Công bố sự kiện?"
        confirmLabel="Công bố"
        busy={busy}
        onConfirm={() => void runAction('publish')}
        onClose={() => setDialog(null)}
      >
        Sự kiện sẽ hiện trên trang công khai và mở bán lúc <strong className="text-ink">{formatDateTime(event.saleStartsAt)}</strong>.
        Bạn vẫn sửa được thông tin tới giờ mở bán.
      </ConfirmDialog>
      <ConfirmDialog
        open={dialog === 'cancel'}
        title="Huỷ sự kiện này?"
        confirmLabel="Huỷ sự kiện"
        tone="danger"
        busy={busy}
        onConfirm={() => void runAction('cancel')}
        onClose={() => setDialog(null)}
      >
        Sự kiện sẽ bị gỡ khỏi trang công khai và <strong className="text-ink">không khôi phục lại được</strong>. Các đơn đã thanh toán
        được hoàn tiền, các đơn đang giữ chỗ bị huỷ.
      </ConfirmDialog>
      <ConfirmDialog
        open={dialog === 'delete'}
        title="Xoá bản nháp này?"
        confirmLabel="Xoá nháp"
        tone="danger"
        busy={busy}
        onConfirm={() => void runAction('delete')}
        onClose={() => setDialog(null)}
      >
        Sự kiện <strong className="text-ink">{event.title}</strong> cùng các hạng vé sẽ bị xoá hẳn. Bản nháp chưa ai thấy nên xoá an toàn.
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

type TicketSectionProps = {
  event: EventResponse
  editable: boolean
  now: number
  onDone: (text: string) => void
  onFailed: (error: ApiError) => void
}

function TicketTypesSection({ event, editable, now, onDone, onFailed }: TicketSectionProps) {
  const [adding, setAdding] = useState(false)
  const canAdd = editable && event.ticketTypes.length < MAX_TICKET_TYPES
  const sold = event.ticketTypes.reduce((sum, t) => sum + (t.totalQuantity - t.availableQuantity), 0)
  const total = event.ticketTypes.reduce((sum, t) => sum + t.totalQuantity, 0)

  return (
    <section aria-labelledby="tickets-title" className="overflow-hidden rounded-2xl bg-surface ring-1 ring-line">
      <div className="flex flex-wrap items-center justify-between gap-3 p-5 sm:p-6">
        <div>
          <h2 id="tickets-title" className="text-lg font-extrabold tracking-tight">
            Hạng vé
          </h2>
          <p className="mt-0.5 text-sm text-muted">
            {event.ticketTypes.length === 0
              ? 'Chưa có hạng vé nào.'
              : `${event.ticketTypes.length} hạng, đã bán ${formatNumber(sold)}/${formatNumber(total)} vé.`}
          </p>
        </div>
        {canAdd && !adding && (
          <Button variant="secondary" size="sm" onClick={() => setAdding(true)}>
            <IconPlus className="size-4" />
            Thêm hạng vé
          </Button>
        )}
      </div>

      {adding && (
        <AddTicketForm
          eventId={event.id}
          onCancel={() => setAdding(false)}
          onAdded={(name) => {
            setAdding(false)
            onDone(`Đã thêm hạng vé "${name}".`)
          }}
        />
      )}

      {event.ticketTypes.length > 0 && (
        <ul className="divide-y divide-line border-t border-line">
          {event.ticketTypes.map((t) => (
            <TicketRow
              key={t.id}
              eventId={event.id}
              ticket={t}
              canChange={canChangeQuantity(event)}
              canEdit={editable}
              deleteBlocker={editable ? ticketDeleteBlocker(event, t, now) : null}
              onDone={onDone}
              onFailed={onFailed}
            />
          ))}
        </ul>
      )}
    </section>
  )
}

type TicketRowProps = {
  eventId: string
  ticket: TicketTypeResponse
  /** Đổi số lượng: mọi lúc trừ khi đã huỷ. */
  canChange: boolean
  /** Sửa tên / giá / tối đa mỗi đơn và xoá: chỉ khi sự kiện còn sửa được. */
  canEdit: boolean
  /** Lý do chưa xoá được (nút Xoá bị khoá, lý do hiện khi rê chuột). null = xoá được. */
  deleteBlocker: string | null
  onDone: (text: string) => void
  onFailed: (error: ApiError) => void
}

function TicketRow({ eventId, ticket, canChange, canEdit, deleteBlocker, onDone, onFailed }: TicketRowProps) {
  const [mode, setMode] = useState<'view' | 'quantity' | 'edit'>('view')
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const sold = ticket.totalQuantity - ticket.availableQuantity

  async function remove() {
    setDeleting(true)
    try {
      await organizerApi.deleteTicketType(eventId, ticket.id)
      onDone(`Đã xoá hạng vé "${ticket.name}".`)
    } catch (err) {
      onFailed(toApiError(err)) // vd TICKET_TYPE_IN_USE: vừa có người đặt trong lúc mình xem trang
    } finally {
      setDeleting(false)
      setConfirmDelete(false)
    }
  }

  return (
    <li className="px-5 py-4 sm:px-6">
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
        <div className="min-w-44 flex-1">
          <p className="font-semibold">{ticket.name}</p>
          <p className="text-sm text-muted">Tối đa {ticket.maxPerOrder} vé mỗi đơn</p>
        </div>
        <p className="w-28 font-bold tabular-nums">{formatPrice(ticket.price)}</p>
        <div className="w-40 text-sm">
          <p className="tabular-nums">
            Đã bán <strong>{formatNumber(sold)}</strong>/{formatNumber(ticket.totalQuantity)}
          </p>
          <div aria-hidden="true" className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-sunken">
            <div
              className="h-full rounded-full bg-accent"
              style={{ width: `${ticket.totalQuantity ? Math.round((sold / ticket.totalQuantity) * 100) : 0}%` }}
            />
          </div>
        </div>
        {mode === 'view' && (canEdit || canChange) && (
          <div className="flex flex-wrap gap-1">
            {canEdit && (
              <Button variant="ghost" size="sm" onClick={() => setMode('edit')} aria-label={`Sửa hạng vé ${ticket.name}`}>
                Sửa
              </Button>
            )}
            {canChange && (
              <Button variant="ghost" size="sm" onClick={() => setMode('quantity')}>
                Đổi số lượng
              </Button>
            )}
            {canEdit && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setConfirmDelete(true)}
                disabled={deleteBlocker !== null}
                title={deleteBlocker ?? undefined}
                aria-label={`Xoá hạng vé ${ticket.name}`}
                className="text-danger"
              >
                Xoá
              </Button>
            )}
          </div>
        )}
      </div>

      {mode === 'quantity' && (
        <QuantityForm
          eventId={eventId}
          ticket={ticket}
          onClose={() => setMode('view')}
          onDone={(text) => {
            setMode('view')
            onDone(text)
          }}
        />
      )}
      {mode === 'edit' && (
        <EditTicketForm
          eventId={eventId}
          ticket={ticket}
          onClose={() => setMode('view')}
          onDone={(text) => {
            setMode('view')
            onDone(text)
          }}
        />
      )}

      <ConfirmDialog
        open={confirmDelete}
        title={`Xoá hạng vé "${ticket.name}"?`}
        confirmLabel="Xoá hạng vé"
        tone="danger"
        busy={deleting}
        onConfirm={() => void remove()}
        onClose={() => setConfirmDelete(false)}
      >
        Hạng vé chưa có ai đặt nên xoá được. Xoá rồi thì không khôi phục lại được.
      </ConfirmDialog>
    </li>
  )
}

function QuantityForm({
  eventId,
  ticket,
  onClose,
  onDone,
}: {
  eventId: string
  ticket: TicketTypeResponse
  onClose: () => void
  onDone: (text: string) => void
}) {
  const [delta, setDelta] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const sold = ticket.totalQuantity - ticket.availableQuantity
  const parsed = Number(delta)

  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!/^-?\d+$/.test(delta.trim()) || parsed === 0) return setError('Nhập số nguyên khác 0, vd 50 hoặc -20')
    if (ticket.totalQuantity + parsed < sold) return setError(`Đã bán ${sold} vé, tổng không được thấp hơn số đó`)
    setSaving(true)
    setError(null)
    try {
      await organizerApi.changeQuantity(eventId, ticket.id, { delta: parsed })
      onDone(`Đã ${parsed > 0 ? 'thêm' : 'bớt'} ${formatNumber(Math.abs(parsed))} vé "${ticket.name}".`)
    } catch (err) {
      const apiError = toApiError(err)
      // QUANTITY_BELOW_SOLD: có người vừa mua trong lúc mình nhập → số đã bán trên màn hình đã cũ.
      setError(
        apiError.code === 'QUANTITY_BELOW_SOLD'
          ? 'Không thể giảm xuống dưới số vé đã bán (có thể vừa có người mua). Tải lại trang để xem số mới.'
          : userMessage(apiError),
      )
      setSaving(false)
    }
  }

  return (
    <form onSubmit={save} noValidate className="mt-4 flex flex-wrap items-start gap-3 rounded-xl bg-sunken/50 p-4">
      <FormField
        label="Thêm (+) hoặc bớt (−) bao nhiêu vé"
        type="number"
        inputMode="numeric"
        value={delta}
        onChange={(v) => {
          setDelta(v)
          setError(null) // gõ lại thì bỏ lỗi cũ, hiện gợi ý "Tổng mới"
        }}
        error={error ?? undefined}
        hint={
          /^-?\d+$/.test(delta.trim()) && parsed !== 0
            ? `Tổng mới: ${formatNumber(ticket.totalQuantity + parsed)} vé`
            : `Hiện có ${formatNumber(ticket.totalQuantity)} vé, đã bán ${formatNumber(sold)}.`
        }
        className="min-w-56 flex-1"
        autoFocus
      />
      <div className="flex gap-2 sm:pt-7">
        <Button type="submit" size="sm" loading={saving}>
          Lưu
        </Button>
        <Button variant="ghost" size="sm" onClick={onClose}>
          Thôi
        </Button>
      </div>
    </form>
  )
}

/** Sửa tên / giá / tối đa mỗi đơn (PUT .../ticket-types/{id}). Số lượng đổi ở QuantityForm. */
function EditTicketForm({
  eventId,
  ticket,
  onClose,
  onDone,
}: {
  eventId: string
  ticket: TicketTypeResponse
  onClose: () => void
  onDone: (text: string) => void
}) {
  const [draft, setDraft] = useState({
    name: ticket.name,
    price: String(ticket.price),
    totalQuantity: String(ticket.totalQuantity),
    maxPerOrder: String(ticket.maxPerOrder),
  })
  const [errors, setErrors] = useState<FieldErrors>({})
  const [error, setError] = useState<ApiError | null>(null)
  const [saving, setSaving] = useState(false)

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const found: FieldErrors = {}
    validateTicket({ key: '', ...draft }, 'e', found, { withQuantity: false })
    setErrors(found)
    setError(null)
    if (Object.keys(found).length > 0) return

    setSaving(true)
    try {
      const body = { name: draft.name.trim(), price: Number(draft.price), maxPerOrder: Number(draft.maxPerOrder) }
      await organizerApi.updateTicketType(eventId, ticket.id, body)
      onDone(`Đã lưu hạng vé "${body.name}".`)
    } catch (err) {
      const apiError = toApiError(err)
      if (apiError.code === 'TICKET_TYPE_NAME_DUPLICATED') setErrors({ 'e.name': 'Sự kiện đã có hạng vé tên này' })
      else if (apiError.code === 'VALIDATION_FAILED')
        setErrors(Object.fromEntries(Object.entries(apiError.fieldErrors).map(([k, v]) => [`e.${k}`, v])))
      else setError(apiError)
      setSaving(false)
    }
  }

  return (
    <form onSubmit={submit} noValidate className="mt-4 rounded-xl bg-sunken/50 p-4">
      {error && <ErrorBox error={error} className="mb-4" />}
      <TicketFields
        ticket={draft}
        errors={errors}
        prefix="e"
        withQuantity={false}
        onChange={(patch) => setDraft((d) => ({ ...d, ...patch }))}
      />
      <div className="mt-4 flex gap-2">
        <Button type="submit" size="sm" loading={saving}>
          Lưu hạng vé
        </Button>
        <Button variant="ghost" size="sm" onClick={onClose}>
          Thôi
        </Button>
      </div>
    </form>
  )
}

const emptyTicket: Omit<TicketDraft, 'key'> = { name: '', price: '', totalQuantity: '', maxPerOrder: '4' }

function AddTicketForm({ eventId, onCancel, onAdded }: { eventId: string; onCancel: () => void; onAdded: (name: string) => void }) {
  const [ticket, setTicket] = useState(emptyTicket)
  const [errors, setErrors] = useState<FieldErrors>({})
  const [error, setError] = useState<ApiError | null>(null)
  const [saving, setSaving] = useState(false)

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const found: FieldErrors = {}
    validateTicket({ key: '', ...ticket }, 't', found)
    setErrors(found)
    setError(null)
    if (Object.keys(found).length > 0) return

    setSaving(true)
    try {
      const body = {
        name: ticket.name.trim(),
        price: Number(ticket.price),
        totalQuantity: Number(ticket.totalQuantity),
        maxPerOrder: Number(ticket.maxPerOrder),
      }
      await organizerApi.addTicketType(eventId, body)
      onAdded(body.name)
    } catch (err) {
      const apiError = toApiError(err)
      if (apiError.code === 'TICKET_TYPE_NAME_DUPLICATED') setErrors({ 't.name': 'Sự kiện đã có hạng vé tên này' })
      else if (apiError.code === 'VALIDATION_FAILED')
        setErrors(Object.fromEntries(Object.entries(apiError.fieldErrors).map(([k, v]) => [`t.${k}`, v])))
      else setError(apiError)
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={submit} noValidate className="border-t border-line bg-sunken/40 p-5 sm:p-6">
      <p className="mb-4 font-semibold">Hạng vé mới</p>
      {error && (
        <div className="mb-4">
          <ErrorBox error={error} />
        </div>
      )}
      <TicketFields ticket={ticket} errors={errors} prefix="t" onChange={(patch) => setTicket((t) => ({ ...t, ...patch }))} />
      <div className="mt-4 flex gap-2">
        <Button type="submit" size="sm" loading={saving}>
          Thêm hạng vé
        </Button>
        <Button variant="ghost" size="sm" onClick={onCancel}>
          Thôi
        </Button>
      </div>
    </form>
  )
}

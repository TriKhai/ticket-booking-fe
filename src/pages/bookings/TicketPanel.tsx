import { useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { bookingsApi } from '../../api/bookings'
import { toApiError, type ApiError } from '../../api/client'
import type { PublicEventDetail, TicketTypeResponse } from '../../api/types'
import { loginPath } from '../../auth/access'
import { useAuth } from '../../auth/authContext'
import { ErrorBox } from '../../components/ErrorBox'
import { IconMinus, IconPlus, IconTicket } from '../../components/icons'
import { Notice } from '../../components/Notice'
import { Button } from '../../components/ui/Button'
import { buttonClass } from '../../components/ui/buttonClass'
import { userMessage } from '../../lib/errors'
import { formatDateTime, formatMoney, formatNumber, formatPrice } from '../../lib/format'
import { HOLD_MINUTES, MAX_PER_LINE, MAX_TICKETS_PER_USER, newIdempotencyKey } from './bookingRules'

type Props = {
  event: PublicEventDetail
  /** Tải lại sự kiện (số vé còn lại) sau khi BE báo hết vé / ngừng bán. */
  onStale: () => void
}

/**
 * Khung "Hạng vé" bên phải trang sự kiện: chọn số lượng từng hạng rồi giữ chỗ (F7a).
 * Kiểm tra trên FE (còn vé, maxPerOrder, tổng ≤ 8) chỉ để dễ dùng; BE kiểm lại tất cả.
 */
export function TicketPanel({ event, onStale }: Props) {
  const { status } = useAuth()
  const navigate = useNavigate()
  const [picked, setPicked] = useState<Record<string, number>>({})
  const [busy, setBusy] = useState(false)
  // Lỗi lần giữ chỗ trước. Xoá khi NGƯỜI DÙNG đổi số lượng (không xoá khi số vé còn lại tự cập nhật,
  // vì chính lỗi SOLD_OUT là lý do cập nhật – xoá thì người dùng không biết vì sao lựa chọn bị giảm).
  const [error, setError] = useState<ApiError | null>(null)
  // Key của lần giữ chỗ hiện tại, gắn với lựa chọn. Bấm lại (vd sau lỗi mạng) với CÙNG lựa chọn → dùng lại key,
  // nên nếu lần trước BE đã tạo đơn mà phản hồi bị mất, lần này BE trả lại đúng đơn đó thay vì giữ thêm vé (D20).
  const keyRef = useRef<{ signature: string; key: string } | null>(null)

  // Số vé còn lại có thể giảm sau khi tải lại → kẹp lựa chọn cũ vào giới hạn mới.
  const capOf = (t: TicketTypeResponse) => Math.min(t.availableQuantity, t.maxPerOrder, MAX_PER_LINE)
  const lines = event.ticketTypes
    .map((t) => ({ ticket: t, quantity: Math.min(picked[t.id] ?? 0, capOf(t)) }))
    .filter((l) => l.quantity > 0)
  const totalTickets = lines.reduce((sum, l) => sum + l.quantity, 0)
  const totalAmount = lines.reduce((sum, l) => sum + l.quantity * l.ticket.price, 0)
  const signature = lines.map((l) => `${l.ticket.id}:${l.quantity}`).join(',')

  function change(t: TicketTypeResponse, delta: number) {
    setError(null)
    setPicked((p) => ({ ...p, [t.id]: Math.max(0, Math.min((p[t.id] ?? 0) + delta, capOf(t))) }))
  }

  async function hold() {
    if (keyRef.current?.signature !== signature) keyRef.current = { signature, key: newIdempotencyKey() }
    setBusy(true)
    setError(null)
    try {
      const booking = await bookingsApi.hold(
        { eventId: event.id, items: lines.map((l) => ({ ticketTypeId: l.ticket.id, quantity: l.quantity })) },
        keyRef.current.key,
      )
      keyRef.current = null
      navigate(`/bookings/${booking.id}`, { state: { justHeld: true } })
    } catch (e) {
      const apiError = toApiError(e)
      setError(apiError)
      if (apiError.code === 'SOLD_OUT' || apiError.code === 'EVENT_NOT_ON_SALE') onStale()
      setBusy(false)
    }
  }

  const canBuy = event.onSale && status === 'authenticated'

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
          {event.ticketTypes.map((t) => {
            const quantity = Math.min(picked[t.id] ?? 0, capOf(t))
            return (
              <TicketTypeRow
                key={t.id}
                ticket={t}
                quantity={canBuy ? quantity : null}
                canAdd={quantity < capOf(t) && totalTickets < MAX_TICKETS_PER_USER}
                onChange={(delta) => change(t, delta)}
              />
            )
          })}
        </ul>
      )}

      <div className="border-t border-line bg-sunken/50 p-5">
        {!event.onSale ? (
          <>
            <Button block disabled>
              Giữ chỗ
            </Button>
            <p className="mt-2.5 text-center text-xs text-muted">Chỉ đặt được vé trong thời gian mở bán.</p>
          </>
        ) : status !== 'authenticated' ? (
          <>
            <Link to={loginPath(`/events/${event.id}`)} className={buttonClass({ block: true })}>
              Đăng nhập để đặt vé
            </Link>
            <p className="mt-2.5 text-center text-xs text-muted">Đăng nhập xong bạn sẽ quay lại trang này.</p>
          </>
        ) : (
          <>
            <div aria-live="polite" className="mb-4 flex items-baseline justify-between gap-3">
              <span className="text-sm text-muted">
                {totalTickets === 0 ? 'Chưa chọn vé' : `${formatNumber(totalTickets)} vé`}
              </span>
              <span className="text-xl font-extrabold tabular-nums">{formatMoney(totalAmount)}</span>
            </div>
            {error && <HoldErrorNotice error={error} />}
            <Button block loading={busy} disabled={totalTickets === 0} onClick={() => void hold()}>
              Giữ chỗ
            </Button>
            <p className="mt-2.5 text-center text-xs text-muted">
              Vé được giữ {HOLD_MINUTES} phút để bạn thanh toán. Mỗi người tối đa {MAX_TICKETS_PER_USER} vé cho một sự kiện.
            </p>
          </>
        )}
      </div>
    </div>
  )
}

function HoldErrorNotice({ error }: { error: ApiError }) {
  const message: Record<string, string> = {
    SOLD_OUT: 'Không còn đủ vé cho lựa chọn của bạn. Số vé còn lại vừa được cập nhật, hãy chọn lại.',
    EVENT_NOT_ON_SALE: 'Sự kiện vừa ngừng bán hoặc chưa mở bán.',
  }
  if (error.code === 'QUANTITY_EXCEEDS_LIMIT') {
    return (
      <Notice tone="error" className="mb-4">
        {userMessage(error)}. Các vé bạn đang giữ hoặc đã mua cho sự kiện này cũng được tính.{' '}
        <Link to="/bookings" className="font-semibold underline">
          Xem đơn của tôi
        </Link>
      </Notice>
    )
  }
  if (message[error.code]) {
    return (
      <Notice tone="error" className="mb-4">
        {message[error.code]}
      </Notice>
    )
  }
  return <ErrorBox error={error} className="mb-4" />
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

type RowProps = {
  ticket: TicketTypeResponse
  /** null = không chọn được (chưa đăng nhập / không mở bán) → không hiện nút − +. */
  quantity: number | null
  canAdd: boolean
  onChange: (delta: number) => void
}

function TicketTypeRow({ ticket, quantity, canAdd, onChange }: RowProps) {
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
      <div className="mt-2 flex items-center justify-between gap-3 text-xs text-muted">
        <div>
          <p>
            {soldOut ? (
              <span className="font-semibold text-danger">Hết vé</span>
            ) : (
              <>
                Còn <span className="font-semibold text-ink tabular-nums">{formatNumber(ticket.availableQuantity)}</span>/
                {formatNumber(ticket.totalQuantity)} vé
              </>
            )}
          </p>
          <p className="mt-0.5">Tối đa {ticket.maxPerOrder} vé mỗi đơn</p>
        </div>
        {quantity !== null && !soldOut && (
          <Stepper name={ticket.name} quantity={quantity} canAdd={canAdd} onChange={onChange} />
        )}
      </div>
    </li>
  )
}

function Stepper({ name, quantity, canAdd, onChange }: { name: string; quantity: number; canAdd: boolean; onChange: (delta: number) => void }) {
  const step = 'grid size-9 place-items-center text-ink hover:bg-sunken disabled:cursor-not-allowed disabled:text-muted/50 disabled:hover:bg-transparent'
  return (
    <div role="group" aria-label={`Số vé ${name}`} className="flex shrink-0 items-center overflow-hidden rounded-lg bg-surface ring-1 ring-line">
      <button type="button" className={step} aria-label={`Bớt 1 vé ${name}`} disabled={quantity === 0} onClick={() => onChange(-1)}>
        <IconMinus className="size-4" />
      </button>
      <output aria-live="polite" className="w-8 text-center text-sm font-semibold text-ink tabular-nums">
        {quantity}
      </output>
      <button type="button" className={step} aria-label={`Thêm 1 vé ${name}`} disabled={!canAdd} onClick={() => onChange(1)}>
        <IconPlus className="size-4" />
      </button>
    </div>
  )
}

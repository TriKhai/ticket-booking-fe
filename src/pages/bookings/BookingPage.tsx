import { useState } from 'react'
import { Link, useLocation, useParams } from 'react-router'
import { bookingsApi } from '../../api/bookings'
import { toApiError, type ApiError } from '../../api/client'
import type { BookingResponse, PublicEventDetail } from '../../api/types'
import { BookingStatusBadge } from '../../components/BookingStatusBadge'
import { ConfirmDialog } from '../../components/ConfirmDialog'
import { ErrorBox } from '../../components/ErrorBox'
import { IconClock } from '../../components/icons'
import { Notice } from '../../components/Notice'
import { Button } from '../../components/ui/Button'
import { buttonClass } from '../../components/ui/buttonClass'
import { Skeleton } from '../../components/ui/Skeleton'
import { formatDateTime, formatMoney, formatNumber, formatPrice } from '../../lib/format'
import { useApi } from '../../lib/useApi'
import { useNow } from '../../lib/useNow'
import { countdownSpoken, displayStatus, formatCountdown, remainingMs, shortId } from './bookingRules'
import { fetchEventInfo, UNKNOWN_EVENT } from './eventInfo'
import { usePay, type PayError } from './usePay'
import { ticketsApi } from '../../api/tickets'
import { TicketList } from '../tickets/TicketList'

/** /bookings/:id – một đơn: đếm ngược giữ chỗ, thanh toán VNPay (F7b), danh sách vé, huỷ giữ chỗ (F7a). */
export function BookingPage() {
  const { id = '' } = useParams()
  const booking = useApi(`booking:${id}`, (signal) => bookingsApi.get(id, signal))

  if (booking.status === 'loading') return <PageSkeleton />
  if (booking.status === 'error') {
    // 404: không có hoặc đơn của người khác. 400: id gõ tay sai định dạng.
    if (booking.error.code === 'RESOURCE_NOT_FOUND' || booking.error.status === 400) return <BookingNotFound />
    return <ErrorBox error={booking.error} onRetry={booking.reload} />
  }
  return <BookingView booking={booking.data} onChanged={booking.reload} />
}

type Result = { tone: 'success' | 'error'; text: string } | { tone: 'api'; error: ApiError }

function BookingView({ booking, onChanged }: { booking: BookingResponse; onChanged: () => void }) {
  const location = useLocation()
  const justHeld = (location.state as { justHeld?: boolean } | null)?.justHeld === true
  const event = useApi(`event:${booking.eventId}`, (signal) => fetchEventInfo(booking.eventId, signal))
  const ticking = booking.status === 'HELD'
  const now = useNow(1000, ticking)
  const status = displayStatus(booking, now)
  const [confirming, setConfirming] = useState(false)
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState<Result | null>(null)
  const payment = usePay(booking.id, onChanged)

  const info = event.status === 'success' ? event.data : null

  async function cancel() {
    setBusy(true)
    try {
      await bookingsApi.cancel(booking.id)
      setResult({ tone: 'success', text: 'Đã huỷ giữ chỗ. Vé đã được trả lại cho người khác đặt.' })
    } catch (e) {
      const error = toApiError(e)
      setResult(
        error.code === 'BOOKING_NOT_CANCELLABLE'
          ? { tone: 'error', text: 'Đơn này không còn huỷ được: thời gian giữ chỗ đã hết hoặc đơn đã thay đổi.' }
          : { tone: 'api', error },
      )
    } finally {
      setBusy(false)
      setConfirming(false)
      onChanged()
    }
  }

  return (
    <div className="max-w-3xl">
      <nav aria-label="Đường dẫn" className="text-sm text-muted">
        <Link to="/bookings" className="hover:text-ink hover:underline">
          Đơn của tôi
        </Link>
        <span aria-hidden="true" className="mx-2">
          /
        </span>
        <span className="text-ink">Đơn {shortId(booking.id)}</span>
      </nav>

      <div className="mt-4">
        <BookingStatusBadge status={status} />
        <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-balance sm:text-4xl">
          {event.status === 'loading' ? <Skeleton className="h-10 w-2/3" /> : (info?.title ?? UNKNOWN_EVENT)}
        </h1>
        {info && (
          <p className="mt-2 text-muted">
            {formatDateTime(info.startsAt)} · {info.venue.name}, {info.venue.city}
          </p>
        )}
        {event.status === 'success' && !info && (
          <p className="mt-2 text-muted">Sự kiện có thể đã bị huỷ. Thông tin đơn bên dưới vẫn đúng.</p>
        )}
      </div>

      <div aria-live="polite">
        {result?.tone === 'success' && (
          <Notice tone="success" className="mt-6">
            {result.text}
          </Notice>
        )}
        {result?.tone === 'error' && (
          <Notice tone="error" className="mt-6">
            {result.text}
          </Notice>
        )}
        {result?.tone === 'api' && <ErrorBox error={result.error} className="mt-6" />}
        {payment.error && <PayErrorNotice error={payment.error} />}
        {!result && !payment.error && justHeld && status === 'HELD' && (
          <Notice tone="success" className="mt-6">
            Đã giữ chỗ cho bạn. Hãy thanh toán trước khi hết giờ, quá giờ vé sẽ được trả lại.
          </Notice>
        )}
      </div>

      {status === 'HELD' && (
        <HoldCard
          ms={remainingMs(booking, now)}
          expiresAt={booking.holdExpiresAt}
          paying={payment.busy}
          onPay={() => void payment.pay()}
          onCancel={() => setConfirming(true)}
        />
      )}
      {status === 'PAID' && (
        <>
          <Notice tone="success" className="mt-6">
            Đơn đã thanh toán. Vé điện tử ở bên dưới, đưa mã QR cho nhân viên quét ở cổng.
          </Notice>
          <BookingTickets bookingId={booking.id} />
        </>
      )}
      {status === 'REFUNDED' && (
        <Notice tone="warning" className="mt-6">
          Đơn đã được hoàn tiền, do sự kiện bị huỷ hoặc thanh toán tới sau khi vé đã hết. Tiền về tài khoản theo thời gian xử lý của ngân hàng.
        </Notice>
      )}
      {status === 'EXPIRED' && (
        <Notice tone="warning" className="mt-6">
          Đã hết thời gian giữ chỗ, vé đã được trả lại.{' '}
          {info && (
            <Link to={`/events/${info.id}`} className="font-semibold underline">
              Đặt lại
            </Link>
          )}
        </Notice>
      )}

      <section aria-labelledby="items-title" className="mt-8 overflow-hidden rounded-2xl bg-surface ring-1 ring-line">
        <h2 id="items-title" className="border-b border-line px-5 py-4 text-lg font-extrabold tracking-tight">
          Vé trong đơn
        </h2>
        <ul className="divide-y divide-line">
          {/* Cùng thứ tự với trang sự kiện (giá tăng dần); BE trả theo id hạng vé. */}
          {[...booking.items].sort((x, y) => x.unitPrice - y.unitPrice).map((item) => (
            <li key={item.ticketTypeId} className="flex items-baseline justify-between gap-4 px-5 py-4">
              <div className="min-w-0">
                <p className="font-semibold">{ticketName(info, item.ticketTypeId, event.status === 'loading')}</p>
                <p className="mt-0.5 text-sm text-muted tabular-nums">
                  {formatNumber(item.quantity)} × {formatPrice(item.unitPrice)}
                </p>
              </div>
              <p className="font-semibold tabular-nums">{formatMoney(item.quantity * item.unitPrice)}</p>
            </li>
          ))}
        </ul>
        <div className="flex items-baseline justify-between gap-4 border-t border-line bg-sunken/50 px-5 py-4">
          <span className="text-muted">Tổng cộng</span>
          <span className="text-xl font-extrabold tabular-nums">{formatMoney(booking.totalAmount)}</span>
        </div>
      </section>
      <p className="mt-3 text-sm text-muted">Đặt lúc {formatDateTime(booking.createdAt)}. Giá được chốt tại thời điểm giữ chỗ.</p>

      <ConfirmDialog
        open={confirming}
        title="Huỷ giữ chỗ?"
        confirmLabel="Huỷ giữ chỗ"
        tone="danger"
        busy={busy}
        onConfirm={() => void cancel()}
        onClose={() => setConfirming(false)}
      >
        Vé sẽ được trả lại ngay cho người khác đặt. Muốn mua lại bạn phải đặt đơn mới (nếu còn vé).
      </ConfirmDialog>
    </div>
  )
}

type HoldCardProps = { ms: number; expiresAt: string; paying: boolean; onPay: () => void; onCancel: () => void }

function HoldCard({ ms, expiresAt, paying, onPay, onCancel }: HoldCardProps) {
  const urgent = ms < 60_000
  return (
    <section aria-labelledby="hold-title" className="mt-6 rounded-2xl bg-surface p-5 ring-1 ring-line sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-5">
        <div className="flex items-center gap-4">
          <div className={`grid size-12 place-items-center rounded-xl ${urgent ? 'bg-danger-soft text-danger' : 'bg-warn-soft text-warn'}`}>
            <IconClock className="size-6" />
          </div>
          <div>
            <h2 id="hold-title" className="text-sm text-muted">
              Thời gian giữ chỗ còn lại
            </h2>
            {/* Số chạy từng giây chỉ để nhìn; trình đọc màn hình nghe câu theo phút ở dòng sr-only. */}
            <p aria-hidden="true" className={`text-3xl font-extrabold tabular-nums ${urgent ? 'text-danger' : ''}`}>
              {formatCountdown(ms)}
            </p>
            <p className="sr-only" aria-live="polite">
              {countdownSpoken(ms)}
            </p>
            <p className="text-xs text-muted">Giữ đến {formatDateTime(expiresAt)}</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={onCancel} disabled={paying}>
            Huỷ giữ chỗ
          </Button>
          <Button onClick={onPay} loading={paying}>
            Thanh toán
          </Button>
        </div>
      </div>
      <p className="mt-4 text-sm text-muted">
        Bạn sẽ được chuyển sang trang VNPay. Link thanh toán hết hạn cùng lúc với thời gian giữ chỗ.
      </p>
    </section>
  )
}

/** Vé của đơn: BE chưa có API theo đơn (Cần BE B19) → lấy mọi vé của tôi rồi lọc. */
function BookingTickets({ bookingId }: { bookingId: string }) {
  const tickets = useApi(`booking-tickets:${bookingId}`, async (signal) =>
    (await ticketsApi.mineAll(signal)).filter((t) => t.bookingId === bookingId),
  )
  return (
    <section aria-labelledby="tickets-title" className="mt-6 overflow-hidden rounded-2xl bg-surface ring-1 ring-line">
      <h2 id="tickets-title" className="border-b-2 border-dashed border-line px-5 py-4 text-lg font-extrabold tracking-tight">
        Vé điện tử
      </h2>
      {tickets.status === 'loading' && <Skeleton className="m-5 h-16" />}
      {tickets.status === 'error' && <ErrorBox error={tickets.error} onRetry={tickets.reload} className="m-5" />}
      {tickets.status === 'success' &&
        (tickets.data.length === 0 ? (
          <p className="px-5 py-4 text-sm text-muted">Vé đang được phát hành, tải lại trang sau ít giây.</p>
        ) : (
          <TicketList tickets={tickets.data} />
        ))}
    </section>
  )
}

export function PayErrorNotice({ error }: { error: PayError }) {
  if (error.kind === 'not-payable') {
    return (
      <Notice tone="error" className="mt-6">
        Đơn không còn thanh toán được: thời gian giữ chỗ đã hết hoặc đơn đã thay đổi.
      </Notice>
    )
  }
  return <ErrorBox error={error.error} className="mt-6" />
}

function ticketName(info: PublicEventDetail | null, ticketTypeId: string, loading: boolean) {
  if (loading) return <Skeleton className="h-5 w-32" />
  return info?.ticketTypes.find((t) => t.id === ticketTypeId)?.name ?? 'Hạng vé'
}

function PageSkeleton() {
  return (
    <div className="max-w-3xl space-y-4" aria-hidden="true">
      <Skeleton className="h-4 w-48" />
      <Skeleton className="h-10 w-2/3" />
      <Skeleton className="h-28 rounded-2xl" />
      <Skeleton className="h-48 rounded-2xl" />
    </div>
  )
}

function BookingNotFound() {
  return (
    <div className="flex flex-col items-center py-12 text-center">
      <h1 className="text-3xl font-extrabold tracking-tight">Không tìm thấy đơn</h1>
      <p className="mt-2 max-w-md text-muted">Đơn không tồn tại hoặc không phải của bạn.</p>
      <Link to="/bookings" className={`${buttonClass()} mt-8`}>
        Về đơn của tôi
      </Link>
    </div>
  )
}

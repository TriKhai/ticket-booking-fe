import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { bookingsApi } from '../../api/bookings'
import { paymentsApi } from '../../api/payments'
import type { BookingResponse } from '../../api/types'
import { BookingStatusBadge } from '../../components/BookingStatusBadge'
import { ErrorBox } from '../../components/ErrorBox'
import { Notice } from '../../components/Notice'
import { Button } from '../../components/ui/Button'
import { buttonClass } from '../../components/ui/buttonClass'
import { Skeleton } from '../../components/ui/Skeleton'
import { Spinner } from '../../components/ui/Spinner'
import { formatMoney } from '../../lib/format'
import { useApi } from '../../lib/useApi'
import { useNow } from '../../lib/useNow'
import { PayErrorNotice } from './BookingPage'
import { displayStatus, formatCountdown, remainingMs, shortId } from './bookingRules'
import { fetchEventInfo, UNKNOWN_EVENT } from './eventInfo'
import { CONFIRM_TIMEOUT_MS, POLL_INTERVAL_MS, refToBookingId, vnpayMessage } from './paymentRules'
import { usePay } from './usePay'

/**
 * /payment/return – VNPay đưa trình duyệt về đây kèm ?vnp_...&vnp_SecureHash=... (F7b, D21).
 *
 * Trang này KHÔNG quyết định đơn đã trả tiền hay chưa: BE chỉ đổi đơn thành PAID khi IPN (VNPay gọi thẳng BE) tới,
 * có thể trước hoặc sau lúc khách quay về. Nên trang: (1) nhờ BE kiểm chữ ký để biết VNPay báo gì,
 * (2) hỏi lại trạng thái đơn mỗi 2 giây, tối đa 30 giây, tới khi đơn có kết quả cuối.
 *
 * Query vnp_* được đọc một lần rồi thay bằng ?booking=<id>: URL gọn, F5 vẫn xem được trạng thái đơn.
 */
export function PaymentReturnPage() {
  const [searchParams] = useSearchParams()
  // Đọc một lần lúc vào trang. Sau khi URL bị thay, state vẫn giữ (cùng component, cùng route).
  const [vnpQuery] = useState(() => (searchParams.has('vnp_TxnRef') ? `?${searchParams.toString()}` : ''))
  const bookingParam = searchParams.get('booking')

  if (vnpQuery) return <VerifiedReturn vnpQuery={vnpQuery} />
  if (bookingParam) return <ResultView bookingId={bookingParam} outcome={{ kind: 'unknown' }} />
  return (
    <Shell title="Không có thông tin thanh toán">
      <p className="text-muted">Trang này chỉ mở được khi VNPay chuyển bạn về sau lúc thanh toán.</p>
      <Link to="/bookings" className={`${buttonClass()} mt-6`}>
        Về đơn của tôi
      </Link>
    </Shell>
  )
}

/** Kết quả VNPay báo qua URL (đã được BE kiểm chữ ký). unknown: tải lại trang sau khi URL đã được dọn. */
type Outcome = { kind: 'success' } | { kind: 'failed'; responseCode: string | null } | { kind: 'invalid' } | { kind: 'unknown' }

function VerifiedReturn({ vnpQuery }: { vnpQuery: string }) {
  const navigate = useNavigate()
  const verify = useApi(`vnp-return:${vnpQuery}`, (signal) => paymentsApi.verifyReturn(vnpQuery, signal))
  const bookingId = verify.status === 'success' ? refToBookingId(verify.data.bookingRef) : null

  useEffect(() => {
    if (bookingId) navigate(`/payment/return?booking=${bookingId}`, { replace: true })
  }, [bookingId, navigate])

  if (verify.status === 'loading') return <ResultSkeleton />
  if (verify.status === 'error') return <ErrorBox error={verify.error} onRetry={verify.reload} />
  if (!bookingId) {
    return (
      <Shell title="Không xác minh được kết quả">
        <Notice tone="warning">Đường dẫn trả về từ VNPay không hợp lệ. Hãy xem trạng thái thật trong đơn của bạn.</Notice>
        <Link to="/bookings" className={`${buttonClass()} mt-6`}>
          Về đơn của tôi
        </Link>
      </Shell>
    )
  }
  const { signatureValid, success, responseCode } = verify.data
  const outcome: Outcome = !signatureValid
    ? { kind: 'invalid' }
    : success
      ? { kind: 'success' }
      : { kind: 'failed', responseCode }
  return <ResultView bookingId={bookingId} outcome={outcome} />
}

function ResultView({ bookingId, outcome }: { bookingId: string; outcome: Outcome }) {
  const booking = useApi(`booking:${bookingId}`, (signal) => bookingsApi.get(bookingId, signal))
  const [startedAt, setStartedAt] = useState(() => Date.now())
  const data = booking.status === 'success' ? booking.data : null

  // Còn chờ IPN khi: đơn chưa có kết quả cuối (PAID / REFUNDED) và VNPay không báo thất bại.
  // EXPIRED / CANCELLED vẫn chờ: IPN tới muộn vẫn được BE xử lý (còn vé → PAID, hết vé → REFUNDED).
  const final = data?.status === 'PAID' || data?.status === 'REFUNDED'
  const awaiting = data !== null && !final && outcome.kind !== 'failed'
  const now = useNow(1000, data !== null && (awaiting || data.status === 'HELD'))
  const timedOut = now - startedAt >= CONFIRM_TIMEOUT_MS
  const polling = awaiting && !timedOut

  // Đang chờ → hỏi lại mỗi 2 giây. Effect CHỈ phụ thuộc `polling`: `booking.reload` là hàm mới mỗi lần render,
  // mà trang render lại mỗi giây (đồng hồ) → để nó trong deps thì hẹn giờ bị huỷ trước khi kịp chạy (D21).
  const reloadRef = useRef(booking.reload)
  useEffect(() => {
    reloadRef.current = booking.reload
  })
  useEffect(() => {
    if (!polling) return
    const id = setInterval(() => reloadRef.current(), POLL_INTERVAL_MS)
    return () => clearInterval(id)
  }, [polling])

  if (booking.status === 'loading') return <ResultSkeleton />
  if (booking.status === 'error') {
    if (booking.error.code === 'RESOURCE_NOT_FOUND') {
      return (
        <Shell title="Không tìm thấy đơn">
          <p className="text-muted">Đơn không tồn tại hoặc không phải của tài khoản đang đăng nhập.</p>
          <Link to="/bookings" className={`${buttonClass()} mt-6`}>
            Về đơn của tôi
          </Link>
        </Shell>
      )
    }
    return <ErrorBox error={booking.error} onRetry={booking.reload} />
  }

  const b = booking.data
  const status = displayStatus(b, now)

  return (
    <Shell title={titleOf(b, outcome, polling)}>
      <div aria-live="polite" className="space-y-4">
        {outcome.kind === 'invalid' && (
          <Notice tone="warning">
            Không xác minh được kết quả VNPay gửi về (đường dẫn có thể đã bị sửa). Trạng thái bên dưới là trạng thái thật của đơn.
          </Notice>
        )}
        {b.status === 'PAID' && <Notice tone="success">Đã nhận thanh toán. Cảm ơn bạn!</Notice>}
        {b.status === 'REFUNDED' && (
          <Notice tone="warning">
            VNPay đã trừ tiền nhưng đơn không còn giữ được vé (hết vé trong lúc chờ, hoặc sự kiện bị huỷ), nên đơn được hoàn tiền.
          </Notice>
        )}
        {outcome.kind === 'failed' && !final && (
          <Notice tone="error">
            Thanh toán không thành công. {vnpayMessage(outcome.responseCode)}
            {status === 'HELD' ? ' Vé vẫn đang được giữ, bạn có thể thanh toán lại.' : ' Thời gian giữ chỗ đã hết.'}
          </Notice>
        )}
        {polling && (
          <p className="flex items-center gap-3 rounded-xl bg-sunken px-4 py-3 text-sm">
            <Spinner className="size-5 text-accent motion-reduce:animate-none" />
            Đang chờ VNPay xác nhận thanh toán. Bạn không cần làm gì, trang tự cập nhật.
          </p>
        )}
        {awaiting && timedOut && (
          <Notice
            tone="warning"
            action={
              <Button size="sm" variant="secondary" onClick={() => setStartedAt(Date.now())}>
                Kiểm tra lại
              </Button>
            }
          >
            VNPay chưa gửi xác nhận cho hệ thống. Nếu tài khoản đã bị trừ tiền, đơn sẽ tự cập nhật khi VNPay xác nhận (kể cả khi đã quá giờ
            giữ chỗ). Hãy kiểm tra lại sau ít phút.
          </Notice>
        )}
      </div>

      <BookingCard booking={b} status={status} />

      <div className="mt-6 flex flex-wrap gap-2">
        {outcome.kind === 'failed' && status === 'HELD' && <RetryPay booking={b} onNotPayable={booking.reload} now={now} />}
        <Link to={`/bookings/${b.id}`} className={buttonClass({ variant: outcome.kind === 'failed' && status === 'HELD' ? 'secondary' : 'primary' })}>
          Xem đơn
        </Link>
        <Link to="/events" className={buttonClass({ variant: 'ghost' })}>
          Xem sự kiện khác
        </Link>
      </div>
    </Shell>
  )
}

function titleOf(b: BookingResponse, outcome: Outcome, polling: boolean) {
  if (b.status === 'PAID') return 'Thanh toán thành công'
  if (b.status === 'REFUNDED') return 'Đơn đã được hoàn tiền'
  if (outcome.kind === 'failed') return 'Thanh toán chưa thành công'
  if (polling) return 'Đang xác nhận thanh toán'
  return 'Chưa nhận được xác nhận thanh toán'
}

function RetryPay({ booking, onNotPayable, now }: { booking: BookingResponse; onNotPayable: () => void; now: number }) {
  const payment = usePay(booking.id, onNotPayable)
  return (
    <>
      <Button onClick={() => void payment.pay()} loading={payment.busy}>
        Thanh toán lại (còn {formatCountdown(remainingMs(booking, now))})
      </Button>
      {payment.error && (
        <div className="basis-full">
          <PayErrorNotice error={payment.error} />
        </div>
      )}
    </>
  )
}

function BookingCard({ booking, status }: { booking: BookingResponse; status: BookingResponse['status'] }) {
  const event = useApi(`event:${booking.eventId}`, (signal) => fetchEventInfo(booking.eventId, signal))
  const tickets = booking.items.reduce((sum, i) => sum + i.quantity, 0)
  return (
    <div className="mt-6 rounded-2xl bg-surface p-5 ring-1 ring-line">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          {event.status === 'loading' ? (
            <Skeleton className="h-5 w-48" />
          ) : (
            <p className="font-semibold">{(event.status === 'success' && event.data?.title) || UNKNOWN_EVENT}</p>
          )}
          <p className="mt-0.5 text-sm text-muted">
            Đơn {shortId(booking.id)} · {tickets} vé
          </p>
        </div>
        <BookingStatusBadge status={status} />
      </div>
      <p className="mt-3 text-right text-xl font-extrabold tabular-nums">{formatMoney(booking.totalAmount)}</p>
    </div>
  )
}

function Shell({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="mx-auto max-w-xl py-4">
      <p className="text-sm font-semibold text-muted">Thanh toán qua VNPay</p>
      <h1 className="mt-1 mb-6 text-3xl font-extrabold tracking-tight text-balance">{title}</h1>
      {children}
    </div>
  )
}

function ResultSkeleton() {
  return (
    <div className="mx-auto max-w-xl space-y-4 py-4" aria-hidden="true">
      <Skeleton className="h-4 w-32" />
      <Skeleton className="h-10 w-2/3" />
      <Skeleton className="h-14 rounded-xl" />
      <Skeleton className="h-28 rounded-2xl" />
    </div>
  )
}

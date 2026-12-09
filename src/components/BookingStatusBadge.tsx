import type { BookingStatus } from '../api/types'
import { BOOKING_STATUS_LABEL } from '../lib/labels'

/**
 * Nhãn trạng thái đơn. Luôn có chữ, màu chỉ để nhìn nhanh.
 * Đang giữ: vàng cảnh báo (cần làm tiếp) · Đã thanh toán: xanh lá · Hết hạn / Đã huỷ: xám · Đã hoàn tiền: viền xanh.
 */
const STYLE: Record<BookingStatus, { box: string; dot: string }> = {
  HELD: { box: 'bg-warn-soft text-warn ring-warn-line', dot: 'bg-warn' },
  PAID: { box: 'bg-success-soft text-success ring-success-line', dot: 'bg-success' },
  EXPIRED: { box: 'bg-sunken text-muted ring-line', dot: 'bg-muted' },
  CANCELLED: { box: 'bg-sunken text-muted ring-line', dot: 'bg-muted' },
  REFUNDED: { box: 'bg-surface text-success ring-success-line', dot: 'bg-success' },
}

export function BookingStatusBadge({ status }: { status: BookingStatus }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ring-1 ring-inset ${STYLE[status].box}`}
    >
      <span aria-hidden="true" className={`size-1.5 rounded-full ${STYLE[status].dot}`} />
      {BOOKING_STATUS_LABEL[status]}
    </span>
  )
}

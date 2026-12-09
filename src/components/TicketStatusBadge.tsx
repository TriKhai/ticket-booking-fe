import type { TicketStatus } from '../api/types'
import { TICKET_STATUS_LABEL } from '../lib/labels'

/** Nhãn trạng thái vé. Chưa sử dụng: màu cuống vé · Đã vào cổng: xanh lá · Đã huỷ: xám. Luôn có chữ. */
const STYLE: Record<TicketStatus, { box: string; dot: string }> = {
  ISSUED: { box: 'bg-stub text-on-stub ring-transparent', dot: 'bg-on-stub' },
  CHECKED_IN: { box: 'bg-success-soft text-success ring-success-line', dot: 'bg-success' },
  VOIDED: { box: 'bg-sunken text-muted ring-line', dot: 'bg-muted' },
}

export function TicketStatusBadge({ status }: { status: TicketStatus }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ring-1 ring-inset ${STYLE[status].box}`}
    >
      <span aria-hidden="true" className={`size-1.5 rounded-full ${STYLE[status].dot}`} />
      {TICKET_STATUS_LABEL[status]}
    </span>
  )
}

import type { EventStatus } from '../api/types'
import { EVENT_STATUS_LABEL } from '../lib/labels'

/**
 * Nhãn trạng thái sự kiện. Màu chỉ để nhìn nhanh; chữ luôn có (không truyền đạt thông tin chỉ bằng màu).
 * Nháp: xám · Đã công bố: vàng cuống vé · Đã huỷ: đỏ.
 */
const STYLE: Record<EventStatus, string> = {
  DRAFT: 'bg-sunken text-muted ring-line',
  PUBLISHED: 'bg-stub text-on-stub ring-transparent',
  CANCELLED: 'bg-danger-soft text-danger ring-danger-line',
}

const DOT: Record<EventStatus, string> = {
  DRAFT: 'bg-muted',
  PUBLISHED: 'bg-on-stub',
  CANCELLED: 'bg-danger',
}

export function StatusBadge({ status }: { status: EventStatus }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ring-1 ring-inset ${STYLE[status]}`}
    >
      <span aria-hidden="true" className={`size-1.5 rounded-full ${DOT[status]}`} />
      {EVENT_STATUS_LABEL[status]}
    </span>
  )
}

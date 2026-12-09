import type { ReactNode } from 'react'
import { IconAlert, IconCheckCircle, IconWarning } from './icons'

/** Quy ước màu thông báo (CLAUDE.md, D14): thành công = xanh lá, thất bại = đỏ, cảnh báo = vàng. */
export type NoticeTone = 'success' | 'error' | 'warning'

const STYLE: Record<NoticeTone, { box: string; icon: string }> = {
  success: { box: 'border-success-line bg-success-soft', icon: 'text-success' },
  error: { box: 'border-danger-line bg-danger-soft', icon: 'text-danger' },
  warning: { box: 'border-warn-line bg-warn-soft', icon: 'text-warn' },
}

const ICON = { success: IconCheckCircle, error: IconAlert, warning: IconWarning }

type Props = {
  tone: NoticeTone
  /** Dòng chính (đậm). Không có thì children là nội dung duy nhất. */
  title?: ReactNode
  children?: ReactNode
  /** Nút đi kèm, vd "Thử lại". */
  action?: ReactNode
  className?: string
}

/**
 * Hộp thông báo dùng chung. Màu chỉ để nhấn mạnh: luôn có icon + chữ, nên người mù màu vẫn phân biệt được.
 * Thất bại dùng role="alert" (đọc ngay), còn lại role="status" (đọc khi rảnh).
 */
export function Notice({ tone, title, children, action, className = '' }: Props) {
  const Icon = ICON[tone]
  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className={`flex gap-3 rounded-xl border p-4 text-sm ${STYLE[tone].box} ${className}`}
    >
      <Icon className={`mt-0.5 size-5 shrink-0 ${STYLE[tone].icon}`} />
      <div className="min-w-0 flex-1">
        {title && <p className="font-semibold text-ink">{title}</p>}
        {children && <div className={title ? 'mt-1 text-muted' : 'text-ink'}>{children}</div>}
        {action && <div className="mt-3">{action}</div>}
      </div>
    </div>
  )
}

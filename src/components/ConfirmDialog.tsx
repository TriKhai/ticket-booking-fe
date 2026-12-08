import { useEffect, useId, useRef, type ReactNode } from 'react'
import { Button } from './ui/Button'

type Props = {
  open: boolean
  title: string
  children: ReactNode
  confirmLabel: string
  /** danger: hành động không hoàn tác được (huỷ sự kiện). */
  tone?: 'primary' | 'danger'
  busy?: boolean
  onConfirm: () => void
  onClose: () => void
}

/**
 * Hộp xác nhận dùng thẻ <dialog> có sẵn của trình duyệt (showModal):
 * tự khoá phần nền, giữ focus bên trong, Esc để đóng, trình đọc màn hình hiểu là hộp thoại.
 * Không cần thư viện modal.
 */
export function ConfirmDialog({ open, title, children, confirmLabel, tone = 'primary', busy = false, onConfirm, onClose }: Props) {
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId() // một trang có thể có nhiều hộp thoại: id phải khác nhau

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onCancel={(e) => {
        if (busy) e.preventDefault() // đang gửi thì không cho Esc đóng giữa chừng
      }}
      aria-labelledby={titleId}
      className="m-auto w-[min(28rem,calc(100%-2rem))] rounded-2xl bg-surface p-0 text-ink shadow-ticket ring-1 ring-line backdrop:bg-scrim backdrop:backdrop-blur-sm"
    >
      <div className="p-6">
        <h2 id={titleId} className="text-xl font-extrabold tracking-tight">
          {title}
        </h2>
        <div className="mt-3 text-muted">{children}</div>
      </div>
      <div className="flex justify-end gap-2 border-t border-line bg-sunken/50 px-6 py-4">
        <Button variant="secondary" onClick={onClose} disabled={busy}>
          Quay lại
        </Button>
        <Button variant={tone} onClick={onConfirm} loading={busy}>
          {confirmLabel}
        </Button>
      </div>
    </dialog>
  )
}

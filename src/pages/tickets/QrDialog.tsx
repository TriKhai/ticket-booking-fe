import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { ticketsApi } from '../../api/tickets'
import type { TicketResponse } from '../../api/types'
import { ErrorBox } from '../../components/ErrorBox'
import { IconCheck, IconCopy } from '../../components/icons'
import { Button } from '../../components/ui/Button'
import { Skeleton } from '../../components/ui/Skeleton'
import { formatDateTime } from '../../lib/format'
import { useApi } from '../../lib/useApi'

/**
 * Hộp hiện mã QR của một vé để đưa nhân viên quét (F8). Mở khi được gắn vào trang, đóng → onClose.
 * Ảnh QR cần token → tải Blob, tạo object URL, thu hồi khi đóng (không thì trình duyệt giữ ảnh trong bộ nhớ tới khi tải lại trang).
 */
export function QrDialog({ ticket, onClose }: { ticket: TicketResponse; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  const qr = useApi(`ticket-qr:${ticket.id}`, (signal) => ticketsApi.qrPng(ticket.id, signal))
  const blob = qr.status === 'success' ? qr.data : null
  const url = useMemo(() => (blob ? URL.createObjectURL(blob) : null), [blob])
  useEffect(() => () => (url ? URL.revokeObjectURL(url) : undefined), [url])

  useEffect(() => {
    ref.current?.showModal()
  }, [])

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      aria-labelledby={titleId}
      className="m-auto w-[min(24rem,calc(100%-2rem))] rounded-2xl bg-surface p-0 text-ink shadow-ticket ring-1 ring-line backdrop:bg-scrim backdrop:backdrop-blur-sm"
    >
      <div className="p-6 text-center">
        <h2 id={titleId} className="text-xl font-extrabold tracking-tight text-balance">
          {ticket.eventTitle}
        </h2>
        <p className="mt-1 text-sm text-muted">
          {ticket.ticketTypeName} · {formatDateTime(ticket.startsAt)}
        </p>
        {/* QR luôn trên nền trắng (kể cả chế độ tối): máy quét cần tương phản đen / trắng. */}
        <div className="mx-auto mt-5 grid size-64 place-items-center rounded-xl bg-white p-2 ring-1 ring-line">
          {qr.status === 'loading' && <Skeleton className="size-full" />}
          {qr.status === 'error' && <ErrorBox error={qr.error} onRetry={qr.reload} />}
          {url && <img src={url} alt={`Mã QR vé ${ticket.ticketTypeName}`} className="size-full [image-rendering:pixelated]" />}
        </div>
        <p className="mt-4 text-sm text-muted">Tăng độ sáng màn hình rồi đưa nhân viên quét. Mỗi vé chỉ vào cổng được một lần.</p>
        <CodeLine code={ticket.code} />
      </div>
      <div className="flex justify-end border-t border-line bg-sunken/50 px-6 py-4">
        <Button variant="secondary" onClick={() => ref.current?.close()}>
          Đóng
        </Button>
      </div>
    </dialog>
  )
}

/** Mã chữ để nhân viên nhập tay khi máy không quét được. */
function CodeLine({ code }: { code: string }) {
  const [copied, setCopied] = useState(false)
  async function copy() {
    try {
      await navigator.clipboard.writeText(code)
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    } catch {
      // Không có quyền clipboard (vd http qua IP LAN): người dùng vẫn bôi đen chép tay được.
    }
  }
  return (
    <div className="mt-4 flex items-center gap-2 rounded-lg bg-sunken px-3 py-2 text-left">
      <code className="min-w-0 flex-1 font-mono text-xs break-all select-all">{code}</code>
      <button
        type="button"
        onClick={() => void copy()}
        aria-label={copied ? 'Đã sao chép mã vé' : 'Sao chép mã vé'}
        className="grid size-8 shrink-0 place-items-center rounded-md text-muted hover:bg-surface hover:text-ink"
      >
        {copied ? <IconCheck className="size-4 text-success" /> : <IconCopy className="size-4" />}
      </button>
    </div>
  )
}

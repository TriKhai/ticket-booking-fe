import { useEffect, useId, useRef, useState } from 'react'
import { Link } from 'react-router'
import type { UserResponse } from '../api/types'
import { ROLE_LABEL } from '../lib/labels'
import { IconCheck, IconChevronDown, IconCopy, IconLogOut, IconQr, IconTicket, IconUser } from './icons'

/** Tên Việt gọi theo chữ cuối: "Nguyễn Văn An" → "A". */
function initialOf(fullName: string) {
  const words = fullName.trim().split(/\s+/)
  return (words[words.length - 1]?.[0] ?? '?').toUpperCase()
}

type Props = { user: UserResponse; onLogout: () => void }

/**
 * Avatar chữ cái + bảng thông tin tài khoản thả xuống.
 * Đóng khi: bấm ra ngoài, bấm Esc (trả focus về nút), hoặc bấm Đăng xuất.
 * Dạng "disclosure" (aria-expanded + aria-controls), không phải role="menu", vì bên trong chỉ có 1 nút.
 */
export function UserMenu({ user, onLogout }: Props) {
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const panelId = useId()

  useEffect(() => {
    if (!open) return
    const onPointerDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false)
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false)
        buttonRef.current?.focus()
      }
    }
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  return (
    <div ref={rootRef} className="relative">
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={`Tài khoản: ${user.fullName}`}
        className="flex items-center gap-2 rounded-full py-1 pr-2 pl-1 transition-colors hover:bg-sunken"
      >
        <span className="grid size-8 place-items-center rounded-full bg-accent text-sm font-bold text-on-accent">
          {initialOf(user.fullName)}
        </span>
        <span className="hidden max-w-40 truncate text-sm font-medium sm:block">{user.fullName}</span>
        <IconChevronDown className={`size-4 text-muted transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div
          id={panelId}
          className="absolute right-0 z-40 mt-2 w-72 overflow-hidden rounded-xl bg-surface shadow-card ring-1 ring-line"
        >
          <div className="px-4 py-4">
            <p className="truncate font-semibold">{user.fullName}</p>
            <p className="truncate text-sm text-muted">{user.email}</p>
            <span className="mt-3 inline-block rounded-full bg-accent-soft px-2.5 py-0.5 text-xs font-semibold text-accent">
              {ROLE_LABEL[user.role]}
            </span>
          </div>
          <CopyId id={user.id} />
          <div className="border-t border-line p-1.5">
            <Link
              to="/account"
              onClick={() => setOpen(false)}
              className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm text-ink hover:bg-sunken"
            >
              <IconUser className="size-4 text-muted" />
              Tài khoản
            </Link>
            <Link
              to="/bookings"
              onClick={() => setOpen(false)}
              className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm text-ink hover:bg-sunken"
            >
              <IconTicket className="size-4 text-muted" />
              Đơn của tôi
            </Link>
            <Link
              to="/tickets"
              onClick={() => setOpen(false)}
              className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm text-ink hover:bg-sunken"
            >
              <IconQr className="size-4 text-muted" />
              Vé của tôi
            </Link>
            <button
              type="button"
              onClick={() => {
                setOpen(false)
                onLogout()
              }}
              className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm text-ink hover:bg-sunken"
            >
              <IconLogOut className="size-4 text-muted" />
              Đăng xuất
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

/**
 * Mã tài khoản + nút sao chép (F5). Từ F13 admin tìm được người dùng theo email, nhưng mã vẫn hữu ích
 * khi báo lỗi / nhờ hỗ trợ (không trùng, không đổi).
 */
function CopyId({ id }: { id: string }) {
  const [copied, setCopied] = useState(false)
  async function copy() {
    try {
      await navigator.clipboard.writeText(id)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // Trình duyệt chặn clipboard (http không phải localhost...): mã vẫn hiện để người dùng tự chọn và chép.
    }
  }
  return (
    <div className="border-t border-line px-4 py-3">
      <p className="text-xs text-muted">Mã tài khoản</p>
      <div className="mt-1 flex items-center gap-2">
        <code className="min-w-0 flex-1 text-xs break-all select-all">{id}</code>
        <button
          type="button"
          onClick={() => void copy()}
          aria-label={copied ? 'Đã sao chép mã tài khoản' : 'Sao chép mã tài khoản'}
          className="grid size-7 shrink-0 place-items-center rounded-md text-muted hover:bg-sunken hover:text-ink"
        >
          {copied ? <IconCheck className="size-4 text-success" /> : <IconCopy className="size-4" />}
        </button>
      </div>
    </div>
  )
}

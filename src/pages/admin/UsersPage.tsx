import { useState } from 'react'
import { adminApi } from '../../api/admin'
import { toApiError, type ApiError } from '../../api/client'
import type { AdminUserResponse, Role } from '../../api/types'
import { ConfirmDialog } from '../../components/ConfirmDialog'
import { ErrorBox } from '../../components/ErrorBox'
import { FilterChips } from '../../components/FilterChips'
import { IconLock, IconUnlock } from '../../components/icons'
import { Notice } from '../../components/Notice'
import { Pagination } from '../../components/Pagination'
import { SearchBox } from '../../components/SearchBox'
import { Button } from '../../components/ui/Button'
import { fieldClass } from '../../components/ui/fieldClass'
import { Skeleton } from '../../components/ui/Skeleton'
import { formatDate, formatNumber } from '../../lib/format'
import { ROLE_LABEL } from '../../lib/labels'
import { useApi } from '../../lib/useApi'
import { useUrlFilters } from '../../lib/useUrlFilters'

const PAGE_SIZE = 20
const ROLES: Role[] = ['CUSTOMER', 'ORGANIZER', 'STAFF', 'ADMIN']
/** Vai trò cấp được qua API. ADMIN không có: BE từ chối (ROLE_NOT_ASSIGNABLE). */
const ASSIGNABLE: Role[] = ['CUSTOMER', 'ORGANIZER', 'STAFF']

const ROLE_OPTIONS = [{ value: '' as const, label: 'Mọi vai trò' }, ...ROLES.map((r) => ({ value: r, label: ROLE_LABEL[r] }))]
const STATE_OPTIONS = [
  { value: '' as const, label: 'Mọi trạng thái' },
  { value: 'true' as const, label: 'Đang hoạt động' },
  { value: 'false' as const, label: 'Đã khoá' },
]

/** Điều người dùng đang muốn làm, chờ xác nhận trong hộp thoại. */
type Pending = { user: AdminUserResponse } & ({ kind: 'role'; role: Role } | { kind: 'lock' } | { kind: 'unlock' })

/** /admin/users (F13): tìm, lọc theo vai trò / trạng thái, đổi vai trò, khoá / mở khoá. Bộ lọc nằm trên URL. */
export function UsersPage() {
  const filters = useUrlFilters('/admin/users')
  const q = filters.get('q')
  const role = ROLES.find((r) => r === filters.get('role'))
  const enabledParam = filters.get('enabled')
  const enabled = enabledParam === 'true' ? true : enabledParam === 'false' ? false : undefined
  const filtered = q !== '' || role !== undefined || enabled !== undefined

  const users = useApi(`admin-users?${filters.key}`, (signal) =>
    adminApi.searchUsers({ q: q || undefined, role, enabled, page: filters.page, size: PAGE_SIZE }, signal),
  )
  const [pending, setPending] = useState<Pending | null>(null)
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState<{ tone: 'success'; text: string } | { tone: 'error'; error: ApiError } | null>(null)

  function setFilter(changes: Record<string, string>) {
    filters.set(changes)
    setResult(null)
  }

  async function confirm() {
    if (!pending) return
    const { user } = pending
    setBusy(true)
    try {
      if (pending.kind === 'role') {
        await adminApi.changeRole(user.id, { role: pending.role })
        setResult({ tone: 'success', text: `Đã đổi ${user.fullName} thành ${ROLE_LABEL[pending.role]}.` })
      } else {
        const locking = pending.kind === 'lock'
        await adminApi.setEnabled(user.id, { enabled: !locking })
        setResult({ tone: 'success', text: locking ? `Đã khoá tài khoản ${user.email}.` : `Đã mở khoá tài khoản ${user.email}.` })
      }
      users.reload()
    } catch (err) {
      setResult({ tone: 'error', error: toApiError(err) })
    } finally {
      setBusy(false)
      setPending(null)
    }
  }

  return (
    <div>
      <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Người dùng</h1>
      <p className="mt-2 text-muted">
        {users.status === 'success'
          ? filtered
            ? `${formatNumber(users.data.totalElements)} tài khoản khớp bộ lọc.`
            : `${formatNumber(users.data.totalElements)} tài khoản.`
          : 'Mọi tài khoản trong hệ thống.'}{' '}
        Đổi vai trò hoặc khoá có hiệu lực ngay ở thao tác tiếp theo của người đó.
      </p>

      <div aria-live="polite">
        {result?.tone === 'success' && (
          <Notice tone="success" className="mt-6">
            {result.text}
          </Notice>
        )}
        {result?.tone === 'error' && <ErrorBox error={result.error} className="mt-6" />}
      </div>

      <div className="mt-8 space-y-4">
        <SearchBox label="Tìm người dùng" value={q} placeholder="Tìm theo email hoặc họ tên" onSearch={(v) => setFilter({ q: v })} className="lg:w-96" />
        <div className="flex flex-wrap gap-x-6 gap-y-3">
          <FilterChips label="Vai trò" options={ROLE_OPTIONS} value={role ?? ''} onChange={(v) => setFilter({ role: v })} />
          <FilterChips label="Trạng thái" options={STATE_OPTIONS} value={enabledParam === 'true' || enabledParam === 'false' ? enabledParam : ''} onChange={(v) => setFilter({ enabled: v })} />
        </div>
      </div>

      <div className="mt-6">
        {users.status === 'loading' && <ListSkeleton />}
        {users.status === 'error' && <ErrorBox error={users.error} onRetry={users.reload} />}
        {users.status === 'success' &&
          (users.data.totalElements === 0 ? (
            <div className="rounded-2xl border-2 border-dashed border-line px-6 py-14 text-center">
              <p className="font-semibold">Không có tài khoản nào khớp bộ lọc.</p>
              <Button variant="secondary" size="sm" className="mt-5" onClick={filters.clear}>
                Xoá bộ lọc
              </Button>
            </div>
          ) : (
            <>
              <ul className="divide-y divide-line overflow-hidden rounded-2xl bg-surface ring-1 ring-line">
                {users.data.content.map((u) => (
                  <UserRow key={u.id} user={u} onAction={(p) => { setResult(null); setPending(p) }} />
                ))}
              </ul>
              <div className="mt-8">
                <Pagination page={users.data.page} totalPages={users.data.totalPages} hrefFor={filters.hrefFor} />
              </div>
            </>
          ))}
      </div>

      <ConfirmDialog
        open={pending !== null}
        title={
          pending?.kind === 'role'
            ? 'Đổi vai trò?'
            : pending?.kind === 'lock'
              ? 'Khoá tài khoản này?'
              : 'Mở khoá tài khoản này?'
        }
        confirmLabel={pending?.kind === 'role' ? 'Đổi vai trò' : pending?.kind === 'lock' ? 'Khoá tài khoản' : 'Mở khoá'}
        tone={pending?.kind === 'lock' ? 'danger' : 'primary'}
        busy={busy}
        onConfirm={() => void confirm()}
        onClose={() => setPending(null)}
      >
        {pending && <PendingText pending={pending} />}
      </ConfirmDialog>
    </div>
  )
}

function PendingText({ pending }: { pending: Pending }) {
  const who = <strong className="text-ink">{pending.user.fullName}</strong>
  if (pending.kind === 'role') {
    const downgrade = pending.user.role === 'ORGANIZER' || pending.user.role === 'STAFF'
    return (
      <>
        {who} ({pending.user.email}) sẽ từ <strong className="text-ink">{ROLE_LABEL[pending.user.role]}</strong> thành{' '}
        <strong className="text-ink">{ROLE_LABEL[pending.role]}</strong>.
        {downgrade && ' Người này bị đăng xuất và mất các trang của vai trò cũ.'}
      </>
    )
  }
  if (pending.kind === 'lock') {
    return <>{who} ({pending.user.email}) bị đăng xuất ngay trên mọi thiết bị và không đăng nhập được cho tới khi mở khoá.</>
  }
  return <>{who} ({pending.user.email}) đăng nhập lại được như bình thường.</>
}

function UserRow({ user, onAction }: { user: AdminUserResponse; onAction: (p: Pending) => void }) {
  const isAdmin = user.role === 'ADMIN'

  return (
    <li className={`grid gap-3 px-4 py-4 sm:px-6 md:grid-cols-[1fr_11rem_8.5rem_7rem] md:items-center ${user.enabled ? '' : 'bg-sunken/40'}`}>
      <div className="min-w-0">
        <p className="truncate font-semibold">{user.fullName}</p>
        <p className="truncate text-sm text-muted">{user.email}</p>
        <p className="text-xs text-muted">Tạo ngày {formatDate(user.createdAt)}</p>
      </div>

      <div>
        {isAdmin ? (
          <p className="text-sm font-semibold">
            {ROLE_LABEL.ADMIN}
            <span className="block text-xs font-normal text-muted">Không đổi được ở đây</span>
          </p>
        ) : (
          <select
            value={user.role}
            onChange={(e) => onAction({ kind: 'role', user, role: e.target.value as Role })}
            aria-label={`Vai trò của ${user.fullName}`}
            className={`h-9 w-44 text-sm ${fieldClass()}`}
          >
            {ASSIGNABLE.map((r) => (
              <option key={r} value={r}>
                {ROLE_LABEL[r]}
              </option>
            ))}
          </select>
        )}
      </div>

      <div>
        <UserStateBadge enabled={user.enabled} />
      </div>

      <div className="md:text-right">
        {!isAdmin &&
          (user.enabled ? (
            <Button variant="ghost" size="sm" onClick={() => onAction({ kind: 'lock', user })} aria-label={`Khoá ${user.email}`}>
              <IconLock className="size-4" />
              Khoá
            </Button>
          ) : (
            <Button variant="secondary" size="sm" onClick={() => onAction({ kind: 'unlock', user })} aria-label={`Mở khoá ${user.email}`}>
              <IconUnlock className="size-4" />
              Mở khoá
            </Button>
          ))}
      </div>
    </li>
  )
}

/** Nhãn trạng thái tài khoản: màu chỉ để nhấn mạnh, luôn có chữ. */
function UserStateBadge({ enabled }: { enabled: boolean }) {
  return enabled ? (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-success-soft px-2.5 py-0.5 text-xs font-semibold text-success ring-1 ring-success-line ring-inset">
      <span aria-hidden="true" className="size-1.5 rounded-full bg-success" />
      Đang hoạt động
    </span>
  ) : (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-danger-soft px-2.5 py-0.5 text-xs font-semibold text-danger ring-1 ring-danger-line ring-inset">
      <IconLock className="size-3" />
      Đã khoá
    </span>
  )
}

function ListSkeleton() {
  return (
    <div className="space-y-px overflow-hidden rounded-2xl ring-1 ring-line" aria-hidden="true">
      {Array.from({ length: 6 }, (_, i) => (
        <Skeleton key={i} className="h-20 rounded-none" />
      ))}
    </div>
  )
}

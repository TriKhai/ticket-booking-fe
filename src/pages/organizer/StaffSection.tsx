import { useEffect, useId, useState } from 'react'
import { toApiError, type ApiError } from '../../api/client'
import { organizerApi } from '../../api/organizer'
import type { EventResponse, StaffCandidate, StaffResponse } from '../../api/types'
import { ErrorBox } from '../../components/ErrorBox'
import { Notice } from '../../components/Notice'
import { IconPlus, IconSearch, IconX } from '../../components/icons'
import { Button } from '../../components/ui/Button'
import { fieldClass } from '../../components/ui/fieldClass'
import { Skeleton } from '../../components/ui/Skeleton'
import { formatDateTime } from '../../lib/format'
import { useApi } from '../../lib/useApi'
import { canAssignStaff } from './eventRules'

/** Tối đa người mỗi sự kiện (StaffAssignmentRequest @Size(max = 50)). */
const MAX_STAFF = 50

type Result = { tone: 'success'; text: string } | { tone: 'error'; error: ApiError }

/**
 * Phân công nhân viên (STAFF) cho sự kiện (F11). Nhân viên được phân công thấy sự kiện ở trang của họ
 * (và soát vé khi có Mốc 5). BE nhận danh sách ĐẦY ĐỦ mỗi lần (PUT .../staff), nên thêm / bỏ một người
 * là gửi lại cả danh sách đã sửa.
 */
export function StaffSection({ event }: { event: EventResponse }) {
  const staff = useApi(`organizer-event-staff:${event.id}`, (signal) => organizerApi.listStaff(event.id, signal))
  const [picking, setPicking] = useState(false)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [result, setResult] = useState<Result | null>(null)
  const editable = canAssignStaff(event)

  async function save(userIds: string[], text: string, userId: string) {
    setBusyId(userId)
    setResult(null)
    try {
      await organizerApi.replaceStaff(event.id, userIds)
      setResult({ tone: 'success', text })
      staff.reload()
    } catch (err) {
      setResult({ tone: 'error', error: toApiError(err) }) // vd INVALID_STAFF: người đó vừa bị đổi role / khoá
    } finally {
      setBusyId(null)
    }
  }

  const current = staff.status === 'success' ? staff.data : []
  const ids = current.map((s) => s.userId)

  return (
    <section aria-labelledby="staff-title" className="overflow-hidden rounded-2xl bg-surface ring-1 ring-line">
      <div className="flex flex-wrap items-center justify-between gap-3 p-5 sm:p-6">
        <div>
          <h2 id="staff-title" className="text-lg font-extrabold tracking-tight">
            Nhân viên soát vé
          </h2>
          <p className="mt-0.5 text-sm text-muted">
            {staff.status === 'success' && current.length > 0
              ? `${current.length} người được phân công. Họ thấy sự kiện này ở trang "Sự kiện được giao".`
              : 'Người được phân công sẽ thấy sự kiện này ở trang "Sự kiện được giao".'}
          </p>
        </div>
        {editable && !picking && staff.status === 'success' && current.length < MAX_STAFF && (
          <Button variant="secondary" size="sm" onClick={() => setPicking(true)}>
            <IconPlus className="size-4" />
            Thêm nhân viên
          </Button>
        )}
      </div>

      <div aria-live="polite" className="px-5 sm:px-6">
        {result?.tone === 'success' && (
          <Notice tone="success" className="mb-4">
            {result.text}
          </Notice>
        )}
        {result?.tone === 'error' &&
          (result.error.code === 'INVALID_STAFF' ? (
            <Notice tone="error" className="mb-4" title="Chưa lưu được phân công.">
              Có người trong danh sách không còn là Nhân viên hoặc vừa bị khoá. Bỏ người đó ra rồi thử lại.
            </Notice>
          ) : (
            <ErrorBox error={result.error} className="mb-4" />
          ))}
      </div>

      {picking && (
        <CandidatePicker
          excluded={ids}
          busyId={busyId}
          onPick={(c) => void save([...ids, c.userId], `Đã phân công ${c.fullName}.`, c.userId)}
          onClose={() => setPicking(false)}
        />
      )}

      {staff.status === 'loading' && (
        <div className="space-y-2 border-t border-line p-5 sm:p-6" aria-hidden="true">
          <Skeleton className="h-10" />
          <Skeleton className="h-10" />
        </div>
      )}
      {staff.status === 'error' && (
        <div className="border-t border-line p-5 sm:p-6">
          <ErrorBox error={staff.error} onRetry={staff.reload} />
        </div>
      )}
      {staff.status === 'success' &&
        (current.length === 0 ? (
          <p className="border-t border-line px-5 py-4 text-sm text-muted sm:px-6">
            {editable ? 'Chưa phân công ai.' : 'Sự kiện đã huỷ, không phân công được nữa.'}
          </p>
        ) : (
          <ul className="divide-y divide-line border-t border-line">
            {current.map((s) => (
              <StaffRow
                key={s.userId}
                staff={s}
                busy={busyId === s.userId}
                onRemove={
                  editable
                    ? () => void save(ids.filter((id) => id !== s.userId), `Đã bỏ phân công ${s.fullName}.`, s.userId)
                    : undefined
                }
              />
            ))}
          </ul>
        ))}
    </section>
  )
}

function StaffRow({ staff, busy, onRemove }: { staff: StaffResponse; busy: boolean; onRemove?: () => void }) {
  return (
    <li className="flex items-center gap-3 px-5 py-3 sm:px-6">
      <Avatar name={staff.fullName} />
      <div className="min-w-0 flex-1">
        <p className="truncate font-semibold">{staff.fullName}</p>
        <p className="truncate text-sm text-muted">
          {staff.email}
          <span className="hidden sm:inline">, phân công {formatDateTime(staff.assignedAt)}</span>
        </p>
      </div>
      {onRemove && (
        <Button variant="ghost" size="sm" loading={busy} onClick={onRemove} aria-label={`Bỏ phân công ${staff.fullName}`}>
          Bỏ
        </Button>
      )}
    </li>
  )
}

/**
 * Ô tìm nhân viên: gõ tới đâu tìm tới đó (đợi 300 ms sau phím cuối mới gọi BE).
 * BE chỉ trả STAFF đang hoạt động, tối đa 20 người; người đã được phân công thì ẩn khỏi kết quả.
 */
function CandidatePicker({
  excluded,
  busyId,
  onPick,
  onClose,
}: {
  excluded: string[]
  busyId: string | null
  onPick: (candidate: StaffCandidate) => void
  onClose: () => void
}) {
  const inputId = useId()
  const [query, setQuery] = useState('')
  const [debounced, setDebounced] = useState('')
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(query.trim()), 300)
    return () => clearTimeout(timer)
  }, [query])

  const candidates = useApi(`staff-candidates?q=${debounced}`, (signal) => organizerApi.staffCandidates(debounced, signal))
  const shown = candidates.status === 'success' ? candidates.data.filter((c) => !excluded.includes(c.userId)) : []

  return (
    <div className="border-t border-line bg-sunken/40 p-5 sm:p-6">
      <div className="flex items-center justify-between gap-3">
        <label htmlFor={inputId} className="text-sm font-semibold">
          Tìm nhân viên theo tên hoặc email
        </label>
        <button
          type="button"
          onClick={onClose}
          aria-label="Đóng ô tìm nhân viên"
          className="grid size-8 place-items-center rounded-md text-muted hover:bg-sunken hover:text-ink"
        >
          <IconX className="size-4" />
        </button>
      </div>
      <div className="relative mt-2">
        <IconSearch className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted" />
        <input
          id={inputId}
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="vd: Nguyễn hoặc staff@..."
          autoFocus
          className={`${fieldClass()} h-11 pl-9`}
        />
      </div>

      <div className="mt-3">
        {candidates.status === 'loading' && <Skeleton className="h-24" />}
        {candidates.status === 'error' && <ErrorBox error={candidates.error} onRetry={candidates.reload} />}
        {candidates.status === 'success' &&
          (shown.length === 0 ? (
            <p className="py-3 text-sm text-muted">
              {debounced
                ? `Không có nhân viên nào khớp "${debounced}".`
                : 'Chưa có nhân viên nào để phân công. Nhờ quản trị viên cấp vai trò Nhân viên cho tài khoản cần thêm.'}
            </p>
          ) : (
            <ul className="divide-y divide-line overflow-hidden rounded-xl bg-surface ring-1 ring-line">
              {shown.map((c) => (
                <li key={c.userId} className="flex items-center gap-3 px-4 py-2.5">
                  <Avatar name={c.fullName} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">{c.fullName}</p>
                    <p className="truncate text-sm text-muted">{c.email}</p>
                  </div>
                  <Button
                    variant="secondary"
                    size="sm"
                    loading={busyId === c.userId}
                    disabled={busyId !== null}
                    onClick={() => onPick(c)}
                    aria-label={`Phân công ${c.fullName}`}
                  >
                    Thêm
                  </Button>
                </li>
              ))}
            </ul>
          ))}
      </div>
    </div>
  )
}

function Avatar({ name }: { name: string }) {
  return (
    <span aria-hidden="true" className="grid size-9 shrink-0 place-items-center rounded-full bg-accent-soft text-sm font-bold text-accent">
      {name.trim().charAt(0).toUpperCase() || '?'}
    </span>
  )
}

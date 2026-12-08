import { useState, type FormEvent } from 'react'
import { adminApi } from '../../api/admin'
import { toApiError, type ApiError } from '../../api/client'
import type { Role, UserResponse } from '../../api/types'
import { ErrorBox } from '../../components/ErrorBox'
import { FormField } from '../../components/FormField'
import { Notice } from '../../components/Notice'
import { Button } from '../../components/ui/Button'
import { validateUserId } from '../../lib/adminValidation'
import { formatDateTime } from '../../lib/format'
import { ROLE_LABEL } from '../../lib/labels'

/** Role admin được cấp qua API. ADMIN không có ở đây: BE từ chối (ROLE_NOT_ASSIGNABLE). */
const ASSIGNABLE: { role: Exclude<Role, 'ADMIN'>; description: string }[] = [
  { role: 'CUSTOMER', description: 'Xem và đặt vé.' },
  { role: 'ORGANIZER', description: 'Tạo, công bố và quản lý sự kiện của mình.' },
]

type Changed = UserResponse & { at: number }

/** /admin/users – đổi vai trò user theo mã tài khoản (F5). */
export function UsersPage() {
  const [userId, setUserId] = useState('')
  const [role, setRole] = useState<Exclude<Role, 'ADMIN'>>('ORGANIZER')
  const [idError, setIdError] = useState<string | null>(null)
  const [error, setError] = useState<ApiError | null>(null)
  const [saving, setSaving] = useState(false)
  // Lịch sử trong phiên này (BE chưa có API liệt kê user, nên không xem được danh sách đầy đủ).
  const [history, setHistory] = useState<Changed[]>([])
  // Hiện thông báo thành công cho lần đổi gần nhất, ẩn khi bắt đầu nhập mã mới.
  const [justChanged, setJustChanged] = useState(false)

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const invalid = validateUserId(userId)
    setIdError(invalid)
    setError(null)
    setJustChanged(false)
    if (invalid) return

    setSaving(true)
    try {
      const user = await adminApi.changeRole(userId.trim(), { role })
      setHistory((prev) => [{ ...user, at: Date.now() }, ...prev.filter((u) => u.id !== user.id)])
      setUserId('')
      setJustChanged(true)
    } catch (err) {
      const apiError = toApiError(err)
      if (apiError.code === 'RESOURCE_NOT_FOUND') setIdError('Không có tài khoản nào với mã này')
      else setError(apiError)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="max-w-3xl">
      <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Người dùng</h1>
      <p className="mt-2 text-muted">
        Đổi vai trò một tài khoản, vd cho phép một người tổ chức sự kiện. Quyền mới có hiệu lực ngay ở thao tác tiếp theo của người đó.
      </p>

      <form onSubmit={submit} noValidate className="mt-8 rounded-2xl bg-surface p-5 ring-1 ring-line sm:p-6">
        <h2 className="text-lg font-extrabold tracking-tight">Đổi vai trò</h2>

        {error &&
          (error.code === 'ROLE_NOT_ASSIGNABLE' ? (
            <Notice tone="error" className="mt-4" title={error.message}>
              Vai trò Quản trị viên chỉ đổi được trực tiếp trong cơ sở dữ liệu.
            </Notice>
          ) : (
            <ErrorBox error={error} className="mt-4" />
          ))}
        {!error && history[0] && justChanged && (
          <Notice tone="success" className="mt-4" title={`Đã đổi ${history[0].fullName} thành ${ROLE_LABEL[history[0].role]}.`}>
            Quyền mới có hiệu lực ngay ở thao tác tiếp theo của người này. Bị hạ quyền thì người đó bị đăng xuất.
          </Notice>
        )}

        <div className="mt-5 space-y-5">
          <FormField
            label="Mã tài khoản"
            value={userId}
            onChange={(v) => {
              setUserId(v)
              setIdError(null)
              setJustChanged(false)
            }}
            error={idError ?? undefined}
            hint="Người dùng xem mã ở menu tài khoản (góc trên bên phải) và bấm nút sao chép."
            placeholder="vd 3f2a9c1e-0b4d-4e8a-9f61-2c7d5e8b1a90"
            spellCheck={false}
            autoComplete="off"
            className="[&_input]:font-mono [&_input]:text-sm"
          />

          <fieldset>
            <legend className="mb-1.5 text-sm font-semibold">Vai trò mới</legend>
            <div className="grid gap-3 sm:grid-cols-2">
              {ASSIGNABLE.map((option) => (
                <label
                  key={option.role}
                  className="flex cursor-pointer gap-3 rounded-xl p-4 ring-1 ring-line transition-colors ring-inset hover:bg-sunken/60 has-checked:bg-accent-soft/60 has-checked:ring-2 has-checked:ring-accent has-focus-visible:outline-2 has-focus-visible:outline-accent"
                >
                  <input
                    type="radio"
                    name="role"
                    value={option.role}
                    checked={role === option.role}
                    onChange={() => setRole(option.role)}
                    className="mt-1 size-4 accent-(--c-accent)"
                  />
                  <span>
                    <span className="block font-semibold">{ROLE_LABEL[option.role]}</span>
                    <span className="block text-sm text-muted">{option.description}</span>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
        </div>

        <Button type="submit" loading={saving} className="mt-6">
          Đổi vai trò
        </Button>
      </form>

      {history.length > 0 && (
        <section aria-labelledby="history-title" className="mt-8" aria-live="polite">
          <h2 id="history-title" className="text-lg font-extrabold tracking-tight">
            Vừa đổi trong phiên này
          </h2>
          <ul className="mt-3 divide-y divide-line overflow-hidden rounded-2xl bg-surface ring-1 ring-line">
            {history.map((u) => (
              <li key={u.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-5 py-3.5">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">{u.fullName}</p>
                  <p className="truncate text-sm text-muted">{u.email}</p>
                </div>
                <span className="rounded-full bg-accent-soft px-2.5 py-0.5 text-xs font-semibold text-accent">
                  {ROLE_LABEL[u.role]}
                </span>
                <p className="w-full text-xs text-muted sm:w-auto">Tạo tài khoản {formatDateTime(u.createAt)}</p>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}

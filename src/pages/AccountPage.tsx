import { useState, type FormEvent } from 'react'
import { toApiError, type ApiError } from '../api/client'
import type { UserResponse } from '../api/types'
import { useAuth } from '../auth/authContext'
import { validateChangePassword, validateProfile, type FieldErrors } from '../auth/validation'
import { ErrorBox } from '../components/ErrorBox'
import { FormField } from '../components/FormField'
import { Notice } from '../components/Notice'
import { Section } from '../components/Section'
import { Button } from '../components/ui/Button'
import { formatDate } from '../lib/format'
import { ROLE_LABEL } from '../lib/labels'

/** /account – thông tin tài khoản, sửa họ tên, đổi mật khẩu (F10). Ai đăng nhập cũng vào được. */
export function AccountPage() {
  const { user } = useAuth()
  if (!user) return null // RequireRole đã chặn, dòng này chỉ để TypeScript biết user khác null

  return (
    <div className="max-w-2xl">
      <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Tài khoản</h1>
      <p className="mt-2 text-muted">Thông tin đăng nhập và mật khẩu của bạn.</p>

      <div className="mt-8 space-y-6">
        <Section title="Thông tin">
          <Summary user={user} />
          <div className="mt-6 border-t border-line pt-6">
            <ProfileForm currentName={user.fullName} />
          </div>
        </Section>
        <PasswordSection />
      </div>
    </div>
  )
}

function Summary({ user }: { user: UserResponse }) {
  return (
    <dl className="grid gap-x-6 gap-y-4 text-sm sm:grid-cols-[8rem_1fr]">
      <dt className="text-muted">Email</dt>
      <dd className="font-semibold break-all">{user.email}</dd>
      <dt className="text-muted">Vai trò</dt>
      <dd>
        <span className="rounded-full bg-accent-soft px-2.5 py-0.5 text-xs font-semibold text-accent">
          {ROLE_LABEL[user.role]}
        </span>
      </dd>
      <dt className="text-muted">Ngày tạo</dt>
      <dd>{formatDate(user.createAt)}</dd>
      <dt className="text-muted">Mã tài khoản</dt>
      <dd>
        <code className="text-xs break-all select-all">{user.id}</code>
      </dd>
    </dl>
  )
}

function ProfileForm({ currentName }: { currentName: string }) {
  const { updateProfile } = useAuth()
  const [fullName, setFullName] = useState(currentName)
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({})
  const [error, setError] = useState<ApiError | null>(null)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const unchanged = fullName.trim() === currentName

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const errors = validateProfile(fullName)
    setFieldErrors(errors)
    setError(null)
    setSaved(false)
    if (Object.keys(errors).length > 0) return

    setSaving(true)
    try {
      await updateProfile(fullName.trim())
      setFullName(fullName.trim())
      setSaved(true)
    } catch (err) {
      const apiError = toApiError(err)
      setFieldErrors(apiError.fieldErrors)
      setError(apiError)
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={submit} noValidate>
      {error && <ErrorBox error={error} className="mb-5" />}
      {saved && (
        <Notice tone="success" className="mb-5">
          Đã lưu họ tên.
        </Notice>
      )}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
        <FormField
          label="Họ tên"
          autoComplete="name"
          value={fullName}
          onChange={(value) => {
            setFullName(value)
            setSaved(false)
          }}
          error={fieldErrors.fullName}
          className="flex-1"
        />
        <Button type="submit" variant="secondary" loading={saving} disabled={unchanged} className="sm:mt-7">
          Lưu họ tên
        </Button>
      </div>
    </form>
  )
}

const EMPTY_PASSWORDS = { currentPassword: '', newPassword: '', confirmPassword: '' }

function PasswordSection() {
  const { changePassword } = useAuth()
  const [form, setForm] = useState(EMPTY_PASSWORDS)
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({})
  const [error, setError] = useState<ApiError | null>(null)
  const [saving, setSaving] = useState(false)
  const [changed, setChanged] = useState(false)

  function set(field: keyof typeof EMPTY_PASSWORDS, value: string) {
    setForm((prev) => ({ ...prev, [field]: value }))
    setChanged(false)
  }

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const errors = validateChangePassword(form)
    setFieldErrors(errors)
    setError(null)
    setChanged(false)
    if (Object.keys(errors).length > 0) return

    setSaving(true)
    try {
      await changePassword({ currentPassword: form.currentPassword, newPassword: form.newPassword })
      setForm(EMPTY_PASSWORDS)
      setChanged(true)
    } catch (err) {
      const apiError = toApiError(err)
      // Sai mật khẩu hiện tại: báo ngay dưới ô đó, không cần hộp lỗi riêng.
      if (apiError.code === 'WRONG_PASSWORD') setFieldErrors({ currentPassword: apiError.message })
      else {
        setFieldErrors(apiError.fieldErrors)
        setError(apiError)
      }
    } finally {
      setSaving(false)
    }
  }

  return (
    <Section title="Đổi mật khẩu" description="Đổi xong, các thiết bị khác đang đăng nhập tài khoản này sẽ bị đăng xuất.">
      <form onSubmit={submit} noValidate className="space-y-5">
        {error && <ErrorBox error={error} />}
        {changed && (
          <Notice tone="success" title="Đã đổi mật khẩu.">
            Máy này vẫn đăng nhập. Các thiết bị khác cần đăng nhập lại bằng mật khẩu mới.
          </Notice>
        )}
        <FormField
          label="Mật khẩu hiện tại"
          type="password"
          autoComplete="current-password"
          value={form.currentPassword}
          onChange={(v) => set('currentPassword', v)}
          error={fieldErrors.currentPassword}
        />
        <div className="grid gap-5 sm:grid-cols-2">
          <FormField
            label="Mật khẩu mới"
            type="password"
            autoComplete="new-password"
            value={form.newPassword}
            onChange={(v) => set('newPassword', v)}
            error={fieldErrors.newPassword}
            hint="8 đến 72 ký tự."
          />
          <FormField
            label="Nhập lại mật khẩu mới"
            type="password"
            autoComplete="new-password"
            value={form.confirmPassword}
            onChange={(v) => set('confirmPassword', v)}
            error={fieldErrors.confirmPassword}
          />
        </div>
        <Button type="submit" loading={saving}>
          Đổi mật khẩu
        </Button>
      </form>
    </Section>
  )
}

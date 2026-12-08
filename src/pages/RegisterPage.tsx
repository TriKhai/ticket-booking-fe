import { useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router'
import { toApiError, type ApiError } from '../api/client'
import { safeNext } from '../auth/access'
import { useAuth } from '../auth/authContext'
import { validateRegister, type FieldErrors } from '../auth/validation'
import { AuthShell } from '../components/AuthShell'
import { ErrorBox } from '../components/ErrorBox'
import { FormField } from '../components/FormField'
import { Button } from '../components/ui/Button'

/** Đăng ký luôn tạo tài khoản CUSTOMER (BE không nhận field role). BE trả token luôn nên đăng ký xong là đăng nhập. */
export function RegisterPage() {
  const { status, register } = useAuth()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  // Trang cần quay lại sau khi đăng nhập (RequireRole gắn vào). Không có / không hợp lệ thì về trang chủ.
  const next = safeNext(searchParams.get('next'))
  const withNext = (path: string) => (next ? `${path}?next=${encodeURIComponent(next)}` : path)

  const [form, setForm] = useState({ fullName: '', email: '', password: '' })
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({})
  const [error, setError] = useState<ApiError | null>(null)
  const [submitting, setSubmitting] = useState(false)

  if (status === 'authenticated') return <Navigate to={next ?? '/'} replace />

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const errors = validateRegister(form)
    setFieldErrors(errors)
    setError(null)
    if (Object.keys(errors).length > 0) return

    setSubmitting(true)
    try {
      await register({ fullName: form.fullName.trim(), email: form.email.trim(), password: form.password })
      navigate(next ?? '/', { replace: true })
    } catch (err) {
      const apiError = toApiError(err)
      // EMAIL_ALREADY_USED không phải lỗi validation nhưng gắn vào ô email thì dễ hiểu hơn.
      setFieldErrors(
        apiError.code === 'EMAIL_ALREADY_USED' ? { email: apiError.message } : apiError.fieldErrors,
      )
      setError(apiError.code === 'EMAIL_ALREADY_USED' ? null : apiError)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthShell
      title="Tạo tài khoản"
      subtitle="Miễn phí. Tạo xong là bạn đăng nhập luôn."
      stubText="Tấm vé đầu tiên của bạn bắt đầu từ đây."
      footer={
        <>
          Đã có tài khoản?{' '}
          <Link to={withNext('/login')} className="font-semibold text-accent hover:underline">
            Đăng nhập
          </Link>
        </>
      }
    >
      {error && (
        <div className="mb-6">
          <ErrorBox error={error} />
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        <FormField
          label="Họ tên"
          autoComplete="name"
          placeholder="Nguyễn Văn An"
          value={form.fullName}
          onChange={(fullName) => setForm({ ...form, fullName })}
          error={fieldErrors.fullName}
        />
        <FormField
          label="Email"
          type="email"
          autoComplete="email"
          placeholder="ban@vidu.com"
          value={form.email}
          onChange={(email) => setForm({ ...form, email })}
          error={fieldErrors.email}
        />
        <FormField
          label="Mật khẩu"
          type="password"
          autoComplete="new-password"
          hint="Từ 8 đến 72 ký tự."
          value={form.password}
          onChange={(password) => setForm({ ...form, password })}
          error={fieldErrors.password}
        />
        <Button type="submit" block loading={submitting} className="mt-2">
          {submitting ? 'Đang tạo tài khoản...' : 'Tạo tài khoản'}
        </Button>
      </form>
    </AuthShell>
  )
}

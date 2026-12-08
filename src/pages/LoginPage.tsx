import { useState, type FormEvent } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router'
import { toApiError, type ApiError } from '../api/client'
import { useAuth } from '../auth/authContext'
import type { LoginRedirectState } from '../auth/AuthProvider'
import { validateLogin, type FieldErrors } from '../auth/validation'
import { AuthShell } from '../components/AuthShell'
import { ErrorBox } from '../components/ErrorBox'
import { FormField } from '../components/FormField'
import { Button } from '../components/ui/Button'

export function LoginPage() {
  const { status, login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const sessionExpired = (location.state as LoginRedirectState | null)?.reason === 'expired'

  const [form, setForm] = useState({ email: '', password: '' })
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({})
  const [error, setError] = useState<ApiError | null>(null)
  const [submitting, setSubmitting] = useState(false)

  if (status === 'authenticated') return <Navigate to="/" replace />

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const errors = validateLogin(form)
    setFieldErrors(errors)
    setError(null)
    if (Object.keys(errors).length > 0) return

    setSubmitting(true)
    try {
      await login({ email: form.email.trim(), password: form.password })
      navigate('/', { replace: true })
    } catch (err) {
      const apiError = toApiError(err)
      setFieldErrors(apiError.fieldErrors)
      setError(apiError) // vd INVALID_CREDENTIALS: "Email hoặc mật khẩu không đúng" (câu chữ do BE trả)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthShell
      title="Đăng nhập"
      subtitle="Dùng email và mật khẩu bạn đã đăng ký."
      stubText="Mừng bạn quay lại. Chỗ ngồi vẫn đang chờ."
      footer={
        <>
          Chưa có tài khoản?{' '}
          <Link to="/register" className="font-semibold text-accent hover:underline">
            Tạo tài khoản
          </Link>
        </>
      }
    >
      {sessionExpired && !error && (
        <p role="status" className="mb-6 rounded-xl bg-warn-soft px-4 py-3 text-sm text-warn">
          Phiên đăng nhập đã hết hạn. Đăng nhập lại để tiếp tục.
        </p>
      )}
      {error && (
        <div className="mb-6">
          <ErrorBox error={error} />
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="space-y-5">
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
          autoComplete="current-password"
          value={form.password}
          onChange={(password) => setForm({ ...form, password })}
          error={fieldErrors.password}
        />
        <Button type="submit" block loading={submitting} className="mt-2">
          {submitting ? 'Đang đăng nhập...' : 'Đăng nhập'}
        </Button>
      </form>
    </AuthShell>
  )
}

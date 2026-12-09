import { useState, type FormEvent } from 'react'
import { Link, Navigate, useLocation, useNavigate, useSearchParams } from 'react-router'
import { toApiError, type ApiError } from '../api/client'
import { safeNext } from '../auth/access'
import { useAuth } from '../auth/authContext'
import type { SessionEndReason } from '../auth/tokenStore'
import { validateLogin, type FieldErrors } from '../auth/validation'
import { AuthShell } from '../components/AuthShell'
import { ErrorBox } from '../components/ErrorBox'
import { Notice } from '../components/Notice'
import { FormField } from '../components/FormField'
import { Button } from '../components/ui/Button'
import type { PasswordResetDoneState } from './ResetPasswordPage'

export function LoginPage() {
  const { status, login, endReason } = useAuth()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  // Trang cần quay lại sau khi đăng nhập (RequireRole gắn vào). Không có / không hợp lệ thì về trang chủ.
  const next = safeNext(searchParams.get('next'))
  const withNext = (path: string) => (next ? `${path}?next=${encodeURIComponent(next)}` : path)
  // Vừa đặt lại mật khẩu xong (ResetPasswordPage chuyển sang đây). Không có RequireRole chen vào nên state không bị đè.
  const passwordReset = (useLocation().state as PasswordResetDoneState | null)?.passwordReset === true

  const [form, setForm] = useState({ email: '', password: '' })
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({})
  const [error, setError] = useState<ApiError | null>(null)
  const [submitting, setSubmitting] = useState(false)

  if (status === 'authenticated') return <Navigate to={next ?? '/'} replace />

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const errors = validateLogin(form)
    setFieldErrors(errors)
    setError(null)
    if (Object.keys(errors).length > 0) return

    setSubmitting(true)
    try {
      await login({ email: form.email.trim(), password: form.password })
      navigate(next ?? '/', { replace: true })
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
          <Link to={withNext('/register')} className="font-semibold text-accent hover:underline">
            Tạo tài khoản
          </Link>
        </>
      }
    >
      {passwordReset && !error && (
        <Notice tone="success" className="mb-6" title="Đã đặt mật khẩu mới.">
          Đăng nhập bằng mật khẩu mới để tiếp tục.
        </Notice>
      )}
      {endReason && !passwordReset && !error && <SessionEndNotice reason={endReason} />}
      {next && !endReason && !passwordReset && !error && (
        <Notice tone="warning" className="mb-6">
          Đăng nhập để tiếp tục tới trang bạn vừa mở.
        </Notice>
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
        <p className="-mt-2 text-right text-sm">
          <Link to="/forgot-password" className="font-semibold text-accent hover:underline">
            Quên mật khẩu?
          </Link>
        </p>
        <Button type="submit" block loading={submitting} className="mt-2">
          {submitting ? 'Đang đăng nhập...' : 'Đăng nhập'}
        </Button>
      </form>
    </AuthShell>
  )
}

/** Vì sao bị đưa về trang đăng nhập (D16). Bị khoá là thất bại (đỏ); hai trường hợp còn lại là cảnh báo (vàng). */
function SessionEndNotice({ reason }: { reason: SessionEndReason }) {
  if (reason === 'disabled') {
    return (
      <Notice tone="error" className="mb-6" title="Tài khoản của bạn đã bị khoá.">
        Liên hệ quản trị viên nếu bạn nghĩ đây là nhầm lẫn.
      </Notice>
    )
  }
  if (reason === 'revoked') {
    return (
      <Notice tone="warning" className="mb-6" title="Phiên đăng nhập đã kết thúc.">
        Tài khoản vừa đăng nhập ở thiết bị khác, hoặc mật khẩu / quyền vừa thay đổi. Đăng nhập lại để tiếp tục.
      </Notice>
    )
  }
  return (
    <Notice tone="warning" className="mb-6">
      Phiên đăng nhập đã hết hạn. Đăng nhập lại để tiếp tục.
    </Notice>
  )
}

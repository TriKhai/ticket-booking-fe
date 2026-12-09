import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { authApi } from '../api/auth'
import { toApiError, type ApiError } from '../api/client'
import { useAuth } from '../auth/authContext'
import { validateResetPassword, type FieldErrors } from '../auth/validation'
import { AuthShell } from '../components/AuthShell'
import { ErrorBox } from '../components/ErrorBox'
import { FormField } from '../components/FormField'
import { Notice } from '../components/Notice'
import { Button } from '../components/ui/Button'
import { buttonClass } from '../components/ui/buttonClass'

/** Trạng thái gửi sang /login để báo đặt lại mật khẩu thành công. */
export type PasswordResetDoneState = { passwordReset: true }

/**
 * /reset-password?token=... – mở từ link trong email (F10).
 * Token được đọc MỘT LẦN rồi xoá khỏi thanh địa chỉ: tránh lọt vào lịch sử trình duyệt, ảnh chụp màn hình,
 * hay header Referer khi bấm sang trang khác. Token chỉ còn trong state của trang.
 */
export function ResetPasswordPage() {
  const { status, logout } = useAuth()
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const [token] = useState(() => searchParams.get('token')?.trim() ?? '')

  useEffect(() => {
    if (searchParams.has('token')) setSearchParams({}, { replace: true })
  }, [searchParams, setSearchParams])

  const [form, setForm] = useState({ newPassword: '', confirmPassword: '' })
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({})
  const [error, setError] = useState<ApiError | null>(null)
  const [saving, setSaving] = useState(false)

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const errors = validateResetPassword(form)
    setFieldErrors(errors)
    setError(null)
    if (Object.keys(errors).length > 0) return

    setSaving(true)
    try {
      await authApi.resetPassword({ token, newPassword: form.newPassword })
      // BE vừa thu hồi MỌI phiên của tài khoản đó. Nếu máy này đang đăng nhập (có thể là tài khoản khác) thì đăng xuất luôn.
      if (status === 'authenticated') await logout()
      navigate('/login', { replace: true, state: { passwordReset: true } satisfies PasswordResetDoneState })
    } catch (err) {
      const apiError = toApiError(err)
      setFieldErrors(apiError.fieldErrors)
      setError(apiError)
      setSaving(false)
    }
  }

  const linkBroken = !token || error?.code === 'INVALID_RESET_TOKEN'

  return (
    <AuthShell
      title="Đặt mật khẩu mới"
      subtitle="Sau khi đặt, mọi thiết bị đang đăng nhập tài khoản này sẽ bị đăng xuất."
      stubText="Mật khẩu mới, bắt đầu lại gọn gàng."
      footer={
        <>
          Không cần đổi nữa?{' '}
          <Link to="/login" className="font-semibold text-accent hover:underline">
            Đăng nhập
          </Link>
        </>
      }
    >
      {linkBroken ? (
        <>
          <Notice tone="error" title="Link đặt lại mật khẩu không dùng được.">
            Link đã hết hạn (30 phút), đã được dùng, hoặc bị chép thiếu. Hãy gửi yêu cầu mới.
          </Notice>
          <Link to="/forgot-password" className={`${buttonClass()} mt-6 w-full`}>
            Gửi link mới
          </Link>
        </>
      ) : (
        <form onSubmit={submit} noValidate className="space-y-5">
          {error && <ErrorBox error={error} />}
          <FormField
            label="Mật khẩu mới"
            type="password"
            autoComplete="new-password"
            value={form.newPassword}
            onChange={(newPassword) => setForm({ ...form, newPassword })}
            error={fieldErrors.newPassword}
            hint="8 đến 72 ký tự."
          />
          <FormField
            label="Nhập lại mật khẩu mới"
            type="password"
            autoComplete="new-password"
            value={form.confirmPassword}
            onChange={(confirmPassword) => setForm({ ...form, confirmPassword })}
            error={fieldErrors.confirmPassword}
          />
          <Button type="submit" block loading={saving}>
            Đặt mật khẩu mới
          </Button>
        </form>
      )}
    </AuthShell>
  )
}

import { useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { authApi } from '../api/auth'
import { toApiError, type ApiError } from '../api/client'
import { validateForgotPassword, type FieldErrors } from '../auth/validation'
import { AuthShell } from '../components/AuthShell'
import { ErrorBox } from '../components/ErrorBox'
import { FormField } from '../components/FormField'
import { Notice } from '../components/Notice'
import { Button } from '../components/ui/Button'

/**
 * /forgot-password – gửi link đặt lại mật khẩu qua email (F10).
 * BE luôn trả 204 dù email có đăng ký hay không, nên câu thành công cũng không khẳng định email tồn tại.
 */
export function ForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({})
  const [error, setError] = useState<ApiError | null>(null)
  const [sending, setSending] = useState(false)
  const [sentTo, setSentTo] = useState<string | null>(null)

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const errors = validateForgotPassword(email)
    setFieldErrors(errors)
    setError(null)
    if (Object.keys(errors).length > 0) return

    setSending(true)
    try {
      await authApi.forgotPassword({ email: email.trim() })
      setSentTo(email.trim())
    } catch (err) {
      const apiError = toApiError(err)
      setFieldErrors(apiError.fieldErrors)
      setError(apiError)
    } finally {
      setSending(false)
    }
  }

  return (
    <AuthShell
      title="Quên mật khẩu"
      subtitle="Nhập email bạn đã đăng ký. Chúng tôi sẽ gửi link để đặt mật khẩu mới."
      stubText="Mất chìa khoá thì làm chìa mới."
      footer={
        <>
          Nhớ ra rồi?{' '}
          <Link to="/login" className="font-semibold text-accent hover:underline">
            Đăng nhập
          </Link>
        </>
      }
    >
      {error && <ErrorBox error={error} className="mb-6" />}
      {sentTo && !error && (
        <Notice tone="success" className="mb-6" title="Đã gửi yêu cầu.">
          Nếu {sentTo} đã đăng ký, bạn sẽ nhận được email có link đặt lại mật khẩu trong vài phút. Link dùng được 30 phút.
          Không thấy thì xem thư mục spam, hoặc gửi lại.
        </Notice>
      )}

      <form onSubmit={submit} noValidate className="space-y-5">
        <FormField
          label="Email"
          type="email"
          autoComplete="email"
          placeholder="ban@vidu.com"
          value={email}
          onChange={setEmail}
          error={fieldErrors.email}
        />
        <Button type="submit" block loading={sending}>
          {sentTo ? 'Gửi lại link' : 'Gửi link đặt lại mật khẩu'}
        </Button>
      </form>
    </AuthShell>
  )
}

import { useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate } from 'react-router'
import { toApiError, type ApiError } from '../api/client'
import { useAuth } from '../auth/authContext'
import { validateRegister, type FieldErrors } from '../auth/validation'
import { ErrorBox } from '../components/ErrorBox'
import { FormField } from '../components/FormField'

/** Đăng ký luôn tạo tài khoản CUSTOMER (BE không nhận field role). BE trả token luôn nên đăng ký xong là đăng nhập. */
export function RegisterPage() {
  const { status, register } = useAuth()
  const navigate = useNavigate()

  const [form, setForm] = useState({ fullName: '', email: '', password: '' })
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({})
  const [error, setError] = useState<ApiError | null>(null)
  const [submitting, setSubmitting] = useState(false)

  if (status === 'authenticated') return <Navigate to="/" replace />

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const errors = validateRegister(form)
    setFieldErrors(errors)
    setError(null)
    if (Object.keys(errors).length > 0) return

    setSubmitting(true)
    try {
      await register({ fullName: form.fullName.trim(), email: form.email.trim(), password: form.password })
      navigate('/', { replace: true })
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
    <div className="mx-auto max-w-sm">
      <h1 className="mb-6 text-2xl font-bold">Đăng ký</h1>

      {error && (
        <div className="mb-4">
          <ErrorBox error={error} />
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <FormField
          label="Họ tên"
          autoComplete="name"
          value={form.fullName}
          onChange={(fullName) => setForm({ ...form, fullName })}
          error={fieldErrors.fullName}
        />
        <FormField
          label="Email"
          type="email"
          autoComplete="email"
          value={form.email}
          onChange={(email) => setForm({ ...form, email })}
          error={fieldErrors.email}
        />
        <FormField
          label="Mật khẩu (8–72 ký tự)"
          type="password"
          autoComplete="new-password"
          value={form.password}
          onChange={(password) => setForm({ ...form, password })}
          error={fieldErrors.password}
        />
        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-md bg-indigo-600 px-4 py-2 font-medium text-white hover:bg-indigo-700 disabled:opacity-60"
        >
          {submitting ? 'Đang tạo tài khoản...' : 'Đăng ký'}
        </button>
      </form>

      <p className="mt-4 text-center text-sm text-slate-600">
        Đã có tài khoản?{' '}
        <Link to="/login" className="text-indigo-700 hover:underline">
          Đăng nhập
        </Link>
      </p>
    </div>
  )
}

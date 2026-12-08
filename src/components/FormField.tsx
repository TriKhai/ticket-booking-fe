import { useId, useState, type InputHTMLAttributes } from 'react'
import { IconEye, IconEyeOff } from './icons'

type Props = Omit<InputHTMLAttributes<HTMLInputElement>, 'onChange' | 'value'> & {
  label: string
  value: string
  onChange: (value: string) => void
  error?: string
  /** Gợi ý dưới ô (vd "Từ 8 đến 72 ký tự"). Có lỗi thì lỗi hiện thay chỗ gợi ý. */
  hint?: string
}

/**
 * Ô nhập có nhãn + gợi ý / lỗi bên dưới. Dùng chung cho mọi form (đăng nhập, đăng ký, tạo sự kiện...).
 * type="password" tự có nút hiện/ẩn mật khẩu.
 */
export function FormField({ label, value, onChange, error, hint, type = 'text', className = '', ...inputProps }: Props) {
  const id = useId()
  const messageId = `${id}-message`
  const [revealed, setRevealed] = useState(false)
  const isPassword = type === 'password'
  const message = error ?? hint

  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          type={isPassword && revealed ? 'text' : type}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          aria-invalid={error ? true : undefined}
          aria-describedby={message ? messageId : undefined}
          className={`h-11 w-full rounded-lg border bg-surface px-3.5 text-[0.9375rem] text-ink transition-[border-color,box-shadow] outline-none placeholder:text-muted/70 focus:ring-4 ${
            isPassword ? 'pr-11' : ''
          } ${
            error
              ? 'border-danger focus:ring-danger/15'
              : 'border-line hover:border-muted/50 focus:border-accent focus:ring-accent/15'
          }`}
          {...inputProps}
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setRevealed((v) => !v)}
            aria-label={revealed ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
            aria-pressed={revealed}
            className="absolute inset-y-0 right-0 grid w-11 place-items-center rounded-r-lg text-muted hover:text-ink"
          >
            {revealed ? <IconEyeOff className="size-5" /> : <IconEye className="size-5" />}
          </button>
        )}
      </div>
      {message && (
        <p id={messageId} className={`mt-1.5 text-sm ${error ? 'text-danger' : 'text-muted'}`}>
          {message}
        </p>
      )}
    </div>
  )
}

import { useId, useState, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react'
import { IconEye, IconEyeOff } from './icons'
import { fieldClass } from './ui/fieldClass'

type ShellProps = { id: string; label: string; error?: string; hint?: string; className?: string; children: ReactNode }

/** Nhãn + ô + dòng gợi ý/lỗi. Lỗi thay chỗ gợi ý, cùng id nên aria-describedby luôn trỏ đúng dòng đang hiện. */
function FieldShell({ id, label, error, hint, className = '', children }: ShellProps) {
  const message = error ?? hint
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold">
        {label}
      </label>
      {children}
      {message && (
        <p id={`${id}-message`} className={`mt-1.5 text-sm ${error ? 'text-danger' : 'text-muted'}`}>
          {message}
        </p>
      )}
    </div>
  )
}

const describedBy = (id: string, error?: string, hint?: string) => (error ?? hint ? `${id}-message` : undefined)

type Common = { label: string; value: string; onChange: (value: string) => void; error?: string; hint?: string }

type Props = Omit<InputHTMLAttributes<HTMLInputElement>, 'onChange' | 'value'> & Common

/**
 * Ô nhập có nhãn + gợi ý / lỗi bên dưới. Dùng chung cho mọi form (đăng nhập, đăng ký, tạo sự kiện...).
 * type="password" tự có nút hiện/ẩn mật khẩu.
 */
export function FormField({ label, value, onChange, error, hint, type = 'text', className = '', ...inputProps }: Props) {
  const id = useId()
  const [revealed, setRevealed] = useState(false)
  const isPassword = type === 'password'

  return (
    <FieldShell id={id} label={label} error={error} hint={hint} className={className}>
      <div className="relative">
        <input
          id={id}
          type={isPassword && revealed ? 'text' : type}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy(id, error, hint)}
          className={`h-11 ${fieldClass(error)} ${isPassword ? 'pr-11' : ''}`}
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
    </FieldShell>
  )
}

type TextAreaProps = Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'onChange' | 'value'> & Common

/** Ô nhập nhiều dòng (mô tả sự kiện). */
export function TextAreaField({ label, value, onChange, error, hint, className = '', rows = 5, ...props }: TextAreaProps) {
  const id = useId()
  return (
    <FieldShell id={id} label={label} error={error} hint={hint} className={className}>
      <textarea
        id={id}
        rows={rows}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, error, hint)}
        className={`py-2.5 leading-relaxed ${fieldClass(error)}`}
        {...props}
      />
    </FieldShell>
  )
}

type SelectProps = Omit<SelectHTMLAttributes<HTMLSelectElement>, 'onChange' | 'value'> & Common & { children: ReactNode }

/** Ô chọn (địa điểm, role...). */
export function SelectField({ label, value, onChange, error, hint, className = '', children, ...props }: SelectProps) {
  const id = useId()
  return (
    <FieldShell id={id} label={label} error={error} hint={hint} className={className}>
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, error, hint)}
        className={`h-11 ${fieldClass(error)}`}
        {...props}
      >
        {children}
      </select>
    </FieldShell>
  )
}

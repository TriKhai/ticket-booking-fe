/**
 * Class của nút, tách riêng thành hàm để dùng cho cả <button> lẫn <Link> (link trông như nút).
 *   <Link to="/register" className={buttonClass({ variant: 'primary' })}>Tạo tài khoản</Link>
 * (File riêng .ts vì oxlint cảnh báo khi một file .tsx vừa export component vừa export hàm thường:
 *  Vite không "hot reload" được file đó.)
 */
export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger'
export type ButtonSize = 'sm' | 'md'

const BASE =
  'inline-flex items-center justify-center gap-2 rounded-lg font-semibold whitespace-nowrap transition-colors ' +
  'disabled:cursor-not-allowed disabled:opacity-60'

const VARIANTS: Record<ButtonVariant, string> = {
  primary: 'bg-accent text-on-accent hover:bg-accent-hover',
  secondary: 'bg-surface text-ink ring-1 ring-line ring-inset hover:bg-sunken',
  ghost: 'text-muted hover:bg-sunken hover:text-ink',
  /** Hành động không hoàn tác được (huỷ sự kiện). */
  danger: 'bg-danger text-surface hover:opacity-90',
}

const SIZES: Record<ButtonSize, string> = {
  sm: 'h-9 px-3 text-sm',
  md: 'h-11 px-5 text-[0.9375rem]',
}

export function buttonClass({
  variant = 'primary',
  size = 'md',
  block = false,
}: { variant?: ButtonVariant; size?: ButtonSize; block?: boolean } = {}) {
  return `${BASE} ${VARIANTS[variant]} ${SIZES[size]}${block ? ' w-full' : ''}`
}

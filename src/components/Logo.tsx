import { Link } from 'react-router'

/** Dấu hiệu thương hiệu: tấm vé hồng có đường xé vàng (giống favicon) + chữ "Ticket Booking". */
export function LogoMark({ className = 'size-8' }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" fill="none" aria-hidden="true" className={className}>
      <path
        className="fill-accent"
        d="M4 8a3 3 0 0 1 3-3h18a3 3 0 0 1 3 3v4a4 4 0 0 0 0 8v4a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3v-4a4 4 0 0 0 0-8z"
      />
      <path className="stroke-stub" strokeWidth="2" strokeLinecap="round" strokeDasharray="2 3" d="M20 8v16" />
    </svg>
  )
}

export function Logo() {
  return (
    <Link to="/" aria-label="Ticket Booking, về trang chủ" className="flex shrink-0 items-center gap-2.5 rounded-md">
      <LogoMark />
      {/* Màn hình rất hẹp: chỉ còn hình vé, nhường chỗ cho nút Đăng nhập / Đăng ký. */}
      <span className="hidden text-lg font-extrabold tracking-tight min-[420px]:inline">Ticket Booking</span>
    </Link>
  )
}

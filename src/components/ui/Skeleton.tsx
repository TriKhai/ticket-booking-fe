/**
 * Khối xám nhấp nháy thay cho nội dung đang tải. Giữ đúng kích thước nội dung thật
 * nên trang không bị "nhảy" khi dữ liệu về. Ai bật "giảm chuyển động" trong hệ điều hành thì không nhấp nháy.
 */
export function Skeleton({ className = '' }: { className?: string }) {
  return <span aria-hidden="true" className={`block animate-pulse rounded-md bg-sunken motion-reduce:animate-none ${className}`} />
}

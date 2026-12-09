/**
 * Khối xám nhấp nháy thay cho nội dung đang tải. Giữ đúng kích thước nội dung thật
 * nên trang không bị "nhảy" khi dữ liệu về. Ai bật "giảm chuyển động" trong hệ điều hành thì không nhấp nháy.
 */
export function Skeleton({ className = '' }: { className?: string }) {
  return <span aria-hidden="true" className={`block animate-pulse rounded-md bg-sunken motion-reduce:animate-none ${className}`} />
}

/** Khung xám cả trang (tiêu đề + vài khối nội dung): lúc đang tải file JS của một trang lazy lần đầu (router.tsx, P1). */
export function PageSkeleton() {
  return (
    <div aria-busy="true" aria-label="Đang mở trang" className="space-y-6">
      <Skeleton className="h-9 w-64" />
      <Skeleton className="h-5 w-96 max-w-full" />
      <Skeleton className="h-48 w-full" />
    </div>
  )
}

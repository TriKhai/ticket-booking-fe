import { Link } from 'react-router'

type Props = {
  /** Trang hiện tại, đếm từ 0 (giống PageResponse.page của BE). */
  page: number
  totalPages: number
  /** Đường dẫn tới trang n (đếm từ 0). Dùng link thật nên F5 / chia sẻ URL / nút Back đều đúng. */
  hrefFor: (page: number) => string
}

/** Danh sách số trang rút gọn: 1 … 4 5 6 … 20. */
function pageWindow(page: number, totalPages: number): (number | 'gap')[] {
  const pages = new Set([0, totalPages - 1, page - 1, page, page + 1])
  const sorted = [...pages].filter((p) => p >= 0 && p < totalPages).sort((a, b) => a - b)
  const result: (number | 'gap')[] = []
  sorted.forEach((p, i) => {
    if (i > 0 && p - sorted[i - 1] > 1) result.push('gap')
    result.push(p)
  })
  return result
}

const itemClass = 'grid h-9 min-w-9 place-items-center rounded-lg px-2 text-sm font-semibold tabular-nums'

export function Pagination({ page, totalPages, hrefFor }: Props) {
  if (totalPages <= 1) return null

  return (
    <nav aria-label="Phân trang" className="flex flex-wrap items-center justify-center gap-1">
      {page > 0 ? (
        <Link to={hrefFor(page - 1)} className={`${itemClass} text-muted hover:bg-sunken hover:text-ink`}>
          Trước
        </Link>
      ) : (
        <span className={`${itemClass} text-muted opacity-40`}>Trước</span>
      )}

      {pageWindow(page, totalPages).map((p, i) =>
        p === 'gap' ? (
          <span key={`gap-${i}`} className={`${itemClass} text-muted`} aria-hidden="true">
            …
          </span>
        ) : (
          <Link
            key={p}
            to={hrefFor(p)}
            aria-current={p === page ? 'page' : undefined}
            aria-label={`Trang ${p + 1}`}
            className={`${itemClass} ${p === page ? 'bg-accent text-on-accent' : 'text-ink hover:bg-sunken'}`}
          >
            {p + 1}
          </Link>
        ),
      )}

      {page < totalPages - 1 ? (
        <Link to={hrefFor(page + 1)} className={`${itemClass} text-muted hover:bg-sunken hover:text-ink`}>
          Sau
        </Link>
      ) : (
        <span className={`${itemClass} text-muted opacity-40`}>Sau</span>
      )}
    </nav>
  )
}

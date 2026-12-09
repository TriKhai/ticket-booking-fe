import { useSearchParams } from 'react-router'

/**
 * Bộ lọc + trang của một danh sách, đặt trên URL (D11): ?q=an&role=STAFF&page=2.
 * Trang trên URL đếm từ 1 cho dễ đọc; `page` trả về đếm từ 0 như BE.
 *
 *   const f = useUrlFilters('/admin/users')
 *   f.get('q')                 // '' nếu không có
 *   f.set({ role: 'STAFF' })   // đổi bộ lọc → về trang 1. Giá trị '' = bỏ khỏi URL
 *   f.hrefFor(2)               // link tới trang thứ 3, giữ nguyên bộ lọc
 */
export function useUrlFilters(basePath: string) {
  const [searchParams, setSearchParams] = useSearchParams()
  const page = Math.max(0, (Number(searchParams.get('page')) || 1) - 1)

  function set(changes: Record<string, string>) {
    const next = new URLSearchParams(searchParams)
    for (const [key, value] of Object.entries(changes)) {
      if (value) next.set(key, value)
      else next.delete(key)
    }
    next.delete('page')
    setSearchParams(next)
  }

  function hrefFor(p: number) {
    const sp = new URLSearchParams(searchParams)
    if (p === 0) sp.delete('page')
    else sp.set('page', String(p + 1))
    const text = sp.toString()
    return text ? `${basePath}?${text}` : basePath
  }

  return {
    /** Chuỗi query hiện tại, dùng làm key cho useApi. */
    key: searchParams.toString(),
    page,
    get: (key: string) => searchParams.get(key) ?? '',
    set,
    clear: () => setSearchParams({}),
    hrefFor,
  }
}

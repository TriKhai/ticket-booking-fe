import type { PageResponse } from './types'

/** Giá trị được phép trong query string. Mảng → lặp lại key (?categoryCodes=A&categoryCodes=B, kiểu Spring hiểu). */
export type QueryValue = string | number | boolean | null | undefined | readonly (string | number)[]

/** Bỏ qua giá trị rỗng (undefined, null, '', false) để URL gọn và BE coi như "không lọc". */
export function toQuery(params: Record<string, QueryValue>): string {
  const query = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === '' || value === false) continue
    if (Array.isArray(value)) value.forEach((v) => query.append(key, String(v)))
    else query.set(key, String(value))
  }
  const text = query.toString()
  return text ? `?${text}` : ''
}

/**
 * Tham số boolean có 3 trạng thái (true / false / không lọc), vd `enabled`, `active`.
 * toQuery bỏ qua `false`, nên phải đổi sang chuỗi: false → "false" (vẫn gửi), undefined → không gửi.
 */
export const triState = (value: boolean | undefined) => (value === undefined ? undefined : String(value))

/** `size` tối đa BE nhận (Spring `max-page-size`). */
export const MAX_PAGE_SIZE = 50
/** Chặn trên để không lặp vô hạn nếu BE trả totalPages sai: 20 trang × 50 = 1000 dòng. */
const MAX_PAGES = 20

/** Lấy lần lượt từng trang rồi gộp, cho nơi cần ĐỦ danh sách (D15). */
export async function fetchAllPages<T>(fetchPage: (page: number) => Promise<PageResponse<T>>): Promise<T[]> {
  const all: T[] = []
  for (let page = 0; page < MAX_PAGES; page++) {
    const result = await fetchPage(page)
    all.push(...result.content)
    if (page + 1 >= result.totalPages) break
  }
  return all
}

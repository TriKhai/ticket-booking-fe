import { request } from './client'
import type { EventSearchParams, EventSummary, PageResponse, PublicEventDetail } from './types'

/** Đổi object tham số thành query string, bỏ qua giá trị rỗng. Mảng → lặp key (categoryCodes=A&categoryCodes=B). */
export function toQuery(params: EventSearchParams): string {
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
 * API sự kiện công khai (BE: event/PublicEventController). Không cần đăng nhập.
 * auth: false để trang công khai không bao giờ kích hoạt refresh token.
 */
export const eventsApi = {
  search: (params: EventSearchParams, signal?: AbortSignal) =>
    request<PageResponse<EventSummary>>(`/events${toQuery(params)}`, { signal, auth: false }),

  /** Event DRAFT / CANCELLED / không tồn tại đều 404 RESOURCE_NOT_FOUND. */
  detail: (id: string, signal?: AbortSignal) =>
    request<PublicEventDetail>(`/events/${encodeURIComponent(id)}`, { signal, auth: false }),
}

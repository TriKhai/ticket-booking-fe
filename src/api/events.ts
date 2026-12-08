import { request } from './client'
import { toQuery } from './query'
import type { EventSearchParams, EventSummary, PageResponse, PublicEventDetail } from './types'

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

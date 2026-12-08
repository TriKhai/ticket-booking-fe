import { request } from './client'
import type {
  EventRequest,
  EventResponse,
  OrganizerEventSummary,
  PageResponse,
  QuantityChangeRequest,
  TicketTypeRequest,
  TicketTypeResponse,
} from './types'

const base = '/organizer/events'

/**
 * API của ORGANIZER (BE: event/OrganizerEventController). Event không phải của mình → 404 (không phải 403).
 * Sửa event phải gửi `version` lấy từ lần đọc trước; sai → 409 CONCURRENT_MODIFICATION.
 */
export const organizerApi = {
  /** Mặc định BE sắp startsAt giảm dần, size 20. `page` đếm từ 0. */
  list: (page: number, size: number, signal?: AbortSignal) =>
    request<PageResponse<OrganizerEventSummary>>(`${base}?page=${page}&size=${size}`, { signal }),

  get: (id: string, signal?: AbortSignal) => request<EventResponse>(`${base}/${encodeURIComponent(id)}`, { signal }),

  create: (body: EventRequest) => request<EventResponse>(base, { method: 'POST', body }),

  /** body.version bắt buộc; body.ticketTypes bị BE bỏ qua (thêm hạng vé bằng addTicketType). */
  update: (id: string, body: EventRequest) => request<EventResponse>(`${base}/${id}`, { method: 'PUT', body }),

  publish: (id: string) => request<EventResponse>(`${base}/${id}/publish`, { method: 'POST' }),

  cancel: (id: string) => request<EventResponse>(`${base}/${id}/cancel`, { method: 'POST' }),

  addTicketType: (id: string, body: TicketTypeRequest) =>
    request<TicketTypeResponse>(`${base}/${id}/ticket-types`, { method: 'POST', body }),

  changeQuantity: (id: string, ticketTypeId: string, body: QuantityChangeRequest) =>
    request<TicketTypeResponse>(`${base}/${id}/ticket-types/${ticketTypeId}/quantity`, { method: 'PATCH', body }),
}

import { request } from './client'
import { toQuery } from './query'
import type {
  EventRequest,
  EventResponse,
  OrganizerEventSearchParams,
  OrganizerEventSummary,
  PageResponse,
  QuantityChangeRequest,
  StaffCandidate,
  StaffResponse,
  TicketTypeRequest,
  TicketTypeResponse,
  TicketTypeUpdateRequest,
} from './types'

const base = '/organizer/events'

/**
 * API của ORGANIZER (BE: event/OrganizerEventController). Event không phải của mình → 404 (không phải 403).
 * Sửa event phải gửi `version` lấy từ lần đọc trước; sai → 409 CONCURRENT_MODIFICATION.
 */
export const organizerApi = {
  /** Mặc định BE sắp startsAt giảm dần, size 20. `page` đếm từ 0. */
  list: (params: OrganizerEventSearchParams, signal?: AbortSignal) =>
    request<PageResponse<OrganizerEventSummary>>(`${base}${toQuery(params)}`, { signal }),

  /** Chỉ xoá được nháp (DRAFT); khác → 409 EVENT_NOT_EDITABLE (đã công bố thì dùng huỷ). */
  deleteDraft: (id: string) => request<void>(`${base}/${id}`, { method: 'DELETE' }),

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

  /** Chỉ khi sự kiện còn sửa được. Trùng tên → 409 TICKET_TYPE_NAME_DUPLICATED. */
  updateTicketType: (id: string, ticketTypeId: string, body: TicketTypeUpdateRequest) =>
    request<TicketTypeResponse>(`${base}/${id}/ticket-types/${ticketTypeId}`, { method: 'PUT', body }),

  /** Chưa ai đặt vé hạng này (khác → TICKET_TYPE_IN_USE); sự kiện đã công bố phải còn ≥ 1 hạng (EVENT_HAS_NO_TICKET_TYPES). */
  deleteTicketType: (id: string, ticketTypeId: string) =>
    request<void>(`${base}/${id}/ticket-types/${ticketTypeId}`, { method: 'DELETE' }),

  /** STAFF đang hoạt động, tìm trong email + họ tên, tối đa 20 người. */
  staffCandidates: (q: string, signal?: AbortSignal) =>
    request<StaffCandidate[]>(`/organizer/staff${toQuery({ q })}`, { signal }),

  listStaff: (id: string, signal?: AbortSignal) => request<StaffResponse[]>(`${base}/${id}/staff`, { signal }),

  /** Gán lại TOÀN BỘ danh sách (gửi [] = bỏ hết). Không phải STAFF / bị khoá → 400 INVALID_STAFF. */
  replaceStaff: (id: string, userIds: string[]) =>
    request<StaffResponse[]>(`${base}/${id}/staff`, { method: 'PUT', body: { userIds } }),
}

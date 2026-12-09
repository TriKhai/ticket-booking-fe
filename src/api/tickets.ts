import { request } from './client'
import { fetchAllPages, MAX_PAGE_SIZE, toQuery } from './query'
import type { CheckinRequest, CheckinResponse, PageResponse, TicketResponse } from './types'

/** API vé (BE: ticket/TicketController, Mốc 5). */
export const ticketsApi = {
  /** Vé của tôi, xếp theo giờ diễn của sự kiện (sớm trước). `page` đếm từ 0. */
  mine: (page: number, signal?: AbortSignal) =>
    request<PageResponse<TicketResponse>>(`/tickets/me${toQuery({ page, size: MAX_PAGE_SIZE })}`, { signal }),

  /** Mọi vé của tôi. Dùng để lọc vé của MỘT đơn (BE chưa có API theo đơn – Cần BE B19). */
  mineAll: (signal?: AbortSignal) => fetchAllPages((page) => ticketsApi.mine(page, signal)),

  /**
   * Ảnh QR PNG của vé (chỉ chủ vé, người khác 404). Cần token nên không đặt thẳng vào <img src> được:
   * tải thành Blob rồi URL.createObjectURL (nhớ revokeObjectURL khi bỏ).
   */
  qrPng: (id: string, signal?: AbortSignal) =>
    request<Blob>(`/tickets/${encodeURIComponent(id)}/qr`, { signal, responseType: 'blob', headers: { Accept: 'image/png' } }),

  /**
   * Soát vé. ORGANIZER chủ sự kiện hoặc STAFF được phân công; khác → 403 FORBIDDEN.
   * Lỗi: INVALID_TICKET (mã giả / sai), TICKET_WRONG_EVENT, ALREADY_CHECKED_IN, TICKET_VOIDED.
   */
  checkIn: (body: CheckinRequest) => request<CheckinResponse>('/checkin', { method: 'POST', body }),
}

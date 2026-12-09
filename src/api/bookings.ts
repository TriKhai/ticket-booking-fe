import { request } from './client'
import { toQuery } from './query'
import type { BookingResponse, BookingSummary, HoldRequest, PageResponse } from './types'

/**
 * API đặt vé (BE: booking/BookingController, Mốc 3). Mọi role đã đăng nhập đều gọi được.
 * Đơn của người khác → 404 (không phải 403).
 */
export const bookingsApi = {
  /**
   * Giữ chỗ (HELD) trong 10 phút. `idempotencyKey`: cùng key + cùng nội dung → BE trả lại đơn cũ
   * (200, không trừ vé lần 2); cùng key + nội dung khác → 422 IDEMPOTENCY_KEY_REUSED (D20).
   * Lỗi nghiệp vụ: SOLD_OUT, EVENT_NOT_ON_SALE, QUANTITY_EXCEEDS_LIMIT (vượt maxPerOrder hoặc 8 vé / người / sự kiện).
   */
  hold: (body: HoldRequest, idempotencyKey: string) =>
    request<BookingResponse>('/bookings', { method: 'POST', body, headers: { 'Idempotency-Key': idempotencyKey } }),

  /** Đơn của tôi, mới nhất trước (BE mặc định sort createdAt,desc; size 20). `page` đếm từ 0. */
  mine: (page: number, signal?: AbortSignal) =>
    request<PageResponse<BookingSummary>>(`/bookings/me${toQuery({ page })}`, { signal }),

  get: (id: string, signal?: AbortSignal) =>
    request<BookingResponse>(`/bookings/${encodeURIComponent(id)}`, { signal }),

  /** Chỉ huỷ được đơn HELD; khác (hoặc vừa hết hạn) → 409 BOOKING_NOT_CANCELLABLE. Vé được nhả lại ngay. */
  cancel: (id: string) => request<BookingResponse>(`/bookings/${encodeURIComponent(id)}/cancel`, { method: 'POST' }),
}

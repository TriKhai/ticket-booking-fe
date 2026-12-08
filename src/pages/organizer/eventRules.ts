import type { EventResponse } from '../../api/types'

/**
 * Luật nghiệp vụ chép từ BE (event/Event.java, OrganizerEventService.java) để FE ẩn/hiện nút cho đúng.
 * BE vẫn kiểm lại; lệch luật thì BE trả 409 và FE hiện lỗi đó. Đổi luật bên BE → sửa ở đây.
 */
const before = (now: number, iso: string) => now < new Date(iso).getTime()

/** Event.isEditable: nháp, hoặc đã công bố nhưng chưa tới giờ mở bán. Áp cho: sửa thông tin, thêm hạng vé. */
export const isEditable = (e: EventResponse, now: number) =>
  e.status === 'DRAFT' || (e.status === 'PUBLISHED' && before(now, e.saleStartsAt))

/** Event.publish: phải là nháp, có ≥ 1 hạng vé, giờ mở bán ở tương lai. Trả lý do không được (null = được). */
export function publishBlocker(e: EventResponse, now: number): string | null {
  if (e.status !== 'DRAFT') return 'Chỉ công bố được sự kiện nháp.'
  if (e.ticketTypes.length === 0) return 'Thêm ít nhất 1 hạng vé trước khi công bố.'
  if (!before(now, e.saleStartsAt)) return 'Giờ mở bán đã qua. Sửa lại thời gian để công bố.'
  return null
}

/** Event.cancel: mọi trạng thái trừ đã huỷ. */
export const canCancel = (e: EventResponse) => e.status !== 'CANCELLED'

/** OrganizerEventService.changeQuantity: mọi trạng thái trừ đã huỷ. */
export const canChangeQuantity = (e: EventResponse) => e.status !== 'CANCELLED'

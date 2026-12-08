import type { FieldErrors } from '../auth/validation'
import { fromVnInput } from './datetime'

/**
 * Kiểm tra form sự kiện theo ĐÚNG luật BE (event/dto/EventRequest.java, TicketTypeRequest.java,
 * Event.publish). Khoá lỗi trùng tên field BE trả trong VALIDATION_FAILED (vd "ticketTypes[0].name")
 * để lỗi FE và lỗi BE hiện cùng một chỗ.
 */
export type TicketDraft = { key: string; name: string; price: string; totalQuantity: string; maxPerOrder: string }

export type EventFormValues = {
  title: string
  description: string
  venueId: string
  categoryIds: number[]
  /** Giá trị ô datetime-local, giờ Việt Nam. */
  startsAt: string
  saleStartsAt: string
  saleEndsAt: string
  ticketTypes: TicketDraft[]
}

export const MAX_TICKET_TYPES = 10
const isWhole = (v: string) => /^\d+$/.test(v.trim())

/** `withQuantity: false` khi SỬA hạng vé: số lượng đổi bằng thao tác riêng (PATCH .../quantity). */
export function validateTicket(t: TicketDraft, prefix: string, errors: FieldErrors, { withQuantity = true } = {}) {
  if (!t.name.trim()) errors[`${prefix}.name`] = 'Nhập tên hạng vé'
  else if (t.name.trim().length > 100) errors[`${prefix}.name`] = 'Tối đa 100 ký tự'
  if (!isWhole(t.price)) errors[`${prefix}.price`] = 'Giá là số nguyên ≥ 0'
  if (withQuantity && (!isWhole(t.totalQuantity) || Number(t.totalQuantity) <= 0)) errors[`${prefix}.totalQuantity`] = 'Số vé phải > 0'
  const max = Number(t.maxPerOrder)
  if (!isWhole(t.maxPerOrder) || max < 1 || max > 10) errors[`${prefix}.maxPerOrder`] = 'Từ 1 đến 10'
}

/** `now` truyền vào (không gọi Date.now() bên trong) để hàm thuần, dễ test. */
export function validateEvent(v: EventFormValues, now: number, { withTickets }: { withTickets: boolean }): FieldErrors {
  const errors: FieldErrors = {}
  if (!v.title.trim()) errors.title = 'Nhập tên sự kiện'
  else if (v.title.trim().length > 200) errors.title = 'Tối đa 200 ký tự'
  if (v.description.length > 5000) errors.description = 'Tối đa 5000 ký tự'
  if (!v.venueId) errors.venueId = 'Chọn địa điểm'
  if (v.categoryIds.length < 1 || v.categoryIds.length > 3) errors.categoryIds = 'Chọn từ 1 đến 3 thể loại'

  const starts = fromVnInput(v.startsAt)
  const saleStarts = fromVnInput(v.saleStartsAt)
  const saleEnds = fromVnInput(v.saleEndsAt)
  if (!starts) errors.startsAt = 'Chọn giờ bắt đầu'
  else if (Date.parse(starts) <= now) errors.startsAt = 'Giờ bắt đầu phải ở tương lai'
  if (!saleStarts) errors.saleStartsAt = 'Chọn giờ mở bán'
  // BE cho lưu nháp với giờ mở bán đã qua, nhưng khi đó không công bố được (Event.publish) → báo luôn từ đầu.
  else if (Date.parse(saleStarts) <= now) errors.saleStartsAt = 'Giờ mở bán phải ở tương lai để công bố được'
  if (!saleEnds) errors.saleEndsAt = 'Chọn giờ đóng bán'
  if (saleStarts && saleEnds && Date.parse(saleStarts) >= Date.parse(saleEnds)) {
    errors.saleEndsAt = 'Giờ đóng bán phải sau giờ mở bán'
  } else if (saleEnds && starts && Date.parse(saleEnds) > Date.parse(starts)) {
    errors.saleEndsAt = 'Phải đóng bán trước hoặc đúng lúc sự kiện bắt đầu'
  }

  if (withTickets) {
    if (v.ticketTypes.length > MAX_TICKET_TYPES) errors.ticketTypes = `Tối đa ${MAX_TICKET_TYPES} hạng vé`
    const seen = new Set<string>()
    v.ticketTypes.forEach((t, i) => {
      validateTicket(t, `ticketTypes[${i}]`, errors)
      const name = t.name.trim().toLowerCase()
      if (name && seen.has(name)) errors[`ticketTypes[${i}].name`] = 'Trùng tên với hạng vé khác'
      seen.add(name)
    })
  }
  return errors
}

/**
 * Lỗi VALIDATION_FAILED từ BE → lỗi theo ô. `validTimeline` (@AssertTrue của EventRequest) không có ô riêng
 * nên gắn vào ô "Đóng bán".
 */
export function mapEventFieldErrors(fieldErrors: FieldErrors): FieldErrors {
  const { validTimeline, ...rest } = fieldErrors
  return validTimeline && !rest.saleEndsAt ? { ...rest, saleEndsAt: validTimeline } : rest
}

/**
 * Định dạng hiển thị dùng chung. Luôn theo kiểu Việt Nam và giờ Asia/Ho_Chi_Minh (xem CLAUDE.md),
 * kể cả khi máy người dùng đặt múi giờ khác.
 */
const TIME_ZONE = 'Asia/Ho_Chi_Minh'

const numberFormat = new Intl.NumberFormat('vi-VN')
const moneyFormat = new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' })
const dateFormat = new Intl.DateTimeFormat('vi-VN', {
  timeZone: TIME_ZONE,
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
})
const dateTimeFormat = new Intl.DateTimeFormat('vi-VN', {
  timeZone: TIME_ZONE,
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
})

/** 1200 → "1.200" */
export const formatNumber = (value: number) => numberFormat.format(value)

/** 350000 → "350.000 ₫" */
export const formatMoney = (value: number) => moneyFormat.format(value)

/** ISO UTC (hoặc Date) → "31/12/2026" theo giờ Việt Nam */
export const formatDate = (value: string | Date) => dateFormat.format(new Date(value))

/** ISO UTC (hoặc Date) → "31/12/2026, 20:00" theo giờ Việt Nam */
export const formatDateTime = (value: string | Date) => dateTimeFormat.format(new Date(value))

const partsFormat = new Intl.DateTimeFormat('vi-VN', {
  timeZone: TIME_ZONE,
  weekday: 'long',
  day: 'numeric',
  month: 'numeric',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
})

/**
 * Tách ngày giờ (giờ VN) thành từng phần để trình bày tự do, vd khối ngày trên thẻ sự kiện:
 * "2026-12-31T13:00:00Z" → { day: '31', month: '12', year: '2026', weekday: 'Thứ Năm', time: '20:00' }
 */
export function dateParts(value: string | Date) {
  const parts = Object.fromEntries(partsFormat.formatToParts(new Date(value)).map((p) => [p.type, p.value]))
  const weekday = String(parts.weekday ?? '')
  return {
    day: String(parts.day ?? ''),
    month: String(parts.month ?? ''),
    year: String(parts.year ?? ''),
    weekday: weekday.charAt(0).toUpperCase() + weekday.slice(1),
    time: `${parts.hour}:${parts.minute}`,
  }
}

/** Giá vé: 0 → "Miễn phí", null → "Chưa có giá". */
export const formatPrice = (value: number | null) =>
  value === null ? 'Chưa có giá' : value === 0 ? 'Miễn phí' : formatMoney(value)

const timeFormat = new Intl.DateTimeFormat('vi-VN', { timeZone: TIME_ZONE, hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' })
/** Giờ:phút:giây theo giờ VN, vd "20:05:09" (nhật ký soát vé). */
export const formatTime = (value: string | Date | number) => timeFormat.format(new Date(value))

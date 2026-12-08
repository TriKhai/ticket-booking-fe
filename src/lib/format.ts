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

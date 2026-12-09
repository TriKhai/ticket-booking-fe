import type { BookingStatus, BookingSummary } from '../../api/types'

/**
 * Trạng thái để HIỂN THỊ. BE chỉ đổi HELD → EXPIRED khi job quét (15 giây/lần), nên có lúc đơn đã quá giờ
 * mà vẫn là HELD. Lúc đó giữ chỗ đã vô hiệu (BE sẽ nhả vé, huỷ thì nhận 409) → FE coi luôn là hết hạn (D20).
 */
export function displayStatus(b: Pick<BookingSummary, 'status' | 'holdExpiresAt'>, now: number): BookingStatus {
  if (b.status === 'HELD' && remainingMs(b, now) <= 0) return 'EXPIRED'
  return b.status
}

/** Còn bao nhiêu ms giữ chỗ (âm = đã quá giờ). */
export const remainingMs = (b: Pick<BookingSummary, 'holdExpiresAt'>, now: number) =>
  new Date(b.holdExpiresAt).getTime() - now

/** 9:05 (phút:giây). Giữ chỗ chỉ 10 phút nên không cần giờ. */
export function formatCountdown(ms: number) {
  const total = Math.max(0, Math.ceil(ms / 1000))
  const m = Math.floor(total / 60)
  const s = total % 60
  return `${m}:${String(s).padStart(2, '0')}`
}

/** Câu cho trình đọc màn hình: chỉ đổi theo phút (đọc từng giây thì không nghe được gì khác). */
export function countdownSpoken(ms: number) {
  const minutes = Math.ceil(Math.max(0, ms) / 60_000)
  return minutes <= 1 ? 'Còn dưới 1 phút giữ chỗ' : `Còn khoảng ${minutes} phút giữ chỗ`
}

/**
 * Cấu hình BE (application.yml `app.booking.*`). BE chưa trả qua API (Cần BE B12) nên FE ghi lại ở đây
 * chỉ để HƯỚNG DẪN người dùng; BE vẫn là nơi chặn thật. Đổi cấu hình BE thì sửa theo.
 */
export const HOLD_MINUTES = 10
export const MAX_TICKETS_PER_USER = 8
/** HoldRequest.Item: @Max(10) – trần cứng của một dòng, dù maxPerOrder của hạng vé có lớn hơn. */
export const MAX_PER_LINE = 10

/**
 * Idempotency-Key cho một lần "Giữ chỗ" (D20). crypto.randomUUID chỉ có ở "secure context"
 * (https hoặc localhost); chạy qua http bằng IP LAN thì không có → tự tạo từ getRandomValues.
 */
export function newIdempotencyKey(): string {
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID()
  const bytes = crypto.getRandomValues(new Uint8Array(16))
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
}

/** Mã ngắn để người dùng nhắc tới đơn (8 ký tự đầu của UUID). */
export const shortId = (id: string) => `#${id.slice(0, 8).toUpperCase()}`

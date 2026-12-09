import type { ApiError } from '../../api/client'
import { isTechnicalError } from '../../lib/errors'

/** Độ dài tối đa của mã vé (CheckinRequest.code @Size(max = 64)). Mã thật dài 45 ký tự. */
export const MAX_CODE_LENGTH = 64

/** Kết quả một lần quét, hiển thị ở thẻ lớn và nhật ký. */
export type ScanOutcome =
  | { kind: 'admitted'; ticketTypeName: string; checkedInAt: string }
  | { kind: 'rejected'; reason: string; title: string; hint: string }
  | { kind: 'failed'; error: ApiError }

export type ScanEntry = { id: number; code: string; at: number; outcome: ScanOutcome }

/**
 * Lỗi nghiệp vụ khi soát → câu cho nhân viên ở cổng: ngắn, nói rõ phải làm gì.
 * Rẽ nhánh theo `code`, không theo câu chữ BE (D14).
 */
const REJECTION: Record<string, { title: string; hint: string }> = {
  INVALID_TICKET: { title: 'Vé không hợp lệ', hint: 'Mã sai hoặc đã bị sửa. Không cho vào.' },
  VALIDATION_FAILED: { title: 'Vé không hợp lệ', hint: 'Mã sai hoặc đã bị sửa. Không cho vào.' },
  TICKET_WRONG_EVENT: { title: 'Vé của sự kiện khác', hint: 'Vé thật nhưng không phải sự kiện này. Hướng dẫn khách tới đúng nơi.' },
  ALREADY_CHECKED_IN: { title: 'Vé đã được dùng', hint: 'Vé này đã vào cổng trước đó. Không cho vào lần nữa.' },
  TICKET_VOIDED: { title: 'Vé đã bị huỷ', hint: 'Đơn đã được hoàn tiền. Không cho vào.' },
}

/** Từ chối với lý do đã biết (mã lỗi BE, vd INVALID_TICKET). */
export function rejected(reason: string): ScanOutcome {
  return { kind: 'rejected', reason, ...(REJECTION[reason] ?? REJECTION.INVALID_TICKET) }
}

export function outcomeOfError(error: ApiError): ScanOutcome {
  if (error.status === 403) {
    return {
      kind: 'rejected',
      reason: 'FORBIDDEN',
      title: 'Bạn không được soát vé sự kiện này',
      hint: 'Có thể bạn vừa bị gỡ phân công. Liên hệ ban tổ chức.',
    }
  }
  if (!isTechnicalError(error) && REJECTION[error.code]) return rejected(error.code)
  return { kind: 'failed', error }
}

/** Mã chắc chắn sai, khỏi gọi BE. Mã thật chỉ gồm base64url và một dấu chấm. */
export function obviouslyInvalid(code: string): boolean {
  return code.length > MAX_CODE_LENGTH || !/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(code)
}

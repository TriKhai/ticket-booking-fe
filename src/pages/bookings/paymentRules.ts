/**
 * vnp_ResponseCode → câu cho người dùng (bảng mã trong tài liệu tích hợp VNPay 2.1.0).
 * Không hiện mã số lên giao diện (quy ước của dự án), chỉ hiện câu.
 */
const VNPAY_MESSAGE: Record<string, string> = {
  '07': 'Giao dịch bị nghi ngờ bất thường, ngân hàng đang kiểm tra.',
  '09': 'Thẻ hoặc tài khoản chưa đăng ký Internet Banking.',
  '10': 'Xác thực thông tin thẻ hoặc tài khoản sai quá 3 lần.',
  '11': 'Đã hết thời gian chờ thanh toán.',
  '12': 'Thẻ hoặc tài khoản đang bị khoá.',
  '13': 'Mã OTP không đúng.',
  '24': 'Bạn đã huỷ giao dịch.',
  '51': 'Tài khoản không đủ số dư.',
  '65': 'Tài khoản đã vượt hạn mức giao dịch trong ngày.',
  '75': 'Ngân hàng thanh toán đang bảo trì.',
  '79': 'Nhập sai mật khẩu thanh toán quá số lần cho phép.',
}

export const vnpayMessage = (code: string | null) =>
  (code && VNPAY_MESSAGE[code]) || 'Giao dịch không thành công.'

/** vnp_TxnRef (id đơn bỏ dấu "-", 32 ký tự hex, BE: payment/TxnRef) → UUID. Sai dạng → null. */
export function refToBookingId(ref: string | null): string | null {
  if (!ref || !/^[0-9a-fA-F]{32}$/.test(ref)) return null
  const s = ref.toLowerCase()
  return `${s.slice(0, 8)}-${s.slice(8, 12)}-${s.slice(12, 16)}-${s.slice(16, 20)}-${s.slice(20)}`
}

/** Chờ IPN tối đa bao lâu, hỏi lại bao lâu một lần (D21). */
export const CONFIRM_TIMEOUT_MS = 30_000
export const POLL_INTERVAL_MS = 2_000

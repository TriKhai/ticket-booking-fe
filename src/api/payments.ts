import { request } from './client'
import type { PaymentUrlResponse, VnpayReturnResponse } from './types'

/** API thanh toán (BE: payment/PaymentController, Mốc 4). */
export const paymentsApi = {
  /**
   * Link sang VNPay. Chỉ chủ đơn, đơn HELD và còn hạn; khác → 409 BOOKING_NOT_PAYABLE, đơn người khác → 404.
   * Gọi lại nhiều lần được: cùng một đơn luôn cùng vnp_TxnRef, VNPay coi là một giao dịch.
   */
  paymentUrl: (bookingId: string) =>
    request<PaymentUrlResponse>(`/bookings/${encodeURIComponent(bookingId)}/payment-url`, { method: 'POST' }),

  /**
   * Gửi NGUYÊN query VNPay gắn vào return URL (`?vnp_Amount=...&vnp_SecureHash=...`) cho BE kiểm chữ ký.
   * Không cần đăng nhập (permitAll). Không đổi gì trong DB.
   */
  verifyReturn: (vnpQuery: string, signal?: AbortSignal) =>
    request<VnpayReturnResponse>(`/payments/vnpay/return${vnpQuery}`, { signal, auth: false }),
}

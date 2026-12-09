import { useState } from 'react'
import { toApiError, type ApiError } from '../../api/client'
import { paymentsApi } from '../../api/payments'

export type PayError = { kind: 'not-payable' } | { kind: 'api'; error: ApiError }

/**
 * Nút "Thanh toán": xin link VNPay rồi chuyển hẳn trình duyệt sang đó (rời app, VNPay đưa về /payment/return).
 * `onNotPayable`: đơn vừa hết hạn / đã đổi trạng thái → tải lại đơn để giao diện đúng.
 */
export function usePay(bookingId: string, onNotPayable: () => void) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<PayError | null>(null)

  async function pay() {
    setBusy(true)
    setError(null)
    try {
      const { paymentUrl } = await paymentsApi.paymentUrl(bookingId)
      // Giữ busy = true: trang sắp bị thay bằng VNPay, không cho bấm lần nữa.
      window.location.assign(paymentUrl)
    } catch (e) {
      const apiError = toApiError(e)
      if (apiError.code === 'BOOKING_NOT_PAYABLE') {
        setError({ kind: 'not-payable' })
        onNotPayable()
      } else setError({ kind: 'api', error: apiError })
      setBusy(false)
    }
  }

  return { pay, busy, error }
}

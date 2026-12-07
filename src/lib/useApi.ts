import { useEffect, useRef, useState } from 'react'
import { toApiError, type ApiError } from '../api/client'

export type ApiState<T> =
  | { status: 'loading' }
  | { status: 'error'; error: ApiError }
  | { status: 'success'; data: T }

type Settled<T> = Exclude<ApiState<T>, { status: 'loading' }>

/**
 * Gọi API khi component hiện ra, và gọi lại mỗi khi `key` đổi. Trả về loading / error / success.
 *
 * `key` là chuỗi mô tả "dữ liệu nào": cùng key = cùng dữ liệu. Ví dụ:
 *   useApi('venues', (signal) => catalogApi.listVenues(signal))
 *   useApi(`my-events?page=${page}`, (signal) => organizerApi.list(page, signal))   // đổi trang → gọi lại
 *
 * - Kết quả được gắn với key đã sinh ra nó. Key đổi mà kết quả mới chưa về thì trạng thái là
 *   'loading' (tính ra lúc render, không cần setState trong effect).
 * - Request cũ bị huỷ (AbortController) khi key đổi hoặc component unmount, nên kết quả cũ về muộn
 *   không ghi đè kết quả mới (race condition).
 * - `reload()` gọi lại API với cùng key, vd sau khi tạo/sửa dữ liệu.
 */
export function useApi<T>(key: string, fetcher: (signal: AbortSignal) => Promise<T>) {
  const [reloadCount, setReloadCount] = useState(0)
  const requestKey = `${key}#${reloadCount}`
  const [result, setResult] = useState<{ key: string; state: Settled<T> } | null>(null)

  // Luôn giữ fetcher mới nhất mà không bắt effect chạy lại mỗi lần render (fetcher là hàm mới mỗi render).
  const fetcherRef = useRef(fetcher)
  useEffect(() => {
    fetcherRef.current = fetcher
  })

  useEffect(() => {
    const controller = new AbortController()
    fetcherRef.current(controller.signal)
      .then((data) => setResult({ key: requestKey, state: { status: 'success', data } }))
      .catch((error: unknown) => {
        if (controller.signal.aborted) return
        setResult({ key: requestKey, state: { status: 'error', error: toApiError(error) } })
      })
    return () => controller.abort()
  }, [requestKey])

  const state: ApiState<T> = result?.key === requestKey ? result.state : { status: 'loading' }
  return { ...state, reload: () => setReloadCount((n) => n + 1) }
}

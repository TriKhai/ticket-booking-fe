import { useEffect, useState } from 'react'

/**
 * Giờ hiện tại (ms), tự cập nhật mỗi `intervalMs`. Dùng cho đồng hồ đếm ngược.
 * `enabled = false` → dừng hẳn (không còn gì để đếm thì không chạy setInterval vô ích).
 */
export function useNow(intervalMs = 1000, enabled = true) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    if (!enabled) return
    const id = setInterval(() => setNow(Date.now()), intervalMs)
    return () => clearInterval(id)
  }, [intervalMs, enabled])
  return now
}

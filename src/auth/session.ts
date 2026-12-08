import { ApiError, send } from '../api/http'
import type { TokenResponse } from '../api/types'
import { tokenStore } from './tokenStore'

/**
 * Đổi refresh token lấy cặp token mới. Trả true nếu thành công, false nếu phiên đã hết (đã xoá token).
 * Lỗi mạng / 5xx thì ném lỗi và GIỮ phiên (BE tạm thời không gọi được không có nghĩa là bị đăng xuất).
 *
 * Vì sao phải cẩn thận: BE xoay vòng refresh token (mỗi token dùng 1 lần). Gửi lại token đã dùng thì
 * BE coi là bị đánh cắp và THU HỒI MỌI PHIÊN (AuthService.refresh). Nên không bao giờ được có 2 lời gọi
 * refresh cùng dùng một token:
 *
 * 1. Trong một tab: single-flight. Lời gọi đầu tạo Promise, mọi lời gọi tới trong lúc đó dùng chung Promise ấy.
 *    Chặn cả trường hợp nhiều request cùng 401 và StrictMode chạy effect khởi động 2 lần.
 * 2. Giữa các tab: Web Locks API. Các tab xếp hàng lấy khoá 'tb-auth-refresh'. Token được đọc TRONG khoá,
 *    nên tab đến sau luôn đọc refresh token mới nhất mà tab trước vừa lưu.
 */
let inFlight: Promise<boolean> | null = null

export function refreshSession(): Promise<boolean> {
  inFlight ??= withCrossTabLock(doRefresh).finally(() => {
    inFlight = null
  })
  return inFlight
}

async function doRefresh(): Promise<boolean> {
  const refreshToken = tokenStore.getRefreshToken()
  if (!refreshToken) return false

  try {
    const tokens = await send<TokenResponse>('/auth/refresh', {
      method: 'POST',
      body: { refreshToken },
    })
    tokenStore.save(tokens)
    return true
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) {
      tokenStore.clear() // INVALID_REFRESH_TOKEN: hết hạn, bị thu hồi (đổi role, đăng xuất nơi khác...)
      return false
    }
    throw error
  }
}

function withCrossTabLock<T>(task: () => Promise<T>): Promise<T> {
  // Web Locks chỉ có trong "secure context" (https hoặc localhost). Không có thì chỉ còn single-flight trong tab.
  if ('locks' in navigator) {
    return navigator.locks.request('tb-auth-refresh', task)
  }
  return task()
}

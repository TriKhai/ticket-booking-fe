import type { TokenResponse } from '../api/types'

/**
 * Nơi DUY NHẤT giữ token (quyết định D5 trong docs/DECISIONS.md):
 * - Access token (sống 15 phút): chỉ trong biến JS. F5 là mất, lấy lại bằng refresh token.
 * - Refresh token (sống 7 ngày): localStorage, để F5 / mở tab mới vẫn còn đăng nhập.
 *   localStorage dùng chung giữa các tab cùng origin → refresh phải có khoá giữa các tab (auth/session.ts).
 */
const REFRESH_TOKEN_KEY = 'tb.refreshToken'

let accessToken: string | null = null
const expiredListeners = new Set<() => void>()

export const tokenStore = {
  getAccessToken: () => accessToken,

  getRefreshToken: () => localStorage.getItem(REFRESH_TOKEN_KEY),

  save(tokens: TokenResponse) {
    accessToken = tokens.accessToken
    localStorage.setItem(REFRESH_TOKEN_KEY, tokens.refreshToken)
  },

  clear() {
    accessToken = null
    localStorage.removeItem(REFRESH_TOKEN_KEY)
  },

  /** client.ts gọi khi refresh thất bại giữa chừng (token hết hạn / bị thu hồi). */
  notifyExpired() {
    expiredListeners.forEach((listener) => listener())
  },

  /** AuthProvider đăng ký để biết phiên hết hạn. Trả về hàm huỷ đăng ký (dùng làm cleanup của useEffect). */
  onExpired(listener: () => void) {
    expiredListeners.add(listener)
    return () => {
      expiredListeners.delete(listener)
    }
  },
}

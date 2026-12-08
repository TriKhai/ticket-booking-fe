import type { TokenResponse } from '../api/types'

/**
 * Nơi DUY NHẤT giữ token (quyết định D5 trong docs/DECISIONS.md):
 * - Access token (sống 15 phút): chỉ trong biến JS. F5 là mất, lấy lại bằng refresh token.
 * - Refresh token (sống 7 ngày): localStorage, để F5 / mở tab mới vẫn còn đăng nhập.
 *   localStorage dùng chung giữa các tab cùng origin → refresh phải có khoá giữa các tab (auth/session.ts).
 */
const REFRESH_TOKEN_KEY = 'tb.refreshToken'

/**
 * Vì sao phiên kết thúc giữa chừng (BE trả 401 kèm code, D16):
 * - expired: hết hạn bình thường (refresh token cũng hết hạn).
 * - revoked: SESSION_REVOKED rồi refresh không cứu được: đăng nhập ở máy khác, đổi mật khẩu, bị hạ quyền.
 * - disabled: ACCOUNT_DISABLED, admin khoá tài khoản.
 */
export type SessionEndReason = 'expired' | 'revoked' | 'disabled'

let accessToken: string | null = null
const expiredListeners = new Set<(reason: SessionEndReason) => void>()
const renewedListeners = new Set<() => void>()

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

  /** client.ts gọi khi phiên kết thúc giữa chừng (refresh thất bại, hoặc tài khoản bị khoá). */
  notifyExpired(reason: SessionEndReason = 'expired') {
    expiredListeners.forEach((listener) => listener(reason))
  },

  /** AuthProvider đăng ký để biết phiên kết thúc. Trả về hàm huỷ đăng ký (dùng làm cleanup của useEffect). */
  onExpired(listener: (reason: SessionEndReason) => void) {
    expiredListeners.add(listener)
    return () => {
      expiredListeners.delete(listener)
    }
  },

  /**
   * client.ts gọi khi BE báo SESSION_REVOKED nhưng refresh vẫn thành công: thường là vừa được ĐỔI ROLE
   * (nâng quyền không thu hồi refresh token). Token mới mang role mới → AuthProvider tải lại /users/me.
   */
  notifyRenewed() {
    renewedListeners.forEach((listener) => listener())
  },

  onRenewed(listener: () => void) {
    renewedListeners.add(listener)
    return () => {
      renewedListeners.delete(listener)
    }
  },
}

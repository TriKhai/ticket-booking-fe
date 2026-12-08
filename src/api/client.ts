import { refreshSession } from '../auth/session'
import { tokenStore } from '../auth/tokenStore'
import { ApiError, send, type SendOptions } from './http'

// Giữ đường import cũ: mọi nơi import ApiError / toApiError từ 'api/client'.
export { ApiError, toApiError } from './http'

/** Những lần refresh thất bại đã được báo cho AuthProvider (WeakSet: Promise cũ tự được dọn khi không còn ai giữ). */
const expiredNotified = new WeakSet<Promise<boolean>>()
/** Tương tự cho "đã báo tải lại user" sau SESSION_REVOKED + refresh thành công. */
const renewedNotified = new WeakSet<Promise<boolean>>()

export type RequestOptions = SendOptions & {
  /** Mặc định true: gắn access token và tự refresh khi gặp 401. Đặt false cho các API /auth/*. */
  auth?: boolean
}

/**
 * Hàm gọi BE cho toàn bộ app. Component không gọi fetch trực tiếp mà đi qua các module trong src/api/.
 *
 * Với API cần đăng nhập:
 *   gửi kèm token ─► 401? ─► refreshSession() (single-flight) ─► gửi lại ĐÚNG 1 lần với token mới
 *                              └─ refresh thất bại ─► báo phiên hết hạn (AuthProvider đưa về /login)
 *
 * BE gắn code vào 401 (D16):
 *   ACCOUNT_DISABLED ─► KHÔNG refresh (BE đã thu hồi hết), xoá phiên, báo "bị khoá".
 *   SESSION_REVOKED  ─► vẫn thử refresh: đổi role thì refresh được (role mới) → báo AuthProvider tải lại user;
 *                       đăng nhập ở máy khác / đổi mật khẩu thì refresh hỏng → báo "phiên bị thay thế".
 *   TOKEN_EXPIRED, không có code ─► refresh như thường.
 */
export async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { auth = true, ...sendOptions } = options
  if (!auth) return send<T>(path, sendOptions)

  const tokenUsed = tokenStore.getAccessToken()
  try {
    return await send<T>(path, withToken(sendOptions, tokenUsed))
  } catch (error) {
    if (!(error instanceof ApiError) || error.status !== 401) throw error
    if (!tokenStore.getRefreshToken()) throw error // chưa đăng nhập: 401 là đúng, trả cho người gọi

    if (error.code === 'ACCOUNT_DISABLED') {
      // Xoá token trước rồi mới báo: các request khác cùng gặp 401 lúc này thấy hết refresh token → không báo lặp.
      tokenStore.clear()
      tokenStore.notifyExpired('disabled')
      throw error
    }

    // Trong lúc request này chạy, một request khác có thể đã refresh xong → dùng luôn token mới, không refresh nữa.
    const currentToken = tokenStore.getAccessToken()
    const alreadyRefreshed = currentToken !== null && currentToken !== tokenUsed
    let ok = true
    if (!alreadyRefreshed) {
      const refreshing = refreshSession() // các request cùng lúc nhận CÙNG một Promise (single-flight)
      ok = await refreshing
      // Nhiều request cùng thất bại vì một lần refresh hỏng → chỉ báo hết phiên 1 lần (tránh điều hướng /login nhiều lần).
      if (!ok && !expiredNotified.has(refreshing)) {
        expiredNotified.add(refreshing)
        tokenStore.notifyExpired(error.code === 'SESSION_REVOKED' ? 'revoked' : 'expired')
      }
      if (ok && error.code === 'SESSION_REVOKED' && !renewedNotified.has(refreshing)) {
        renewedNotified.add(refreshing)
        tokenStore.notifyRenewed()
      }
    }
    if (!ok) {
      throw new ApiError(401, {
        code: 'SESSION_EXPIRED',
        detail: 'Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại',
      })
    }
    return send<T>(path, withToken(sendOptions, tokenStore.getAccessToken()))
  }
}

function withToken(options: SendOptions, token: string | null): SendOptions {
  if (!token) return options
  return { ...options, headers: { ...options.headers, Authorization: `Bearer ${token}` } }
}

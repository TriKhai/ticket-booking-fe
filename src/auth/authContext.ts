import { createContext, useContext } from 'react'
import type { LoginRequest, RegisterRequest, UserResponse } from '../api/types'
import type { SessionEndReason } from './tokenStore'

/**
 * - loading:       đang khôi phục phiên lúc mở app (có refresh token trong localStorage)
 * - anonymous:     chưa đăng nhập
 * - authenticated: đã đăng nhập, `user` chắc chắn khác null
 */
export type AuthStatus = 'loading' | 'anonymous' | 'authenticated'

export type AuthContextValue = {
  status: AuthStatus
  user: UserResponse | null
  /**
   * Vì sao phiên vừa kết thúc giữa chừng (trang đăng nhập hiện lý do). null khi đăng nhập lại / tự đăng xuất.
   * Giữ ở đây chứ không trong location.state: lúc phiên kết thúc, RequireRole cũng tự chuyển về /login
   * (Navigate replace) và có thể đè mất state của lần navigate kèm lý do.
   */
  endReason: SessionEndReason | null
  /** Ném ApiError nếu thất bại (sai mật khẩu, lỗi validation...) để form tự hiển thị. */
  login: (body: LoginRequest) => Promise<void>
  register: (body: RegisterRequest) => Promise<void>
  logout: () => Promise<void>
  /**
   * Hỏi lại /users/me (vd vừa được admin đổi role). Token cũ bị BE thu hồi (SESSION_REVOKED) thì client.ts tự refresh
   * lấy token mang role mới. Không ném lỗi: thất bại thì giữ nguyên user hiện tại.
   */
  reloadUser: () => Promise<void>
}

export const AuthContext = createContext<AuthContextValue | null>(null)

export function useAuth(): AuthContextValue {
  const value = useContext(AuthContext)
  if (!value) throw new Error('useAuth() phải được gọi bên trong <AuthProvider>')
  return value
}

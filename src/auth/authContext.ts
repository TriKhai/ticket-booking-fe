import { createContext, useContext } from 'react'
import type { LoginRequest, RegisterRequest, UserResponse } from '../api/types'

/**
 * - loading:       đang khôi phục phiên lúc mở app (có refresh token trong localStorage)
 * - anonymous:     chưa đăng nhập
 * - authenticated: đã đăng nhập, `user` chắc chắn khác null
 */
export type AuthStatus = 'loading' | 'anonymous' | 'authenticated'

export type AuthContextValue = {
  status: AuthStatus
  user: UserResponse | null
  /** Ném ApiError nếu thất bại (sai mật khẩu, lỗi validation...) để form tự hiển thị. */
  login: (body: LoginRequest) => Promise<void>
  register: (body: RegisterRequest) => Promise<void>
  logout: () => Promise<void>
}

export const AuthContext = createContext<AuthContextValue | null>(null)

export function useAuth(): AuthContextValue {
  const value = useContext(AuthContext)
  if (!value) throw new Error('useAuth() phải được gọi bên trong <AuthProvider>')
  return value
}

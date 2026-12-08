import { request } from './client'
import type { LoginRequest, RegisterRequest, TokenResponse, UserResponse } from './types'

/**
 * API xác thực (BE: auth/AuthController, user/UserController).
 * Các API /auth/* đặt auth: false: không gắn token, và 401 ở đây (vd sai mật khẩu) KHÔNG được kích hoạt refresh.
 * /auth/refresh không nằm ở đây mà ở auth/session.ts (cần single-flight).
 */
export const authApi = {
  register: (body: RegisterRequest) =>
    request<TokenResponse>('/auth/register', { method: 'POST', body, auth: false }),

  login: (body: LoginRequest) =>
    request<TokenResponse>('/auth/login', { method: 'POST', body, auth: false }),

  logout: (refreshToken: string) =>
    request<void>('/auth/logout', { method: 'POST', body: { refreshToken }, auth: false }),

  me: (signal?: AbortSignal) => request<UserResponse>('/users/me', { signal }),
}

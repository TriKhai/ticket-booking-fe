import { request } from './client'
import type {
  ChangePasswordRequest,
  ForgotPasswordRequest,
  LoginRequest,
  RegisterRequest,
  ResetPasswordRequest,
  TokenResponse,
  UpdateProfileRequest,
  UserResponse,
} from './types'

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

  updateProfile: (body: UpdateProfileRequest) => request<UserResponse>('/users/me', { method: 'PUT', body }),

  /** Trả cặp token MỚI cho máy này (BE thu hồi mọi phiên cũ, kể cả phiên đang dùng). Gọi qua useAuth().changePassword. */
  changePassword: (body: ChangePasswordRequest) =>
    request<TokenResponse>('/users/me/password', { method: 'PUT', body }),

  /** Luôn 204 dù email có tồn tại hay không (BE không cho dò email). */
  forgotPassword: (body: ForgotPasswordRequest) =>
    request<void>('/auth/forgot-password', { method: 'POST', body, auth: false }),

  resetPassword: (body: ResetPasswordRequest) =>
    request<void>('/auth/reset-password', { method: 'POST', body, auth: false }),
}

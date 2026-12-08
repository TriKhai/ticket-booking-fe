import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router'
import { authApi } from '../api/auth'
import type { LoginRequest, RegisterRequest, TokenResponse, UserResponse } from '../api/types'
import { loginPath } from './access'
import { AuthContext, type AuthContextValue, type AuthStatus } from './authContext'
import { refreshSession } from './session'
import { tokenStore } from './tokenStore'

/** Trạng thái truyền qua navigate('/login', { state }) để trang login hiện lý do. */
export type LoginRedirectState = { reason: 'expired' }

/**
 * Giữ "ai đang đăng nhập" cho cả app. Đặt ở route gốc (router.tsx) để dùng được useNavigate.
 * Token không nằm ở đây mà ở tokenStore; ở đây chỉ có thông tin user để giao diện hiển thị.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const navigate = useNavigate()
  const [user, setUser] = useState<UserResponse | null>(null)
  const [status, setStatus] = useState<AuthStatus>(() =>
    tokenStore.getRefreshToken() ? 'loading' : 'anonymous',
  )

  // Mở app / F5: access token đã mất (chỉ nằm trong bộ nhớ) → dùng refresh token lấy lại, rồi hỏi /users/me.
  // StrictMode chạy effect này 2 lần ở dev: lần 2 dùng chung Promise của lần 1 nhờ single-flight.
  useEffect(() => {
    if (!tokenStore.getRefreshToken()) return
    let cancelled = false
    refreshSession()
      .then((ok) => (ok ? authApi.me() : null))
      .then((me) => {
        if (cancelled) return
        setUser(me)
        setStatus(me ? 'authenticated' : 'anonymous')
      })
      .catch(() => {
        // Lỗi mạng / BE tắt: coi như chưa đăng nhập nhưng GIỮ refresh token, BE lên lại thì F5 là vào lại được.
        if (!cancelled) setStatus('anonymous')
      })
    return () => {
      cancelled = true
    }
  }, [])

  // Phiên hết hạn giữa chừng (client.ts refresh thất bại) → về trang đăng nhập kèm lý do,
  // và nhớ trang đang đứng (?next=) để đăng nhập lại xong quay về đúng chỗ.
  useEffect(
    () =>
      tokenStore.onExpired(() => {
        setUser(null)
        setStatus('anonymous')
        navigate(loginPath(window.location.pathname + window.location.search), {
          state: { reason: 'expired' } satisfies LoginRedirectState,
        })
      }),
    [navigate],
  )

  const startSession = useCallback(async (tokens: TokenResponse) => {
    tokenStore.save(tokens)
    try {
      setUser(await authApi.me())
      setStatus('authenticated')
    } catch (error) {
      tokenStore.clear() // có token mà không lấy được user thì không coi là đăng nhập
      throw error
    }
  }, [])

  const login = useCallback(
    async (body: LoginRequest) => startSession(await authApi.login(body)),
    [startSession],
  )

  const register = useCallback(
    async (body: RegisterRequest) => startSession(await authApi.register(body)),
    [startSession],
  )

  const logout = useCallback(async () => {
    const refreshToken = tokenStore.getRefreshToken()
    tokenStore.clear()
    setUser(null)
    setStatus('anonymous')
    navigate('/')
    // Báo BE thu hồi refresh token. Lỗi cũng bỏ qua: phía máy này đã xoá token rồi.
    if (refreshToken) await authApi.logout(refreshToken).catch(() => undefined)
  }, [navigate])

  const value = useMemo<AuthContextValue>(
    () => ({ status, user, login, register, logout }),
    [status, user, login, register, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

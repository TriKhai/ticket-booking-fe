import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router'
import { authApi } from '../api/auth'
import type { ChangePasswordRequest, LoginRequest, RegisterRequest, TokenResponse, UserResponse } from '../api/types'
import { loginPath } from './access'
import { AuthContext, type AuthContextValue, type AuthStatus } from './authContext'
import { refreshSession } from './session'
import { tokenStore, type SessionEndReason } from './tokenStore'

/**
 * Giữ "ai đang đăng nhập" cho cả app. Đặt ở route gốc (router.tsx) để dùng được useNavigate.
 * Token không nằm ở đây mà ở tokenStore; ở đây chỉ có thông tin user để giao diện hiển thị.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const navigate = useNavigate()
  const [user, setUser] = useState<UserResponse | null>(null)
  const [endReason, setEndReason] = useState<SessionEndReason | null>(null)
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
      tokenStore.onExpired((reason) => {
        setEndReason(reason)
        setUser(null)
        setStatus('anonymous')
        navigate(loginPath(window.location.pathname + window.location.search))
      }),
    [navigate],
  )

  const startSession = useCallback(async (tokens: TokenResponse) => {
    tokenStore.save(tokens)
    try {
      setUser(await authApi.me())
      setStatus('authenticated')
      setEndReason(null)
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
    setEndReason(null)
    navigate('/')
    // Báo BE thu hồi refresh token. Lỗi cũng bỏ qua: phía máy này đã xoá token rồi.
    if (refreshToken) await authApi.logout(refreshToken).catch(() => undefined)
  }, [navigate])

  const reloadUser = useCallback(async () => {
    try {
      setUser(await authApi.me())
    } catch {
      // Phiên hết hạn thì onExpired ở trên đã xử lý; lỗi mạng thì giữ user cũ.
    }
  }, [])

  // Vừa được đổi role (BE: SESSION_REVOKED rồi refresh thành công) → hỏi lại /users/me để menu, quyền vào trang
  // đổi theo ngay, không cần đăng xuất. Lỗi thì bỏ qua: request sau sẽ tự xử lý 401 như thường.
  useEffect(
    () =>
      tokenStore.onRenewed(() => {
        void reloadUser()
      }),
    [reloadUser],
  )

  const updateProfile = useCallback(async (fullName: string) => {
    setUser(await authApi.updateProfile({ fullName }))
  }, [])

  const changePassword = useCallback(async (body: ChangePasswordRequest) => {
    tokenStore.save(await authApi.changePassword(body))
  }, [])

  const value = useMemo<AuthContextValue>(
    () => ({ status, user, endReason, login, register, logout, reloadUser, updateProfile, changePassword }),
    [status, user, endReason, login, register, logout, reloadUser, updateProfile, changePassword],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

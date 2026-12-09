import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import type { Role } from '../api/types'
import { useAuth } from '../auth/authContext'
import { IconAlert } from '../components/icons'
import { Button } from '../components/ui/Button'
import { buttonClass } from '../components/ui/buttonClass'
import { ROLE_LABEL } from '../lib/labels'

/**
 * Đã đăng nhập nhưng role không được vào trang này (RequireRole hiển thị).
 * Vừa được admin đổi role thì token cũ vẫn mang role cũ: hỏi lại /users/me một lần khi trang hiện
 * (BE trả SESSION_REVOKED → client tự refresh lấy role mới). Đúng role mới thì RequireRole tự mở trang, không cần đăng xuất.
 */
export function ForbiddenPage({ role }: { role: Role }) {
  const { reloadUser } = useAuth()
  const [checking, setChecking] = useState(false)

  useEffect(() => {
    void reloadUser()
  }, [reloadUser])

  async function recheck() {
    setChecking(true)
    await reloadUser()
    setChecking(false)
  }

  return (
    <div className="mx-auto flex max-w-md flex-col items-center py-12 text-center">
      <span className="grid size-14 place-items-center rounded-2xl bg-accent-soft text-accent">
        <IconAlert className="size-7" />
      </span>
      <h1 className="mt-6 text-3xl font-extrabold tracking-tight text-balance">Bạn không có quyền vào trang này</h1>
      <p className="mt-3 text-muted">
        Tài khoản của bạn đang là <strong className="text-ink">{ROLE_LABEL[role]}</strong>. Nếu bạn vừa được cấp quyền
        mới, bấm "Kiểm tra lại quyền".
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-2">
        <Button variant="secondary" onClick={() => void recheck()} loading={checking}>
          Kiểm tra lại quyền
        </Button>
        <Link to="/" className={buttonClass()}>
          Về trang chủ
        </Link>
      </div>
    </div>
  )
}

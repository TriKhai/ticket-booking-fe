import { Link } from 'react-router'
import type { Role } from '../api/types'
import { IconAlert } from '../components/icons'
import { buttonClass } from '../components/ui/buttonClass'
import { ROLE_LABEL } from '../lib/labels'

/** Đã đăng nhập nhưng role không được vào trang này (RequireRole hiển thị). */
export function ForbiddenPage({ role }: { role: Role }) {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center py-12 text-center">
      <span className="grid size-14 place-items-center rounded-2xl bg-accent-soft text-accent">
        <IconAlert className="size-7" />
      </span>
      <h1 className="mt-6 text-3xl font-extrabold tracking-tight text-balance">Bạn không có quyền vào trang này</h1>
      <p className="mt-3 text-muted">
        Tài khoản của bạn đang là <strong className="text-ink">{ROLE_LABEL[role]}</strong>. Nếu bạn vừa được cấp quyền
        mới, hãy đăng xuất rồi đăng nhập lại để quyền có hiệu lực.
      </p>
      <Link to="/" className={`${buttonClass()} mt-8`}>
        Về trang chủ
      </Link>
    </div>
  )
}

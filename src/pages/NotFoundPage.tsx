import { Link } from 'react-router'
import { buttonClass } from '../components/ui/buttonClass'

/** URL không khớp route nào. Vẽ một cuống vé bị xé có số 404. */
export function NotFoundPage() {
  return (
    <div className="flex flex-col items-center py-10 text-center">
      <div className="relative -rotate-3 rounded-2xl border-2 border-dashed border-on-stub/30 bg-stub px-10 py-6 text-on-stub shadow-ticket">
        <span aria-hidden="true" className="absolute top-1/2 -left-3.5 size-7 -translate-y-1/2 rounded-full bg-paper" />
        <span aria-hidden="true" className="absolute top-1/2 -right-3.5 size-7 -translate-y-1/2 rounded-full bg-paper" />
        <p className="text-sm font-semibold opacity-75">Mã vé</p>
        <p className="text-6xl font-extrabold tracking-tight tabular-nums">404</p>
      </div>
      <h1 className="mt-10 text-3xl font-extrabold tracking-tight">Không tìm thấy trang này</h1>
      <p className="mt-2 max-w-md text-muted">Đường dẫn có thể đã gõ sai, hoặc trang đã bị gỡ.</p>
      <Link to="/" className={`${buttonClass()} mt-8`}>
        Về trang chủ
      </Link>
    </div>
  )
}

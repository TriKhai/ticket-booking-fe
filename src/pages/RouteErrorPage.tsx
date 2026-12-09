import { Link, useRouteError } from 'react-router'
import { IconWarning } from '../components/icons'
import { Button } from '../components/ui/Button'
import { buttonClass } from '../components/ui/buttonClass'

/**
 * Lỗi xảy ra khi tải hoặc vẽ một trang (errorElement trong router.tsx, nằm trong Layout nên vẫn còn menu).
 * Hay gặp nhất từ khi tách code theo trang (P1): tải file JS của trang thất bại, do mạng chập chờn
 * hoặc web vừa được cập nhật (tên file cũ có mã băm đã bị thay). Tải lại trang là hết.
 * Không hiện câu lỗi kỹ thuật (CLAUDE.md), chỉ nói người dùng cần làm gì.
 */
export function RouteErrorPage() {
  const error = useRouteError()
  const loadFailed = isChunkLoadError(error)

  return (
    <div className="mx-auto flex max-w-md flex-col items-center py-12 text-center">
      <span className="grid size-14 place-items-center rounded-2xl bg-warn-soft text-warn">
        <IconWarning className="size-7" />
      </span>
      <h1 className="mt-6 text-3xl font-extrabold tracking-tight text-balance">
        {loadFailed ? 'Chưa tải được trang này' : 'Trang này đang gặp sự cố'}
      </h1>
      <p className="mt-3 text-muted">
        {loadFailed
          ? 'Có thể mạng đang chập chờn, hoặc trang web vừa được cập nhật. Bạn hãy tải lại trang.'
          : 'Đã có lỗi khi hiển thị trang. Bạn thử tải lại trang; nếu vẫn lỗi, hãy quay lại sau ít phút.'}
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-2">
        <Button onClick={() => window.location.reload()}>Tải lại trang</Button>
        <Link to="/" reloadDocument className={buttonClass({ variant: 'secondary' })}>
          Về trang chủ
        </Link>
      </div>
    </div>
  )
}

/**
 * `import()` thất bại: mỗi trình duyệt báo một câu khác nhau (Chrome / Firefox / Safari),
 * nên nhận ra theo câu chữ. Chỉ dùng để chọn lời nhắn, không hiện câu này ra giao diện.
 */
function isChunkLoadError(error: unknown) {
  if (!(error instanceof Error)) return false
  return /dynamically imported module|module script failed|error loading dynamically imported module|Unable to preload CSS/i.test(
    error.message,
  )
}

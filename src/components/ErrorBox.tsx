import type { ApiError } from '../api/client'
import { IconAlert } from './icons'
import { Button } from './ui/Button'

type Props = { error: ApiError; onRetry?: () => void }

/** Hiển thị lỗi API thống nhất: câu thông báo + mã lỗi (để dễ đối chiếu với ErrorCode của BE). */
export function ErrorBox({ error, onRetry }: Props) {
  const backendDown = error.code === 'NETWORK_ERROR' || error.status >= 500

  return (
    <div role="alert" className="flex gap-3 rounded-xl border border-danger-line bg-danger-soft p-4 text-sm">
      <IconAlert className="mt-0.5 size-5 shrink-0 text-danger" />
      <div className="min-w-0 flex-1">
        <p className="font-semibold text-ink">{error.message}</p>
        {backendDown && (
          <p className="mt-1 text-muted">
            Không kết nối được máy chủ. Kiểm tra BE đã chạy chưa: trong thư mục <code>ticket-booking</code> chạy{' '}
            <code>./run.sh</code>.
          </p>
        )}
        <p className="mt-1 text-muted">
          Mã lỗi: <code className="font-mono text-xs">{error.code}</code>
        </p>
        {onRetry && (
          <Button variant="secondary" size="sm" onClick={onRetry} className="mt-3">
            Thử lại
          </Button>
        )}
      </div>
    </div>
  )
}

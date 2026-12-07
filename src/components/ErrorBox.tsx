import type { ApiError } from '../api/client'

type Props = { error: ApiError; onRetry?: () => void }

/** Hiển thị lỗi API thống nhất: câu thông báo + mã lỗi (để dễ đối chiếu với ErrorCode của BE). */
export function ErrorBox({ error, onRetry }: Props) {
  const backendDown = error.code === 'NETWORK_ERROR' || error.status >= 500

  return (
    <div role="alert" className="rounded-md border border-red-200 bg-red-50 p-4 text-sm text-red-800">
      <p className="font-medium">{error.message}</p>
      <p className="mt-1 text-red-600">Mã lỗi: {error.code}</p>
      {backendDown && (
        <p className="mt-2">
          BE đã chạy chưa? Trong thư mục <code>ticket-booking</code> chạy <code>./run.sh</code>.
        </p>
      )}
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-3 rounded bg-red-600 px-3 py-1.5 text-white hover:bg-red-700"
        >
          Thử lại
        </button>
      )}
    </div>
  )
}

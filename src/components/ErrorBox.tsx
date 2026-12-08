import type { ApiError } from '../api/client'
import { isTechnicalError, userMessage } from '../lib/errors'
import { Notice } from './Notice'
import { Button } from './ui/Button'

type Props = { error: ApiError; onRetry?: () => void; className?: string }

/**
 * Hiện lỗi API theo D14:
 * - Lỗi kỹ thuật (HTTP_xxx, 5xx, mất mạng...) → cảnh báo VÀNG, câu dễ hiểu, không lộ câu chữ / mã lỗi của server.
 * - Lỗi nghiệp vụ (BE có code riêng) → ĐỎ, dùng câu BE viết cho người dùng.
 * Mã lỗi không hiện lên giao diện; code vẫn dùng để rẽ nhánh xử lý.
 */
export function ErrorBox({ error, onRetry, className }: Props) {
  const technical = isTechnicalError(error)
  return (
    <Notice
      tone={technical ? 'warning' : 'error'}
      title={technical ? 'Chưa thực hiện được lúc này' : userMessage(error)}
      className={className}
      action={
        onRetry && (
          <Button variant="secondary" size="sm" onClick={onRetry}>
            Thử lại
          </Button>
        )
      }
    >
      {technical && userMessage(error)}
    </Notice>
  )
}

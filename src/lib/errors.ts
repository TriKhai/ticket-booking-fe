import type { ApiError } from '../api/client'

/**
 * Phân loại lỗi để chọn cách hiện (D14).
 *
 * - Lỗi NGHIỆP VỤ: BE trả `code` riêng (EMAIL_ALREADY_USED, EVENT_NOT_EDITABLE...) và câu `detail` viết cho người dùng.
 *   → hiện màu đỏ, dùng câu của BE.
 * - Lỗi KỸ THUẬT: không phải lỗi của người dùng, câu chữ của server là để lập trình viên đọc
 *   (vd Spring: "No static resource api/v1/events." khi BE chưa có endpoint).
 *   → hiện cảnh báo vàng bằng câu dễ hiểu, KHÔNG hiện câu chữ / mã lỗi của server.
 */
export function isTechnicalError(error: ApiError): boolean {
  return (
    error.status >= 500 ||
    error.code === 'NETWORK_ERROR' ||
    error.code === 'UNKNOWN' ||
    error.code === 'INTERNAL_ERROR' ||
    /^HTTP_\d+$/.test(error.code) // BE không gắn code (lỗi mặc định của Spring) → http.ts tự đặt HTTP_<status>
  )
}

/** Câu hiển thị cho người dùng, dùng được cả khi tải dữ liệu lẫn khi lưu. */
export function userMessage(error: ApiError): string {
  if (error.code === 'NETWORK_ERROR') return 'Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại.'
  if (isTechnicalError(error)) return 'Hệ thống đang bận hoặc đang được cập nhật. Vui lòng thử lại sau ít phút.'
  return error.message
}

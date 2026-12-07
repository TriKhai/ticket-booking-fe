import type { ProblemDetail } from './types'

/** Mọi API của BE đều nằm dưới prefix này. Dev: Vite proxy chuyển /api sang localhost:8080. */
const BASE_URL = '/api/v1'

/** Lỗi thống nhất cho mọi lời gọi API. Component chỉ cần đọc `code`, `message`, `fieldErrors`. */
export class ApiError extends Error {
  readonly status: number
  readonly code: string
  readonly fieldErrors: Record<string, string>

  constructor(status: number, problem: ProblemDetail) {
    super(problem.detail ?? `Máy chủ trả lỗi ${status}`)
    this.name = 'ApiError'
    this.status = status
    this.code = problem.code ?? `HTTP_${status}`
    this.fieldErrors = problem.errors ?? {}
  }
}

/** Đổi lỗi bất kỳ (kể cả lỗi lạ) thành ApiError để UI chỉ phải xử lý một kiểu. */
export function toApiError(error: unknown): ApiError {
  if (error instanceof ApiError) return error
  const detail = error instanceof Error ? error.message : String(error)
  return new ApiError(0, { code: 'UNKNOWN', detail })
}

type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'

type RequestOptions = {
  method?: HttpMethod
  body?: unknown
  signal?: AbortSignal
}

/**
 * Hàm DUY NHẤT gọi fetch tới BE. Component không gọi fetch trực tiếp mà đi qua các module trong src/api/.
 * F1 (đăng nhập) sẽ thêm vào đây: gắn header Authorization và tự refresh token khi gặp 401.
 */
export async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = 'GET', body, signal } = options

  const headers: Record<string, string> = { Accept: 'application/json' }
  if (body !== undefined) headers['Content-Type'] = 'application/json'

  let response: Response
  try {
    response = await fetch(BASE_URL + path, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal,
    })
  } catch (error) {
    if (signal?.aborted) throw error // component đã unmount: không phải lỗi thật
    throw new ApiError(0, { code: 'NETWORK_ERROR', detail: 'Không kết nối được tới máy chủ' })
  }

  if (response.status === 204) return undefined as T

  // Lỗi từ BE luôn là ProblemDetail (JSON). Nếu body rỗng/không phải JSON (vd proxy không tới được BE) thì data = null.
  const data: unknown = await response.json().catch(() => null)

  if (!response.ok) {
    throw new ApiError(response.status, (data ?? {}) as ProblemDetail)
  }
  return data as T
}

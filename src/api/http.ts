import type { ProblemDetail } from './types'

/**
 * Tầng thấp nhất: gửi HTTP tới BE và đổi lỗi thành ApiError. KHÔNG biết gì về đăng nhập.
 * Phần lớn code dùng `request` trong client.ts (có gắn token + tự refresh). File này tách riêng
 * để auth/session.ts gọi /auth/refresh mà không import vòng tròn với client.ts.
 *
 *   http.ts  ◄──  auth/session.ts  ◄──  client.ts  ◄──  api/<module>.ts  ◄──  pages
 */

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

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'

export type SendOptions = {
  method?: HttpMethod
  body?: unknown
  signal?: AbortSignal
  headers?: Record<string, string>
  /** 'blob': đọc body thành Blob (vd ảnh QR PNG) thay vì JSON. Lỗi vẫn đọc ProblemDetail JSON như thường. */
  responseType?: 'json' | 'blob'
}

export async function send<T>(path: string, options: SendOptions = {}): Promise<T> {
  const { method = 'GET', body, signal, headers: extraHeaders, responseType = 'json' } = options

  const headers: Record<string, string> = { Accept: 'application/json', ...extraHeaders }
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
  if (response.ok && responseType === 'blob') return (await response.blob()) as T

  // Lỗi từ BE thường là ProblemDetail (JSON). Body rỗng/không phải JSON thì data = null, ví dụ:
  // proxy không tới được BE (502), hoặc JWT hết hạn (401 do Spring Security trả, không có body).
  const data: unknown = await response.json().catch(() => null)

  if (!response.ok) {
    throw new ApiError(response.status, (data ?? {}) as ProblemDetail)
  }
  return data as T
}

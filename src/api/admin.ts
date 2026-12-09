import { request } from './client'
import { toQuery, triState } from './query'
import type {
  AdminEventDetail,
  AdminEventSearchParams,
  AdminEventSummary,
  AdminStatsResponse,
  AdminUserResponse,
  AdminUserSearchParams,
  ChangeRoleRequest,
  EnabledRequest,
  PageResponse,
  UserResponse,
} from './types'

/**
 * API quản trị (BE: admin/AdminStatsController, user/AdminUserController, event/AdminEventController). Cần ADMIN.
 * Địa điểm và thể loại (/admin/venues, /admin/categories) nằm ở catalog.ts cùng chỗ với API công khai.
 */
export const adminApi = {
  stats: (signal?: AbortSignal) => request<AdminStatsResponse>('/admin/stats', { signal }),

  // ---------- Người dùng
  searchUsers: (params: AdminUserSearchParams = {}, signal?: AbortSignal) =>
    request<PageResponse<AdminUserResponse>>(`/admin/users${toQuery({ ...params, enabled: triState(params.enabled) })}`, { signal }),

  /** 400 ROLE_NOT_ASSIGNABLE: cấp ADMIN, hoặc đổi role của một ADMIN. 404 RESOURCE_NOT_FOUND: không có user. */
  changeRole: (userId: string, body: ChangeRoleRequest) =>
    request<UserResponse>(`/admin/users/${userId}/role`, { method: 'PUT', body }),

  /** Khoá → BE đá mọi phiên của người đó ngay. 400 USER_NOT_MODIFIABLE: tài khoản ADMIN. */
  setEnabled: (userId: string, body: EnabledRequest) =>
    request<AdminUserResponse>(`/admin/users/${userId}/enabled`, { method: 'PUT', body }),

  // ---------- Sự kiện
  searchEvents: (params: AdminEventSearchParams = {}, signal?: AbortSignal) =>
    request<PageResponse<AdminEventSummary>>(`/admin/events${toQuery(params)}`, { signal }),

  getEvent: (id: string, signal?: AbortSignal) =>
    request<AdminEventDetail>(`/admin/events/${encodeURIComponent(id)}`, { signal }),

  /** Buộc huỷ (mọi trạng thái trừ đã huỷ). 409 INVALID_STATUS_TRANSITION: đã huỷ rồi. */
  cancelEvent: (id: string) => request<AdminEventDetail>(`/admin/events/${id}/cancel`, { method: 'POST' }),
}

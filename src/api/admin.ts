import { request } from './client'
import type { ChangeRoleRequest, UserResponse } from './types'

/**
 * API quản trị user (BE: user/AdminUserController). Cần ADMIN.
 * Địa điểm (/admin/venues) nằm ở catalog.ts cùng chỗ với GET /venues.
 * BE chưa có API liệt kê / tìm user (ROADMAP "Cần BE" B3) nên chỉ đổi được role khi biết id.
 */
export const adminApi = {
  /** 400 ROLE_NOT_ASSIGNABLE: cấp ADMIN, hoặc đổi role của một ADMIN. 404 RESOURCE_NOT_FOUND: không có user. */
  changeRole: (userId: string, body: ChangeRoleRequest) =>
    request<UserResponse>(`/admin/users/${userId}/role`, { method: 'PUT', body }),
}

import { request } from './client'
import { toQuery, triState } from './query'
import type {
  ActiveRequest,
  CategoryCreateRequest,
  CategoryResponse,
  CategoryUpdateRequest,
  PageResponse,
  VenueRequest,
  VenueResponse,
  VenueSearchParams,
} from './types'

/** BE giới hạn size tối đa 50 (spring.data.web.pageable.max-page-size). */
const MAX_PAGE_SIZE = 50
/** Chặn trên để không lặp vô hạn nếu BE trả totalPages sai: 20 trang × 50 = 1000 địa điểm. */
const MAX_PAGES = 20

/**
 * API danh mục (BE: event/CatalogController). GET /venues, /categories là công khai; /admin/** cần ADMIN.
 *
 * GET /venues trả PageResponse (trước đây là mảng). Các trang cần ĐỦ danh sách (lọc thành phố, chọn địa điểm khi
 * tạo sự kiện, trang chủ) dùng listAllVenues: lấy lần lượt từng trang 50 rồi gộp (D15).
 */
export const catalogApi = {
  listCategories: (signal?: AbortSignal) => request<CategoryResponse[]>('/categories', { signal, auth: false }),

  searchVenues: (params: VenueSearchParams = {}, signal?: AbortSignal) =>
    request<PageResponse<VenueResponse>>(`/venues${toQuery(params)}`, { signal, auth: false }),

  listAllVenues: (signal?: AbortSignal) => fetchAllPages((page) => catalogApi.searchVenues({ page, size: MAX_PAGE_SIZE }, signal)),

  // ---------- Admin: địa điểm (thấy cả địa điểm đã ẩn)
  adminSearchVenues: (params: VenueSearchParams = {}, signal?: AbortSignal) =>
    request<PageResponse<VenueResponse>>(`/admin/venues${toQuery({ ...params, active: triState(params.active) })}`, { signal }),

  adminListAllVenues: (signal?: AbortSignal) =>
    fetchAllPages((page) => catalogApi.adminSearchVenues({ page, size: MAX_PAGE_SIZE }, signal)),

  createVenue: (body: VenueRequest) => request<VenueResponse>('/admin/venues', { method: 'POST', body }),

  updateVenue: (id: string, body: VenueRequest) =>
    request<VenueResponse>(`/admin/venues/${id}`, { method: 'PUT', body }),

  /** Ẩn: organizer không chọn được cho sự kiện mới, trang công khai không hiện; sự kiện cũ giữ nguyên. */
  setVenueActive: (id: string, body: ActiveRequest) =>
    request<VenueResponse>(`/admin/venues/${id}/active`, { method: 'PUT', body }),

  /** Chỉ xoá được địa điểm chưa có sự kiện nào. Có rồi → 409 VENUE_IN_USE (dùng ẩn thay thế). */
  deleteVenue: (id: string) => request<void>(`/admin/venues/${id}`, { method: 'DELETE' }),

  // ---------- Admin: thể loại (thấy cả thể loại đã ẩn)
  adminListCategories: (signal?: AbortSignal) => request<CategoryResponse[]>('/admin/categories', { signal }),

  /** 409 CATEGORY_CODE_DUPLICATED: mã đã có (không phân biệt hoa thường). */
  createCategory: (body: CategoryCreateRequest) =>
    request<CategoryResponse>('/admin/categories', { method: 'POST', body }),

  renameCategory: (id: number, body: CategoryUpdateRequest) =>
    request<CategoryResponse>(`/admin/categories/${id}`, { method: 'PUT', body }),

  setCategoryActive: (id: number, body: ActiveRequest) =>
    request<CategoryResponse>(`/admin/categories/${id}/active`, { method: 'PUT', body }),
}

/** Lấy lần lượt từng trang rồi gộp, dừng khi hết trang (hoặc chạm MAX_PAGES). */
async function fetchAllPages<T>(fetchPage: (page: number) => Promise<PageResponse<T>>): Promise<T[]> {
  const all: T[] = []
  for (let page = 0; page < MAX_PAGES; page++) {
    const result = await fetchPage(page)
    all.push(...result.content)
    if (page + 1 >= result.totalPages) break
  }
  return all
}

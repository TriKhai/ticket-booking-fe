import { request } from './client'
import { toQuery } from './query'
import type { CategoryResponse, PageResponse, VenueRequest, VenueResponse, VenueSearchParams } from './types'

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

  async listAllVenues(signal?: AbortSignal): Promise<VenueResponse[]> {
    const all: VenueResponse[] = []
    for (let page = 0; page < MAX_PAGES; page++) {
      const result = await catalogApi.searchVenues({ page, size: MAX_PAGE_SIZE }, signal)
      all.push(...result.content)
      if (page + 1 >= result.totalPages) break
    }
    return all
  },

  createVenue: (body: VenueRequest) => request<VenueResponse>('/admin/venues', { method: 'POST', body }),

  updateVenue: (id: string, body: VenueRequest) =>
    request<VenueResponse>(`/admin/venues/${id}`, { method: 'PUT', body }),
}

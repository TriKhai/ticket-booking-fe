import { request } from './client'
import type { CategoryResponse, VenueRequest, VenueResponse } from './types'

/** API danh mục (BE: event/CatalogController). GET là công khai, POST/PUT cần ADMIN. */
export const catalogApi = {
  listCategories: (signal?: AbortSignal) => request<CategoryResponse[]>('/categories', { signal }),

  listVenues: (signal?: AbortSignal) => request<VenueResponse[]>('/venues', { signal }),

  createVenue: (body: VenueRequest) =>
    request<VenueResponse>('/admin/venues', { method: 'POST', body }),

  updateVenue: (id: string, body: VenueRequest) =>
    request<VenueResponse>(`/admin/venues/${id}`, { method: 'PUT', body }),
}

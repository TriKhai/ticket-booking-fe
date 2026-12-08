import { request } from './client'
import type { EventResponse, OrganizerEventSummary } from './types'

/** API của STAFF (BE: event/StaffAssignmentController). Sự kiện không được phân công → 404. */
export const staffApi = {
  /** Mọi sự kiện mình được phân công, sắp startsAt tăng dần, không phân trang. */
  myEvents: (signal?: AbortSignal) => request<OrganizerEventSummary[]>('/staff/events', { signal }),
  get: (id: string, signal?: AbortSignal) => request<EventResponse>(`/staff/events/${encodeURIComponent(id)}`, { signal }),
}

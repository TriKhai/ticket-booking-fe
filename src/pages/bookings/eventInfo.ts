import { toApiError } from '../../api/client'
import { eventsApi } from '../../api/events'
import type { PublicEventDetail } from '../../api/types'

/**
 * Đơn đặt vé chỉ có eventId / ticketTypeId (Cần BE B10) → lấy tên sự kiện, tên hạng vé từ API công khai.
 * Sự kiện đã huỷ (hoặc bị gỡ) thì API công khai trả 404 → null: vẫn hiện đơn, chỉ thiếu tên.
 */
export async function fetchEventInfo(id: string, signal?: AbortSignal): Promise<PublicEventDetail | null> {
  try {
    return await eventsApi.detail(id, signal)
  } catch (e) {
    if (toApiError(e).code === 'RESOURCE_NOT_FOUND') return null
    throw e
  }
}

/** Nhiều sự kiện cùng lúc (mỗi sự kiện gọi 1 lần dù có nhiều đơn). */
export async function fetchEventInfos(ids: string[], signal?: AbortSignal) {
  const unique = [...new Set(ids)]
  const infos = await Promise.all(unique.map((id) => fetchEventInfo(id, signal)))
  return new Map(unique.map((id, i) => [id, infos[i]]))
}

export const UNKNOWN_EVENT = 'Sự kiện không còn hiển thị'

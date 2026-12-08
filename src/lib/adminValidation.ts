import type { FieldErrors } from '../auth/validation'

/** Giá trị form địa điểm (chuỗi, như người dùng gõ). */
export type VenueFormValues = { name: string; address: string; city: string; capacity: string }

/** Theo VenueRequest.java: name ≤ 200, address ≤ 300, city ≤ 100 (bắt buộc), capacity > 0 (không bắt buộc). */
export function validateVenue(v: VenueFormValues): FieldErrors {
  const errors: FieldErrors = {}
  const required = (key: keyof VenueFormValues, label: string, max: number) => {
    const value = v[key].trim()
    if (!value) errors[key] = `Nhập ${label}`
    else if (value.length > max) errors[key] = `Tối đa ${max} ký tự`
  }
  required('name', 'tên địa điểm', 200)
  required('address', 'địa chỉ', 300)
  required('city', 'thành phố', 100)
  if (v.capacity.trim() !== '' && !/^[1-9]\d{0,8}$/.test(v.capacity.trim())) errors.capacity = 'Sức chứa là số nguyên dương, hoặc để trống'
  return errors
}

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/** Mã tài khoản là UUID. Kiểm trước để không gửi đường dẫn sai lên BE. */
export function validateUserId(id: string): string | null {
  if (!id.trim()) return 'Nhập mã tài khoản'
  if (!UUID_PATTERN.test(id.trim())) return 'Mã tài khoản có dạng 8-4-4-4-12 ký tự, vd 3f2a...-....'
  return null
}

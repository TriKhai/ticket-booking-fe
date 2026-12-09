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

/** Theo CategoryCreateRequest.java: code @Pattern [A-Z][A-Z0-9_]*, ≤ 30; name ≤ 100 (bắt buộc cả hai). */
export function validateCategory(v: { code: string; name: string }): FieldErrors {
  const errors: FieldErrors = {}
  const code = v.code.trim()
  if (!code) errors.code = 'Nhập mã thể loại'
  else if (code.length > 30) errors.code = 'Tối đa 30 ký tự'
  else if (!/^[A-Z][A-Z0-9_]*$/.test(code)) errors.code = 'Chỉ gồm chữ in hoa không dấu, số, dấu _ và bắt đầu bằng chữ'
  const nameError = validateCategoryName(v.name)
  if (nameError) errors.name = nameError
  return errors
}

/** CategoryUpdateRequest.java: name @NotBlank, ≤ 100. */
export function validateCategoryName(name: string): string | null {
  if (!name.trim()) return 'Nhập tên thể loại'
  if (name.trim().length > 100) return 'Tối đa 100 ký tự'
  return null
}

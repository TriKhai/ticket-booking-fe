import type { LoginRequest, RegisterRequest } from '../api/types'

/**
 * Kiểm tra form trước khi gửi, theo ĐÚNG luật của BE (auth/dto/RegisterRequest.java, LoginRequest.java).
 * Mục đích là báo lỗi nhanh cho người dùng. BE vẫn kiểm lại; lỗi BE trả về (VALIDATION_FAILED) cũng được hiển thị.
 * Kết quả: tên field → thông báo lỗi. Rỗng = hợp lệ.
 */
export type FieldErrors = Record<string, string>

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function checkEmail(email: string, errors: FieldErrors) {
  if (!email.trim()) errors.email = 'Vui lòng nhập email'
  else if (!EMAIL_PATTERN.test(email.trim())) errors.email = 'Email không hợp lệ'
  else if (email.length > 255) errors.email = 'Email tối đa 255 ký tự'
}

export function validateLogin(form: LoginRequest): FieldErrors {
  const errors: FieldErrors = {}
  checkEmail(form.email, errors)
  if (!form.password) errors.password = 'Vui lòng nhập mật khẩu'
  return errors
}

export function validateRegister(form: RegisterRequest): FieldErrors {
  const errors: FieldErrors = {}
  if (!form.fullName.trim()) errors.fullName = 'Vui lòng nhập họ tên'
  else if (form.fullName.trim().length > 100) errors.fullName = 'Họ tên tối đa 100 ký tự'
  checkEmail(form.email, errors)
  if (form.password.length < 8 || form.password.length > 72) errors.password = 'Mật khẩu từ 8 đến 72 ký tự'
  return errors
}

function checkNewPassword(password: string, confirm: string, errors: FieldErrors) {
  if (password.length < 8 || password.length > 72) errors.newPassword = 'Mật khẩu từ 8 đến 72 ký tự'
  else if (confirm !== password) errors.confirmPassword = 'Hai lần nhập mật khẩu chưa khớp'
}

export function validateProfile(fullName: string): FieldErrors {
  const errors: FieldErrors = {}
  if (!fullName.trim()) errors.fullName = 'Vui lòng nhập họ tên'
  else if (fullName.trim().length > 100) errors.fullName = 'Họ tên tối đa 100 ký tự'
  return errors
}

/** BE: ChangePasswordRequest. Ô "nhập lại" chỉ có ở FE, BE không nhận. */
export function validateChangePassword(form: { currentPassword: string; newPassword: string; confirmPassword: string }): FieldErrors {
  const errors: FieldErrors = {}
  if (!form.currentPassword) errors.currentPassword = 'Vui lòng nhập mật khẩu hiện tại'
  checkNewPassword(form.newPassword, form.confirmPassword, errors)
  if (!errors.newPassword && form.newPassword === form.currentPassword && form.currentPassword) {
    errors.newPassword = 'Mật khẩu mới phải khác mật khẩu hiện tại'
  }
  return errors
}

export function validateForgotPassword(email: string): FieldErrors {
  const errors: FieldErrors = {}
  checkEmail(email, errors)
  return errors
}

export function validateResetPassword(form: { newPassword: string; confirmPassword: string }): FieldErrors {
  const errors: FieldErrors = {}
  checkNewPassword(form.newPassword, form.confirmPassword, errors)
  return errors
}

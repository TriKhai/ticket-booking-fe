import { useSyncExternalStore } from 'react'

/**
 * Giao diện sáng / tối (D9).
 * - "Nguồn sự thật" là lớp `.dark` trên <html>: CSS (index.css) đọc nó để đổi biến màu.
 * - Người dùng bấm nút → lưu lựa chọn vào localStorage. Chưa bấm lần nào → theo hệ điều hành,
 *   và đổi theo khi hệ điều hành đổi (vd máy tự chuyển tối lúc chiều).
 * - Lần tải trang đầu, script nhỏ trong index.html đã đặt lớp `.dark` trước khi React chạy (tránh nháy trắng).
 *
 * useSyncExternalStore: cách React khuyên dùng để đọc một "kho" nằm ngoài React (ở đây là DOM),
 * component tự vẽ lại khi kho đổi.
 */
export type Theme = 'light' | 'dark'

const STORAGE_KEY = 'tb.theme'
const darkQuery = () => window.matchMedia('(prefers-color-scheme: dark)')
const listeners = new Set<() => void>()

function storedTheme(): Theme | null {
  const value = localStorage.getItem(STORAGE_KEY)
  return value === 'light' || value === 'dark' ? value : null
}

function readTheme(): Theme {
  return document.documentElement.classList.contains('dark') ? 'dark' : 'light'
}

function applyTheme(theme: Theme) {
  document.documentElement.classList.toggle('dark', theme === 'dark')
  listeners.forEach((notify) => notify())
}

function subscribe(notify: () => void) {
  listeners.add(notify)
  const query = darkQuery()
  const followSystem = () => {
    if (!storedTheme()) applyTheme(query.matches ? 'dark' : 'light')
  }
  query.addEventListener('change', followSystem)
  return () => {
    listeners.delete(notify)
    query.removeEventListener('change', followSystem)
  }
}

export function useTheme() {
  const theme = useSyncExternalStore(subscribe, readTheme)
  const toggle = () => {
    const next: Theme = theme === 'dark' ? 'light' : 'dark'
    localStorage.setItem(STORAGE_KEY, next)
    applyTheme(next)
  }
  return { theme, toggle }
}

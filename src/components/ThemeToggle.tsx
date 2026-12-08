import { useTheme } from '../lib/theme'
import { IconMoon, IconSun } from './icons'

/** Nút đổi sáng / tối. Icon cho biết bấm vào sẽ sang chế độ nào. */
export function ThemeToggle() {
  const { theme, toggle } = useTheme()
  const label = theme === 'dark' ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối'

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={label}
      title={label}
      className="grid size-9 place-items-center rounded-lg text-muted transition-colors hover:bg-sunken hover:text-ink"
    >
      {theme === 'dark' ? <IconSun className="size-5" /> : <IconMoon className="size-5" />}
    </button>
  )
}

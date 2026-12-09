type Option<T extends string> = { value: T; label: string }

type Props<T extends string> = {
  label: string
  options: Option<T>[]
  value: T
  onChange: (value: T) => void
}

/** Nhóm nút chọn MỘT giá trị (vd trạng thái: Tất cả / Nháp / Đã công bố). Nút đang chọn có aria-pressed. */
export function FilterChips<T extends string>({ label, options, value, onChange }: Props<T>) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-2">
      {options.map((o) => {
        const active = o.value === value
        return (
          <button
            key={o.value}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(o.value)}
            className={`h-9 rounded-full px-3.5 text-sm font-semibold transition-colors ${
              active ? 'bg-ink text-paper' : 'bg-surface text-ink ring-1 ring-line ring-inset hover:bg-sunken'
            }`}
          >
            {o.label}
          </button>
        )
      })}
    </div>
  )
}

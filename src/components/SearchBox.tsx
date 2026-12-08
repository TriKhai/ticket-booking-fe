import { useId, type FormEvent } from 'react'
import { Button } from './ui/Button'

type Props = {
  /** Nhãn đọc cho trình đọc màn hình (ô không có nhãn hiện ra). */
  label: string
  /** Giá trị hiện tại trên URL. Đổi giá trị này (vd bấm "Xoá bộ lọc") thì ô hiện lại đúng giá trị mới. */
  value: string
  placeholder?: string
  onSearch: (q: string) => void
  className?: string
}

/** Ô tìm kiếm + nút "Tìm". Gửi khi bấm Enter / nút, không gửi theo từng phím (đỡ gọi BE liên tục). */
export function SearchBox({ label, value, placeholder, onSearch, className = '' }: Props) {
  const id = useId()
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    onSearch(String(new FormData(e.currentTarget).get('q') ?? '').trim())
  }
  return (
    <form key={value} onSubmit={submit} role="search" className={`flex gap-2 ${className}`}>
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <input
        id={id}
        name="q"
        type="search"
        defaultValue={value}
        placeholder={placeholder}
        className="h-11 min-w-0 flex-1 rounded-lg border border-line bg-surface px-3.5 text-[0.9375rem] outline-none placeholder:text-muted/70 focus:border-accent focus:ring-4 focus:ring-accent/15"
      />
      <Button type="submit">Tìm</Button>
    </form>
  )
}

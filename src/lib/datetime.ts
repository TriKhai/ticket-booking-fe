/**
 * Chuyển đổi cho ô <input type="datetime-local"> (D12).
 *
 * Ô datetime-local cho giá trị KHÔNG có múi giờ, vd "2026-12-31T20:00". Trình duyệt không nói đó là giờ nào.
 * Quy ước dự án: mọi giờ nhập/hiển thị là giờ Việt Nam (Asia/Ho_Chi_Minh), dù máy người dùng đặt múi giờ gì.
 *
 * Việt Nam dùng cố định UTC+07:00 (không có giờ mùa hè), nên ghép đuôi "+07:00" là CHỈ RÕ múi giờ
 * cho chuỗi ISO, không phải tự cộng trừ giờ: phép đổi sang UTC vẫn do Date làm.
 */
const VN_OFFSET = '+07:00'

const inputFormat = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Ho_Chi_Minh',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
})

/** ISO UTC từ BE → giá trị cho ô datetime-local (giờ VN). "2026-12-31T13:00:00Z" → "2026-12-31T20:00" */
export function toVnInput(iso: string): string {
  const p = Object.fromEntries(inputFormat.formatToParts(new Date(iso)).map((x) => [x.type, x.value]))
  return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}`
}

/** Giá trị ô datetime-local (giờ VN) → ISO UTC gửi BE. "2026-12-31T20:00" → "2026-12-31T13:00:00.000Z". Rỗng/sai → null. */
export function fromVnInput(value: string): string | null {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) return null
  const date = new Date(`${value}:00${VN_OFFSET}`)
  return Number.isNaN(date.getTime()) ? null : date.toISOString()
}

/**
 * Class chung cho mọi ô nhập: viền đỏ khi lỗi, vòng sáng màu accent khi focus.
 * Tách file .ts riêng (giống buttonClass) để dùng cả ở FormField lẫn ô lọc tự viết (EventsPage...).
 */
export const fieldClass = (error?: string) =>
  `w-full rounded-lg border bg-surface px-3.5 text-[0.9375rem] text-ink transition-[border-color,box-shadow] outline-none placeholder:text-muted/70 focus:ring-4 ${
    error
      ? 'border-danger focus:ring-danger/15'
      : 'border-line hover:border-muted/50 focus:border-accent focus:ring-accent/15'
  }`

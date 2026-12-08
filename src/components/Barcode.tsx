/**
 * Mã vạch trang trí trên hình tấm vé (không mã hoá gì cả).
 * Độ rộng từng vạch cố định trong mảng, nên lần nào vẽ cũng giống nhau.
 * `vertical`: xoay dọc, dùng cho cuống vé hẹp.
 */
const BARS = [3, 1, 2, 1, 1, 3, 1, 2, 2, 1, 3, 1, 1, 2, 1, 3, 2, 1, 1, 2, 3, 1, 2, 1, 1, 3, 1, 2]

export function Barcode({ vertical = false, className = '' }: { vertical?: boolean; className?: string }) {
  return (
    <div aria-hidden="true" className={`flex ${vertical ? 'flex-col' : ''} gap-[2px] ${className}`}>
      {BARS.map((width, i) => (
        <span
          key={i}
          className={`shrink-0 bg-current ${vertical ? 'w-full' : 'h-full'}`}
          style={vertical ? { height: width * 2 } : { width: width * 2 }}
        />
      ))}
    </div>
  )
}

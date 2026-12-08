/** Chỗ giữ chỗ cho trang chưa làm (route đã có để kiểm phân quyền F2). Mục sau sẽ thay bằng trang thật. */
export function ComingSoon({ title }: { title: string }) {
  return (
    <div>
      <h1 className="text-3xl font-extrabold tracking-tight">{title}</h1>
      <p className="mt-6 rounded-2xl border-2 border-dashed border-line px-6 py-10 text-center text-muted">
        Trang này đang được xây dựng.
      </p>
    </div>
  )
}

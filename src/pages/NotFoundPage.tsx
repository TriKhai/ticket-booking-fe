import { Link } from 'react-router'

export function NotFoundPage() {
  return (
    <div className="text-center">
      <h1 className="text-2xl font-bold">404</h1>
      <p className="mt-2 text-slate-600">Không tìm thấy trang này.</p>
      <Link to="/" className="mt-4 inline-block text-indigo-700 hover:underline">
        Về trang chủ
      </Link>
    </div>
  )
}

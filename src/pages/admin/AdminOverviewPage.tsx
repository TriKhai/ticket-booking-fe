import { Link } from 'react-router'
import { adminApi } from '../../api/admin'
import type { AdminStatsResponse, EventStatus, Role } from '../../api/types'
import { ErrorBox } from '../../components/ErrorBox'
import { Skeleton } from '../../components/ui/Skeleton'
import { formatNumber } from '../../lib/format'
import { EVENT_STATUS_LABEL, ROLE_LABEL } from '../../lib/labels'
import { useApi } from '../../lib/useApi'

const ROLES: Role[] = ['CUSTOMER', 'ORGANIZER', 'STAFF', 'ADMIN']
const STATUSES: EventStatus[] = ['DRAFT', 'PUBLISHED', 'CANCELLED']

/** Phần trăm làm tròn, nhưng > 0 thì ít nhất 1 (đừng ghi 0% cho thứ có thật). */
const percent = (part: number, whole: number) => (whole === 0 ? 0 : part === 0 ? 0 : Math.max(1, Math.round((part / whole) * 100)))

/** /admin – tổng quan hệ thống (F13): số liệu từ GET /admin/stats. */
export function AdminOverviewPage() {
  const stats = useApi('admin-stats', (signal) => adminApi.stats(signal))

  return (
    <div>
      <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Tổng quan</h1>
      <p className="mt-2 text-muted">Số liệu toàn hệ thống, tính lúc mở trang.</p>

      <div className="mt-8">
        {stats.status === 'loading' && <OverviewSkeleton />}
        {stats.status === 'error' && <ErrorBox error={stats.error} onRetry={stats.reload} />}
        {stats.status === 'success' && <Overview stats={stats.data} />}
      </div>
    </div>
  )
}

function Overview({ stats }: { stats: AdminStatsResponse }) {
  const totalUsers = ROLES.reduce((sum, r) => sum + stats.usersByRole[r], 0)
  const totalEvents = STATUSES.reduce((sum, s) => sum + stats.eventsByStatus[s], 0)
  const { tickets } = stats

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatTile label="Người dùng" value={totalUsers} to="/admin/users" />
        <StatTile label="Sự kiện đang công bố" value={stats.eventsByStatus.PUBLISHED} to="/admin/events?status=PUBLISHED" />
        <StatTile
          label="Vé đã giữ hoặc bán"
          value={tickets.taken}
          note={tickets.total > 0 ? `trên ${formatNumber(tickets.total)} vé đang bán` : 'Chưa có vé nào đang bán'}
        />
        <StatTile
          label="Tài khoản bị khoá"
          value={stats.disabledUsers}
          to={stats.disabledUsers > 0 ? '/admin/users?enabled=false' : undefined}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <MeterCard
          title="Người dùng theo vai trò"
          total={totalUsers}
          rows={ROLES.map((r) => ({ key: r, label: ROLE_LABEL[r], value: stats.usersByRole[r], to: `/admin/users?role=${r}` }))}
        />
        <MeterCard
          title="Sự kiện theo trạng thái"
          total={totalEvents}
          rows={STATUSES.map((s) => ({
            key: s,
            label: EVENT_STATUS_LABEL[s],
            value: stats.eventsByStatus[s],
            to: `/admin/events?status=${s}`,
          }))}
        />
      </div>

      <section aria-labelledby="tickets-title" className="rounded-2xl bg-surface p-5 ring-1 ring-line sm:p-6">
        <h2 id="tickets-title" className="text-lg font-extrabold tracking-tight">
          Vé của các sự kiện đang công bố
        </h2>
        {tickets.total === 0 ? (
          <p className="mt-3 text-sm text-muted">Chưa có sự kiện nào đang công bố.</p>
        ) : (
          <>
            <Meter value={tickets.taken} total={tickets.total} label="Tỉ lệ vé đã giữ hoặc bán" className="mt-5 h-3" />
            <dl className="mt-4 flex flex-wrap gap-x-8 gap-y-2 text-sm">
              <Figure label="Đã giữ hoặc bán" value={`${formatNumber(tickets.taken)} (${percent(tickets.taken, tickets.total)}%)`} />
              <Figure label="Còn lại" value={formatNumber(tickets.available)} />
              <Figure label="Tổng" value={formatNumber(tickets.total)} />
            </dl>
            <p className="mt-4 text-xs text-muted">"Đã giữ" là vé khách đang giữ chỗ chờ thanh toán. Tách riêng khi có chức năng đặt vé.</p>
          </>
        )}
      </section>
    </div>
  )
}

function StatTile({ label, value, note, to }: { label: string; value: number; note?: string; to?: string }) {
  const body = (
    <>
      <span className="block text-sm text-muted">{label}</span>
      <span className="mt-1 block text-3xl font-extrabold tracking-tight tabular-nums">{formatNumber(value)}</span>
      {note && <span className="mt-1 block text-xs text-muted">{note}</span>}
    </>
  )
  const box = 'block rounded-2xl bg-surface p-5 ring-1 ring-line'
  return to ? (
    <Link to={to} className={`${box} transition-colors hover:bg-sunken/50`}>
      {body}
    </Link>
  ) : (
    <div className={box}>{body}</div>
  )
}

type MeterRow = { key: string; label: string; value: number; to: string }

/**
 * Danh sách "tên · thanh · số": mỗi dòng là phần của tổng. Một màu (accent) trên rãnh accent nhạt,
 * số luôn in bên cạnh nên không phải đoán bằng độ dài thanh. Bấm dòng → danh sách đã lọc.
 */
function MeterCard({ title, total, rows }: { title: string; total: number; rows: MeterRow[] }) {
  return (
    <section className="rounded-2xl bg-surface p-5 ring-1 ring-line sm:p-6">
      <div className="flex items-baseline justify-between gap-4">
        <h2 className="text-lg font-extrabold tracking-tight">{title}</h2>
        <p className="text-sm text-muted tabular-nums">Tổng {formatNumber(total)}</p>
      </div>
      <ul className="mt-4 space-y-1">
        {rows.map((row) => (
          <li key={row.key}>
            <Link
              to={row.to}
              className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1.5 rounded-lg px-2 py-2 hover:bg-sunken/60 sm:grid-cols-[8rem_1fr_5.5rem]"
            >
              <span className="text-sm font-semibold">{row.label}</span>
              <Meter
                value={row.value}
                total={total}
                label={`${row.label}: ${formatNumber(row.value)} trên ${formatNumber(total)}`}
                className="order-last col-span-2 h-2 sm:order-none sm:col-span-1"
              />
              <span className="text-right text-sm tabular-nums">
                {formatNumber(row.value)} <span className="text-muted">· {percent(row.value, total)}%</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}

/** Thanh đo một tỉ lệ. role="meter" để trình đọc màn hình đọc được giá trị. */
function Meter({ value, total, label, className = '' }: { value: number; total: number; label: string; className?: string }) {
  const width = total === 0 ? 0 : (value / total) * 100
  return (
    <div
      role="meter"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={total}
      aria-valuenow={value}
      className={`overflow-hidden rounded-full bg-accent-soft ${className}`}
    >
      {value > 0 && <div className="h-full min-w-1 rounded-full bg-accent" style={{ width: `${width}%` }} />}
    </div>
  )
}

function Figure({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-muted">{label}</dt>
      <dd className="font-semibold tabular-nums">{value}</dd>
    </div>
  )
}

function OverviewSkeleton() {
  return (
    <div className="space-y-6" aria-hidden="true">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-28 rounded-2xl" />
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <Skeleton className="h-64 rounded-2xl" />
        <Skeleton className="h-64 rounded-2xl" />
      </div>
    </div>
  )
}

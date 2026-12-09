import { useState } from 'react'
import type { TicketResponse } from '../../api/types'
import { TicketStatusBadge } from '../../components/TicketStatusBadge'
import { Button } from '../../components/ui/Button'
import { formatDateTime } from '../../lib/format'
import { QrDialog } from './QrDialog'

/** Danh sách vé + nút xem QR. Dùng ở "Vé của tôi" và trang đơn đã thanh toán. */
export function TicketList({ tickets }: { tickets: TicketResponse[] }) {
  const [showing, setShowing] = useState<TicketResponse | null>(null)
  return (
    <>
      <ul className="divide-y divide-line">
        {tickets.map((t, i) => (
          <li key={t.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
            <div className="min-w-0">
              <p className="font-semibold">
                {t.ticketTypeName} <span className="font-normal text-muted">· vé {i + 1}</span>
              </p>
              <p className="mt-0.5 font-mono text-xs text-muted">{t.code.slice(0, 10)}…</p>
              {t.status === 'CHECKED_IN' && t.checkedInAt && (
                <p className="mt-0.5 text-xs text-muted">Vào cổng lúc {formatDateTime(t.checkedInAt)}</p>
              )}
            </div>
            <div className="flex items-center gap-3">
              <TicketStatusBadge status={t.status} />
              {t.status === 'ISSUED' && (
                <Button size="sm" onClick={() => setShowing(t)} aria-label={`Xem mã QR ${t.ticketTypeName} vé ${i + 1}`}>
                  Mã QR
                </Button>
              )}
            </div>
          </li>
        ))}
      </ul>
      {showing && <QrDialog ticket={showing} onClose={() => setShowing(null)} />}
    </>
  )
}

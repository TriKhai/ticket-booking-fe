import { useRef, useState, type FormEvent } from 'react'
import { Link, useParams } from 'react-router'
import { toApiError } from '../../api/client'
import { organizerApi } from '../../api/organizer'
import { staffApi } from '../../api/staff'
import { ticketsApi } from '../../api/tickets'
import { useAuth } from '../../auth/authContext'
import { ErrorBox } from '../../components/ErrorBox'
import { IconAlert, IconCamera, IconCheckCircle, IconScan } from '../../components/icons'
import { Notice } from '../../components/Notice'
import { Button } from '../../components/ui/Button'
import { buttonClass } from '../../components/ui/buttonClass'
import { fieldClass } from '../../components/ui/fieldClass'
import { Skeleton } from '../../components/ui/Skeleton'
import { Spinner } from '../../components/ui/Spinner'
import { formatDateTime, formatNumber, formatTime } from '../../lib/format'
import { useApi } from '../../lib/useApi'
import { MAX_CODE_LENGTH, obviouslyInvalid, outcomeOfError, rejected, type ScanEntry, type ScanOutcome } from './checkinRules'
import { signal, unlockAudio } from './feedback'
import { useQrCamera } from './useQrCamera'

/** Giữ bao nhiêu lượt trong nhật ký (chỉ trong trang, mất khi tải lại). */
const LOG_LIMIT = 50

/**
 * /checkin/:eventId – soát vé tại cổng (F8). ORGANIZER chủ sự kiện hoặc STAFF được phân công.
 * 3 cách đưa mã vào: camera (BarcodeDetector), máy quét cầm tay (gõ mã như bàn phím + Enter), nhập / dán tay.
 * BE quyết định hết (chữ ký, đúng sự kiện, đã dùng chưa); FE chỉ hiện kết quả thật to + bíp.
 */
export function CheckinPage() {
  const { eventId = '' } = useParams()
  const { user } = useAuth()
  const isStaff = user?.role === 'STAFF'
  const event = useApi(`checkin-event:${eventId}`, (signal) =>
    isStaff ? staffApi.get(eventId, signal) : organizerApi.get(eventId, signal),
  )
  const backTo = isStaff ? `/staff/events/${eventId}` : `/organizer/events/${eventId}`

  if (event.status === 'loading') return <Skeleton className="h-96 rounded-2xl" />
  if (event.status === 'error') {
    if (event.error.code === 'RESOURCE_NOT_FOUND' || event.error.status === 400) {
      return (
        <div className="py-12 text-center">
          <h1 className="text-2xl font-extrabold tracking-tight">Không tìm thấy sự kiện</h1>
          <p className="mt-2 text-muted">Sự kiện không tồn tại hoặc bạn không được soát vé sự kiện này.</p>
          <Link to={isStaff ? '/staff/events' : '/organizer/events'} className={`${buttonClass({ variant: 'secondary' })} mt-6`}>
            Về danh sách
          </Link>
        </div>
      )
    }
    return <ErrorBox error={event.error} onRetry={event.reload} />
  }

  const e = event.data
  return (
    <div>
      <nav aria-label="Đường dẫn" className="text-sm text-muted">
        <Link to={backTo} className="hover:text-ink hover:underline">
          {e.title}
        </Link>
        <span aria-hidden="true" className="mx-2">
          /
        </span>
        <span className="text-ink">Soát vé</span>
      </nav>
      <p className="mt-4 text-sm font-semibold text-muted">Soát vé</p>
      <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-balance sm:text-4xl">{e.title}</h1>
      <p className="mt-1 text-muted">
        {formatDateTime(e.startsAt)} · {e.venue.name}
      </p>
      {e.status === 'CANCELLED' && (
        <Notice tone="warning" className="mt-6">
          Sự kiện đã bị huỷ: mọi vé đã được hoàn tiền và không còn dùng để vào cổng.
        </Notice>
      )}
      {e.status === 'DRAFT' && (
        <Notice tone="warning" className="mt-6">
          Sự kiện chưa công bố nên chưa có vé nào.
        </Notice>
      )}
      <Gate eventId={e.id} />
    </div>
  )
}

function Gate({ eventId }: { eventId: string }) {
  const [entries, setEntries] = useState<ScanEntry[]>([])
  const [pending, setPending] = useState<string | null>(null)
  const busy = useRef(false)
  const nextId = useRef(1)
  /** Camera thấy cùng một QR liên tục khi khách còn giơ máy: chỉ gửi lần đầu, tới khi thấy mã khác. */
  const lastCameraCode = useRef<string | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const [text, setText] = useState('')

  async function submit(raw: string): Promise<boolean> {
    const code = raw.trim()
    if (!code || busy.current) return false
    busy.current = true
    setPending(code)
    let outcome: ScanOutcome
    if (obviouslyInvalid(code)) {
      outcome = rejected('INVALID_TICKET')
    } else {
      try {
        const res = await ticketsApi.checkIn({ eventId, code })
        outcome = { kind: 'admitted', ticketTypeName: res.ticketTypeName, checkedInAt: res.checkedInAt }
      } catch (error) {
        outcome = outcomeOfError(toApiError(error))
      }
    }
    const entry: ScanEntry = { id: nextId.current++, code, at: Date.now(), outcome }
    setEntries((list) => [entry, ...list].slice(0, LOG_LIMIT))
    if (outcome.kind !== 'failed') signal(outcome.kind === 'admitted')
    busy.current = false
    setPending(null)
    return true
  }

  const camera = useQrCamera((code) => {
    if (busy.current || code === lastCameraCode.current) return
    lastCameraCode.current = code
    void submit(code)
  })

  async function onManual(ev: FormEvent) {
    ev.preventDefault()
    unlockAudio()
    if (await submit(text)) setText('')
    inputRef.current?.focus()
  }

  const latest = entries[0] ?? null
  const admitted = entries.filter((x) => x.outcome.kind === 'admitted').length

  return (
    // Điện thoại: camera → kết quả → nhập mã (kết quả nằm ngay dưới camera, không phải cuộn).
    // Màn rộng: trái camera + nhập mã, phải kết quả + nhật ký.
    <div className="mt-8 grid items-start gap-6 lg:grid-cols-2">
        <section aria-labelledby="camera-title" className="rounded-2xl bg-surface p-5 ring-1 ring-line lg:col-start-1 lg:row-start-1">
          <h2 id="camera-title" className="flex items-center gap-2 text-lg font-extrabold tracking-tight">
            <IconCamera className="size-5 text-muted" />
            Quét bằng camera
          </h2>
          <div className={camera.state === 'on' || camera.state === 'starting' ? 'mt-4' : 'hidden'}>
            <div className="relative mx-auto aspect-square w-full max-w-sm overflow-hidden rounded-xl bg-sunken">
              {/* muted + playsInline: iOS mới cho tự phát video trong trang. */}
              <video ref={camera.videoRef} muted playsInline aria-label="Hình từ camera" className="size-full object-cover" />
              <div aria-hidden="true" className="pointer-events-none absolute inset-[15%] rounded-xl border-4 border-white/80" />
            </div>
          </div>
          <CameraControls state={camera.state} onStart={() => (unlockAudio(), void camera.start())} onStop={camera.stop} />
        </section>


      <div className="space-y-6 lg:sticky lg:top-6 lg:col-start-2 lg:row-span-2 lg:row-start-1">
        <div aria-live="polite">
          <ResultCard entry={latest} pending={pending} entries={entries} onRetry={(code) => void submit(code)} />
        </div>
        <SessionLog entries={entries} admitted={admitted} />
      </div>

        <section aria-labelledby="manual-title" className="rounded-2xl bg-surface p-5 ring-1 ring-line lg:col-start-1 lg:row-start-2">
          <h2 id="manual-title" className="flex items-center gap-2 text-lg font-extrabold tracking-tight">
            <IconScan className="size-5 text-muted" />
            Máy quét cầm tay / nhập mã
          </h2>
          <p className="mt-1 text-sm text-muted">
            Bấm vào ô rồi quét: máy quét tự gõ mã và Enter. Hoặc dán mã khách đọc từ màn hình vé.
          </p>
          <form onSubmit={(ev) => void onManual(ev)} className="mt-4 flex gap-2">
            <label htmlFor="ticket-code" className="sr-only">
              Mã vé
            </label>
            <input
              id="ticket-code"
              ref={inputRef}
              value={text}
              onChange={(ev) => setText(ev.target.value)}
              maxLength={MAX_CODE_LENGTH + 20}
              autoComplete="off"
              autoCapitalize="off"
              spellCheck={false}
              placeholder="Mã vé"
              className={`${fieldClass()} min-w-0 flex-1 font-mono`}
            />
            <Button type="submit" disabled={!text.trim()} loading={pending !== null && pending === text.trim()}>
              Kiểm tra
            </Button>
          </form>
        </section>
    </div>
  )
}

function CameraControls({ state, onStart, onStop }: { state: string; onStart: () => void; onStop: () => void }) {
  if (state === 'unsupported') {
    return (
      <p className="mt-2 text-sm text-muted">
        Trình duyệt này không quét QR bằng camera được. Cần Chrome / Edge trên điện thoại hoặc Safari iOS 17 trở lên, và trang
        mở bằng https. Dùng máy quét cầm tay hoặc nhập mã bên dưới.
      </p>
    )
  }
  return (
    <div className="mt-4 space-y-3">
      {state === 'denied' && (
        <Notice tone="warning">Chưa được cấp quyền dùng camera. Cho phép camera trong cài đặt trình duyệt rồi bấm lại.</Notice>
      )}
      {state === 'error' && <Notice tone="warning">Không mở được camera. Có thể ứng dụng khác đang dùng camera.</Notice>}
      {state === 'on' ? (
        <Button variant="secondary" onClick={onStop}>
          Tắt camera
        </Button>
      ) : (
        <Button onClick={onStart} loading={state === 'starting'}>
          <IconCamera className="size-4" />
          {state === 'starting' ? 'Đang mở camera...' : 'Bật camera'}
        </Button>
      )}
    </div>
  )
}

function ResultCard({
  entry,
  pending,
  entries,
  onRetry,
}: {
  entry: ScanEntry | null
  pending: string | null
  entries: ScanEntry[]
  onRetry: (code: string) => void
}) {
  if (pending !== null) {
    return (
      <div className="flex min-h-48 items-center justify-center gap-3 rounded-2xl bg-surface p-6 ring-1 ring-line">
        <Spinner className="size-6" />
        <p className="text-lg font-semibold">Đang kiểm tra vé...</p>
      </div>
    )
  }
  if (!entry) {
    return (
      <div className="grid min-h-48 place-items-center rounded-2xl border-2 border-dashed border-line p-6 text-center">
        <p className="text-muted">Chưa quét vé nào. Quét mã QR hoặc nhập mã để bắt đầu.</p>
      </div>
    )
  }
  const o = entry.outcome
  const stamp = `Lượt #${entry.id} · ${formatTime(entry.at)} · mã ${entry.code.slice(0, 8)}…`
  if (o.kind === 'failed') {
    return (
      <div>
        <ErrorBox error={o.error} />
        <p className="mt-2 text-sm text-muted">Chưa biết vé hợp lệ hay không. {stamp}</p>
        <Button className="mt-3" onClick={() => onRetry(entry.code)}>
          Kiểm tra lại vé này
        </Button>
      </div>
    )
  }
  if (o.kind === 'admitted') {
    return (
      <div className="rounded-2xl bg-success-soft p-6 ring-2 ring-success-line">
        <div className="flex items-center gap-3">
          <IconCheckCircle className="size-10 shrink-0 text-success" />
          <p className="text-3xl font-extrabold tracking-tight text-success">Mời vào</p>
        </div>
        <p className="mt-4 text-xl font-bold">{o.ticketTypeName}</p>
        <p className="mt-1 text-sm text-muted">{stamp}</p>
      </div>
    )
  }
  // Vé đã dùng: nếu chính máy này cho vào trước đó thì nói lúc nào (BE chưa trả giờ soát trong lỗi – Cần BE B20).
  const earlier =
    o.reason === 'ALREADY_CHECKED_IN'
      ? entries.find((x) => x.id !== entry.id && x.code === entry.code && x.outcome.kind === 'admitted')
      : undefined
  return (
    <div role="alert" className="rounded-2xl bg-danger-soft p-6 ring-2 ring-danger-line">
      <div className="flex items-center gap-3">
        <IconAlert className="size-10 shrink-0 text-danger" />
        <div>
          <p className="text-sm font-bold tracking-wide text-danger uppercase">Không cho vào</p>
          <p className="text-2xl font-extrabold tracking-tight">{o.title}</p>
        </div>
      </div>
      <p className="mt-4">{o.hint}</p>
      {earlier && <p className="mt-1 font-semibold">Máy này đã cho vé này vào lúc {formatTime(earlier.at)}.</p>}
      <p className="mt-2 text-sm text-muted">{stamp}</p>
    </div>
  )
}

function SessionLog({ entries, admitted }: { entries: ScanEntry[]; admitted: number }) {
  return (
    <section aria-labelledby="log-title" className="rounded-2xl bg-surface ring-1 ring-line">
      <div className="flex items-baseline justify-between gap-3 border-b border-line px-5 py-4">
        <h2 id="log-title" className="text-lg font-extrabold tracking-tight">
          Nhật ký
        </h2>
        <p className="text-sm text-muted">
          Đã cho vào <span className="font-bold text-ink tabular-nums">{formatNumber(admitted)}</span> / {formatNumber(entries.length)} lượt
        </p>
      </div>
      {entries.length === 0 ? (
        <p className="px-5 py-4 text-sm text-muted">Chưa có lượt nào.</p>
      ) : (
        <ol className="max-h-80 divide-y divide-line overflow-y-auto">
          {entries.map((x) => (
            <li key={x.id} className="flex items-center justify-between gap-3 px-5 py-2.5 text-sm">
              <span className="min-w-0">
                <span className={x.outcome.kind === 'admitted' ? 'font-semibold text-success' : x.outcome.kind === 'rejected' ? 'font-semibold text-danger' : 'font-semibold text-warn'}>
                  {x.outcome.kind === 'admitted' ? 'Cho vào' : x.outcome.kind === 'rejected' ? 'Từ chối' : 'Lỗi mạng'}
                </span>
                <span className="text-muted">
                  {' · '}
                  {x.outcome.kind === 'admitted' ? x.outcome.ticketTypeName : x.outcome.kind === 'rejected' ? x.outcome.title : 'chưa kiểm được'}
                </span>
              </span>
              <span className="shrink-0 text-muted tabular-nums">{formatTime(x.at)}</span>
            </li>
          ))}
        </ol>
      )}
      <p className="border-t border-line px-5 py-3 text-xs text-muted">Chỉ tính trên máy này, từ lúc mở trang.</p>
    </section>
  )
}

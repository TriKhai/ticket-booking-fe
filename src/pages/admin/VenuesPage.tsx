import { useState, type FormEvent } from 'react'
import { catalogApi } from '../../api/catalog'
import { toApiError, type ApiError } from '../../api/client'
import type { VenueRequest, VenueResponse } from '../../api/types'
import type { FieldErrors } from '../../auth/validation'
import { ConfirmDialog } from '../../components/ConfirmDialog'
import { ErrorBox } from '../../components/ErrorBox'
import { FilterChips } from '../../components/FilterChips'
import { FormField } from '../../components/FormField'
import { Notice } from '../../components/Notice'
import { IconEye, IconEyeOff, IconMapPin, IconPencil, IconPlus, IconSearch, IconTrash } from '../../components/icons'
import { Button } from '../../components/ui/Button'
import { fieldClass } from '../../components/ui/fieldClass'
import { Skeleton } from '../../components/ui/Skeleton'
import { validateVenue, type VenueFormValues } from '../../lib/adminValidation'
import { formatNumber } from '../../lib/format'
import { useApi } from '../../lib/useApi'

const EMPTY: VenueFormValues = { name: '', address: '', city: '', capacity: '' }

type View = '' | 'active' | 'hidden'
const VIEW_OPTIONS: { value: View; label: string }[] = [
  { value: '', label: 'Tất cả' },
  { value: 'active', label: 'Đang dùng' },
  { value: 'hidden', label: 'Đã ẩn' },
]

/** Kết quả thao tác gần nhất: thành công (xanh), lỗi (đỏ / vàng qua ErrorBox), hoặc không xoá được vì đã có sự kiện. */
type Result =
  | { tone: 'success'; text: string }
  | { tone: 'error'; error: ApiError }
  | { tone: 'in-use'; venue: VenueResponse }

const toValues = (v: VenueResponse): VenueFormValues => ({
  name: v.name,
  address: v.address,
  city: v.city,
  capacity: v.capacity === null ? '' : String(v.capacity),
})

/**
 * /admin/venues – danh sách địa điểm + form thêm/sửa bên cạnh (F5).
 * F13: thấy cả địa điểm đã ẩn (GET /admin/venues), ẩn / dùng lại, xoá địa điểm nhập nhầm (chưa có sự kiện).
 */
export function VenuesPage() {
  const venues = useApi('admin-venues', (signal) => catalogApi.adminListAllVenues(signal))
  // null = đang thêm mới; có giá trị = đang sửa địa điểm đó.
  const [editing, setEditing] = useState<VenueResponse | null>(null)
  const [query, setQuery] = useState('')
  const [view, setView] = useState<View>('')
  const [result, setResult] = useState<Result | null>(null)
  const [deleting, setDeleting] = useState<VenueResponse | null>(null)
  const [busy, setBusy] = useState<string | null>(null) // id địa điểm đang gửi ẩn / xoá
  const [justSaved, setJustSaved] = useState<string | null>(null)
  // Tăng sau mỗi lần lưu để form khởi tạo lại (thêm xong: editing vẫn null nên chỉ id thì key không đổi).
  const [formRound, setFormRound] = useState(0)

  function onSaved(saved: VenueResponse, created: boolean) {
    setResult({ tone: 'success', text: created ? `Đã thêm "${saved.name}".` : `Đã lưu "${saved.name}".` })
    setJustSaved(saved.id)
    setEditing(null)
    setFormRound((n) => n + 1)
    venues.reload()
  }

  async function setActive(venue: VenueResponse, active: boolean) {
    setBusy(venue.id)
    setResult(null)
    try {
      await catalogApi.setVenueActive(venue.id, { active })
      setResult({
        tone: 'success',
        text: active
          ? `"${venue.name}" đã dùng lại được: organizer chọn được khi tạo sự kiện.`
          : `Đã ẩn "${venue.name}". Sự kiện cũ ở đây vẫn giữ nguyên; sự kiện mới không chọn được địa điểm này.`,
      })
      setJustSaved(venue.id)
      venues.reload()
    } catch (err) {
      setResult({ tone: 'error', error: toApiError(err) })
    } finally {
      setBusy(null)
    }
  }

  async function remove(venue: VenueResponse) {
    setBusy(venue.id)
    try {
      await catalogApi.deleteVenue(venue.id)
      setResult({ tone: 'success', text: `Đã xoá "${venue.name}".` })
      if (editing?.id === venue.id) setEditing(null)
      venues.reload()
    } catch (err) {
      const apiError = toApiError(err)
      setResult(apiError.code === 'VENUE_IN_USE' ? { tone: 'in-use', venue } : { tone: 'error', error: apiError })
    } finally {
      setBusy(null)
      setDeleting(null)
    }
  }

  return (
    <div>
      <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Địa điểm</h1>
      <p className="mt-2 text-muted">
        Nơi tổ chức mà organizer chọn khi tạo sự kiện. Địa điểm không còn dùng thì <strong className="text-ink">ẩn</strong>;
        chỉ xoá được địa điểm nhập nhầm, chưa có sự kiện nào.
      </p>

      <div aria-live="polite">
        {result?.tone === 'success' && (
          <Notice tone="success" className="mt-6">
            {result.text}
          </Notice>
        )}
        {result?.tone === 'error' && <ErrorBox error={result.error} className="mt-6" />}
        {result?.tone === 'in-use' && (
          <Notice
            tone="error"
            className="mt-6"
            title={`Không xoá được "${result.venue.name}" vì đã có sự kiện ở đây.`}
            action={
              result.venue.active && (
                <Button variant="secondary" size="sm" onClick={() => void setActive(result.venue, false)}>
                  <IconEyeOff className="size-4" />
                  Ẩn địa điểm này
                </Button>
              )
            }
          >
            {result.venue.active
              ? 'Hãy ẩn để organizer không chọn được nữa. Sự kiện cũ vẫn giữ nguyên địa điểm.'
              : 'Địa điểm đã được ẩn, organizer không chọn được nữa.'}
          </Notice>
        )}
      </div>

      <div className="mt-8 grid items-start gap-6 lg:grid-cols-[1fr_22rem]">
        <section aria-labelledby="venue-list-title" className="overflow-hidden rounded-2xl bg-surface ring-1 ring-line">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line p-4 sm:px-6">
            <h2 id="venue-list-title" className="font-extrabold tracking-tight">
              {venues.status === 'success' ? `${venues.data.length} địa điểm` : 'Danh sách'}
            </h2>
            <FilterChips label="Hiện" options={VIEW_OPTIONS} value={view} onChange={setView} />
            <label className="relative w-full sm:w-64">
              <span className="sr-only">Lọc theo tên hoặc thành phố</span>
              <IconSearch className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Lọc theo tên, thành phố"
                className={`h-10 pl-9 ${fieldClass()}`}
              />
            </label>
          </div>
          <VenueList
            state={venues}
            query={query}
            view={view}
            busy={busy}
            editingId={editing?.id ?? null}
            justSaved={justSaved}
            onToggle={(v) => void setActive(v, !v.active)}
            onDelete={(v) => {
              setResult(null)
              setDeleting(v)
            }}
            onEdit={(v) => {
              setEditing(v)
              setResult(null)
              // Màn hẹp: form nằm dưới danh sách, cuộn tới cho người dùng thấy.
              document.getElementById('venue-form')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
            }}
          />
        </section>

        {/* key: đổi địa điểm đang sửa, hoặc vừa lưu xong → form khởi tạo lại. */}
        <VenueForm
          key={`${editing?.id ?? 'new'}#${formRound}`}
          editing={editing}
          onCancel={() => setEditing(null)}
          onSaved={onSaved}
        />
      </div>

      <ConfirmDialog
        open={deleting !== null}
        title="Xoá địa điểm này?"
        confirmLabel="Xoá"
        tone="danger"
        busy={busy !== null}
        onConfirm={() => deleting && void remove(deleting)}
        onClose={() => setDeleting(null)}
      >
        <strong className="text-ink">{deleting?.name}</strong> sẽ bị xoá hẳn. Chỉ xoá được khi chưa có sự kiện nào ở đây
        (kể cả nháp); nếu đã có, hãy ẩn thay vì xoá.
      </ConfirmDialog>
    </div>
  )
}

type ListProps = {
  state: ReturnType<typeof useApi<VenueResponse[]>>
  query: string
  view: View
  busy: string | null
  editingId: string | null
  justSaved: string | null
  onEdit: (v: VenueResponse) => void
  onToggle: (v: VenueResponse) => void
  onDelete: (v: VenueResponse) => void
}

function VenueList({ state, query, view, busy, editingId, justSaved, onEdit, onToggle, onDelete }: ListProps) {
  if (state.status === 'loading') {
    return (
      <div className="space-y-3 p-4 sm:px-6" aria-hidden="true">
        {Array.from({ length: 5 }, (_, i) => (
          <Skeleton key={i} className="h-14" />
        ))}
      </div>
    )
  }
  if (state.status === 'error') {
    return (
      <div className="p-4 sm:px-6">
        <ErrorBox error={state.error} onRetry={state.reload} />
      </div>
    )
  }

  const q = query.trim().toLocaleLowerCase('vi')
  const shown = state.data.filter(
    (v) =>
      (view === '' || v.active === (view === 'active')) &&
      (!q || `${v.name} ${v.city} ${v.address}`.toLocaleLowerCase('vi').includes(q)),
  )

  if (shown.length === 0) {
    return (
      <p className="px-6 py-12 text-center text-muted">
        {state.data.length === 0
          ? 'Chưa có địa điểm nào. Thêm địa điểm đầu tiên ở form bên cạnh.'
          : q
            ? `Không có địa điểm khớp "${query}".`
            : view === 'hidden'
              ? 'Không có địa điểm nào bị ẩn.'
              : 'Không có địa điểm nào đang dùng.'}
      </p>
    )
  }

  return (
    <ul className="divide-y divide-line">
      {shown.map((v) => {
        const active = v.id === editingId
        return (
          <li
            key={v.id}
            className={`flex items-center gap-4 px-4 py-3.5 sm:px-6 ${active ? 'bg-accent-soft/60' : v.id === justSaved ? 'bg-sunken/60' : ''}`}
          >
            <span className="hidden size-10 shrink-0 place-items-center rounded-lg bg-sunken text-muted sm:grid">
              <IconMapPin className="size-5" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="flex items-center gap-2 font-semibold">
                <span className={`truncate ${v.active ? '' : 'text-muted'}`}>{v.name}</span>
                {!v.active && (
                  <span className="shrink-0 rounded-full bg-sunken px-2 py-0.5 text-xs font-semibold text-muted ring-1 ring-line ring-inset">
                    Đã ẩn
                  </span>
                )}
              </p>
              <p className="text-sm text-muted sm:truncate">
                {v.address}, {v.city}
              </p>
            </div>
            <p className="hidden w-28 text-right text-sm tabular-nums sm:block">
              {v.capacity === null ? <span className="text-muted">Chưa rõ</span> : `${formatNumber(v.capacity)} chỗ`}
            </p>
            <div className="flex shrink-0">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onEdit(v)}
              aria-label={`Sửa ${v.name}`}
              aria-pressed={active}
              disabled={active}
            >
              <IconPencil className="size-4" />
              <span className="hidden sm:inline">{active ? 'Đang sửa' : 'Sửa'}</span>
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onToggle(v)}
              loading={busy === v.id}
              aria-label={v.active ? `Ẩn ${v.name}` : `Dùng lại ${v.name}`}
              title={v.active ? 'Ẩn: organizer không chọn được cho sự kiện mới' : 'Dùng lại'}
            >
              {busy !== v.id && (v.active ? <IconEyeOff className="size-4" /> : <IconEye className="size-4" />)}
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onDelete(v)}
              disabled={busy !== null}
              aria-label={`Xoá ${v.name}`}
              title="Xoá (chỉ khi chưa có sự kiện)"
              className="hover:text-danger"
            >
              <IconTrash className="size-4" />
            </Button>
            </div>
          </li>
        )
      })}
    </ul>
  )
}

type FormProps = {
  editing: VenueResponse | null
  onCancel: () => void
  onSaved: (saved: VenueResponse, created: boolean) => void
}

function VenueForm({ editing, onCancel, onSaved }: FormProps) {
  const [values, setValues] = useState(() => (editing ? toValues(editing) : EMPTY))
  const [errors, setErrors] = useState<FieldErrors>({})
  const [error, setError] = useState<ApiError | null>(null)
  const [saving, setSaving] = useState(false)
  const set = (key: keyof VenueFormValues) => (value: string) => setValues((prev) => ({ ...prev, [key]: value }))

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const found = validateVenue(values)
    setErrors(found)
    setError(null)
    if (Object.keys(found).length > 0) return

    const body: VenueRequest = {
      name: values.name.trim(),
      address: values.address.trim(),
      city: values.city.trim(),
      capacity: values.capacity.trim() === '' ? null : Number(values.capacity),
    }
    setSaving(true)
    try {
      const saved = editing ? await catalogApi.updateVenue(editing.id, body) : await catalogApi.createVenue(body)
      onSaved(saved, !editing)
    } catch (err) {
      const apiError = toApiError(err)
      if (apiError.code === 'VALIDATION_FAILED') setErrors(apiError.fieldErrors)
      setError(apiError)
    } finally {
      setSaving(false)
    }
  }

  return (
    <form
      id="venue-form"
      onSubmit={submit}
      noValidate
      aria-labelledby="venue-form-title"
      className="scroll-mt-24 rounded-2xl bg-surface p-5 ring-1 ring-line sm:p-6 lg:sticky lg:top-24"
    >
      <h2 id="venue-form-title" className="text-lg font-extrabold tracking-tight">
        {editing ? 'Sửa địa điểm' : 'Thêm địa điểm'}
      </h2>
      {editing && <p className="mt-1 truncate text-sm text-muted">{editing.name}</p>}

      {error && error.code !== 'VALIDATION_FAILED' && (
        <div className="mt-4">
          <ErrorBox error={error} />
        </div>
      )}

      <div className="mt-5 space-y-4">
        <FormField label="Tên địa điểm" value={values.name} onChange={set('name')} error={errors.name} maxLength={200} />
        <FormField label="Địa chỉ" value={values.address} onChange={set('address')} error={errors.address} maxLength={300} />
        <FormField label="Thành phố" value={values.city} onChange={set('city')} error={errors.city} maxLength={100} />
        <FormField
          label="Sức chứa"
          type="number"
          inputMode="numeric"
          min={1}
          value={values.capacity}
          onChange={set('capacity')}
          error={errors.capacity}
          hint="Số chỗ ngồi. Để trống nếu chưa rõ."
        />
      </div>

      <div className="mt-6 flex gap-2">
        <Button type="submit" loading={saving} className="flex-1">
          {editing ? (
            'Lưu thay đổi'
          ) : (
            <>
              <IconPlus className="size-4" />
              Thêm địa điểm
            </>
          )}
        </Button>
        {editing && (
          <Button variant="ghost" onClick={onCancel}>
            Thôi
          </Button>
        )}
      </div>
    </form>
  )
}

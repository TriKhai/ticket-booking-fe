import { useState, type FormEvent } from 'react'
import { catalogApi } from '../../api/catalog'
import { toApiError, type ApiError } from '../../api/client'
import type { VenueRequest, VenueResponse } from '../../api/types'
import type { FieldErrors } from '../../auth/validation'
import { ErrorBox } from '../../components/ErrorBox'
import { FormField } from '../../components/FormField'
import { Notice } from '../../components/Notice'
import { IconMapPin, IconPencil, IconPlus, IconSearch } from '../../components/icons'
import { Button } from '../../components/ui/Button'
import { fieldClass } from '../../components/ui/fieldClass'
import { Skeleton } from '../../components/ui/Skeleton'
import { validateVenue, type VenueFormValues } from '../../lib/adminValidation'
import { formatNumber } from '../../lib/format'
import { useApi } from '../../lib/useApi'

const EMPTY: VenueFormValues = { name: '', address: '', city: '', capacity: '' }

const toValues = (v: VenueResponse): VenueFormValues => ({
  name: v.name,
  address: v.address,
  city: v.city,
  capacity: v.capacity === null ? '' : String(v.capacity),
})

/** /admin/venues – danh sách địa điểm + form thêm/sửa bên cạnh (F5). */
export function VenuesPage() {
  const venues = useApi('venues', (signal) => catalogApi.listAllVenues(signal))
  // null = đang thêm mới; có giá trị = đang sửa địa điểm đó.
  const [editing, setEditing] = useState<VenueResponse | null>(null)
  const [query, setQuery] = useState('')
  const [notice, setNotice] = useState<string | null>(null)
  const [justSaved, setJustSaved] = useState<string | null>(null)
  // Tăng sau mỗi lần lưu để form khởi tạo lại (thêm xong: editing vẫn null nên chỉ id thì key không đổi).
  const [formRound, setFormRound] = useState(0)

  function onSaved(saved: VenueResponse, created: boolean) {
    setNotice(created ? `Đã thêm "${saved.name}".` : `Đã lưu "${saved.name}".`)
    setJustSaved(saved.id)
    setEditing(null)
    setFormRound((n) => n + 1)
    venues.reload()
  }

  return (
    <div>
      <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Địa điểm</h1>
      <p className="mt-2 text-muted">Nơi tổ chức mà organizer chọn khi tạo sự kiện. Chưa có chức năng xoá (BE chưa hỗ trợ).</p>

      <div aria-live="polite">
        {notice && (
          <Notice tone="success" className="mt-6">
            {notice}
          </Notice>
        )}
      </div>

      <div className="mt-8 grid items-start gap-6 lg:grid-cols-[1fr_22rem]">
        <section aria-labelledby="venue-list-title" className="overflow-hidden rounded-2xl bg-surface ring-1 ring-line">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line p-4 sm:px-6">
            <h2 id="venue-list-title" className="font-extrabold tracking-tight">
              {venues.status === 'success' ? `${venues.data.length} địa điểm` : 'Danh sách'}
            </h2>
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
            editingId={editing?.id ?? null}
            justSaved={justSaved}
            onEdit={(v) => {
              setEditing(v)
              setNotice(null)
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
    </div>
  )
}

type ListProps = {
  state: ReturnType<typeof useApi<VenueResponse[]>>
  query: string
  editingId: string | null
  justSaved: string | null
  onEdit: (v: VenueResponse) => void
}

function VenueList({ state, query, editingId, justSaved, onEdit }: ListProps) {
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
  const shown = q
    ? state.data.filter((v) => `${v.name} ${v.city} ${v.address}`.toLocaleLowerCase('vi').includes(q))
    : state.data

  if (shown.length === 0) {
    return (
      <p className="px-6 py-12 text-center text-muted">
        {state.data.length === 0 ? 'Chưa có địa điểm nào. Thêm địa điểm đầu tiên ở form bên cạnh.' : `Không có địa điểm khớp "${query}".`}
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
              <p className="truncate font-semibold">{v.name}</p>
              <p className="text-sm text-muted sm:truncate">
                {v.address}, {v.city}
              </p>
            </div>
            <p className="hidden w-28 text-right text-sm tabular-nums sm:block">
              {v.capacity === null ? <span className="text-muted">Chưa rõ</span> : `${formatNumber(v.capacity)} chỗ`}
            </p>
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

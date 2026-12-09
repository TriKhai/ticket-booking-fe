import { useState, type FormEvent } from 'react'
import { catalogApi } from '../../api/catalog'
import { toApiError, type ApiError } from '../../api/client'
import type { CategoryResponse } from '../../api/types'
import type { FieldErrors } from '../../auth/validation'
import { ErrorBox } from '../../components/ErrorBox'
import { FormField } from '../../components/FormField'
import { CategoryIcon, IconEye, IconEyeOff, IconPencil, IconPlus } from '../../components/icons'
import { Notice } from '../../components/Notice'
import { Button } from '../../components/ui/Button'
import { fieldClass } from '../../components/ui/fieldClass'
import { Skeleton } from '../../components/ui/Skeleton'
import { validateCategory, validateCategoryName } from '../../lib/adminValidation'
import { userMessage } from '../../lib/errors'
import { useApi } from '../../lib/useApi'

type Result = { tone: 'success'; text: string } | { tone: 'error'; error: ApiError }

/**
 * /admin/categories (F13): thể loại (cả đã ẩn), thêm, đổi tên, ẩn / dùng lại.
 * Không có xoá: thể loại gắn với sự kiện, BE chỉ cho ẩn. Mã cố định sau khi tạo (dùng trong URL lọc).
 */
export function CategoriesPage() {
  const categories = useApi('admin-categories', (signal) => catalogApi.adminListCategories(signal))
  const [result, setResult] = useState<Result | null>(null)
  const [renaming, setRenaming] = useState<number | null>(null)
  const [busy, setBusy] = useState<number | null>(null)
  const [formRound, setFormRound] = useState(0)

  function done(text: string) {
    setResult({ tone: 'success', text })
    categories.reload()
  }

  async function setActive(c: CategoryResponse, active: boolean) {
    setBusy(c.id)
    setResult(null)
    try {
      await catalogApi.setCategoryActive(c.id, { active })
      done(
        active
          ? `"${c.name}" đã dùng lại được.`
          : `Đã ẩn "${c.name}". Sự kiện đang có thể loại này vẫn giữ nguyên; sự kiện mới không chọn được, trang công khai không còn ô lọc này.`,
      )
    } catch (err) {
      setResult({ tone: 'error', error: toApiError(err) })
    } finally {
      setBusy(null)
    }
  }

  return (
    <div>
      <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Thể loại</h1>
      <p className="mt-2 text-muted">
        Dùng để phân loại và lọc sự kiện. Thể loại không dùng nữa thì ẩn (không xoá được vì sự kiện cũ còn gắn với nó).
      </p>

      <div aria-live="polite">
        {result?.tone === 'success' && (
          <Notice tone="success" className="mt-6">
            {result.text}
          </Notice>
        )}
        {result?.tone === 'error' && <ErrorBox error={result.error} className="mt-6" />}
      </div>

      <div className="mt-8 grid items-start gap-6 lg:grid-cols-[1fr_22rem]">
        <section aria-labelledby="category-list-title" className="overflow-hidden rounded-2xl bg-surface ring-1 ring-line">
          <h2 id="category-list-title" className="border-b border-line p-4 font-extrabold tracking-tight sm:px-6">
            {categories.status === 'success' ? `${categories.data.length} thể loại` : 'Danh sách'}
          </h2>
          {categories.status === 'loading' && (
            <div className="space-y-3 p-4 sm:px-6" aria-hidden="true">
              {Array.from({ length: 5 }, (_, i) => (
                <Skeleton key={i} className="h-12" />
              ))}
            </div>
          )}
          {categories.status === 'error' && (
            <div className="p-4 sm:px-6">
              <ErrorBox error={categories.error} onRetry={categories.reload} />
            </div>
          )}
          {categories.status === 'success' && (
            <ul className="divide-y divide-line">
              {categories.data.map((c) =>
                renaming === c.id ? (
                  <RenameRow
                    key={c.id}
                    category={c}
                    onCancel={() => setRenaming(null)}
                    onSaved={(saved) => {
                      setRenaming(null)
                      done(`Đã đổi tên thành "${saved.name}".`)
                    }}
                  />
                ) : (
                  <li key={c.id} className="flex items-center gap-4 px-4 py-3 sm:px-6">
                    <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-sunken text-muted">
                      <CategoryIcon code={c.code} className="size-5" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="flex items-center gap-2 font-semibold">
                        <span className={`truncate ${c.active ? '' : 'text-muted'}`}>{c.name}</span>
                        {!c.active && (
                          <span className="shrink-0 rounded-full bg-sunken px-2 py-0.5 text-xs font-semibold text-muted ring-1 ring-line ring-inset">
                            Đã ẩn
                          </span>
                        )}
                      </p>
                      <p className="truncate font-mono text-xs text-muted">{c.code}</p>
                    </div>
                    <div className="flex shrink-0">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setResult(null)
                          setRenaming(c.id)
                        }}
                        aria-label={`Đổi tên ${c.name}`}
                      >
                        <IconPencil className="size-4" />
                        <span className="hidden sm:inline">Đổi tên</span>
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => void setActive(c, !c.active)}
                        loading={busy === c.id}
                        aria-label={c.active ? `Ẩn ${c.name}` : `Dùng lại ${c.name}`}
                      >
                        {busy !== c.id && (c.active ? <IconEyeOff className="size-4" /> : <IconEye className="size-4" />)}
                        <span className="hidden sm:inline">{c.active ? 'Ẩn' : 'Dùng lại'}</span>
                      </Button>
                    </div>
                  </li>
                ),
              )}
            </ul>
          )}
        </section>

        <CreateForm
          key={formRound}
          onCreated={(c) => {
            setFormRound((n) => n + 1)
            done(`Đã thêm thể loại "${c.name}" (${c.code}).`)
          }}
        />
      </div>
    </div>
  )
}

function RenameRow({ category, onCancel, onSaved }: { category: CategoryResponse; onCancel: () => void; onSaved: (c: CategoryResponse) => void }) {
  const [name, setName] = useState(category.name)
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const invalid = validateCategoryName(name)
    setError(invalid)
    if (invalid) return
    setSaving(true)
    try {
      onSaved(await catalogApi.renameCategory(category.id, { name: name.trim() }))
    } catch (err) {
      const apiError = toApiError(err)
      setError(apiError.fieldErrors.name ?? userMessage(apiError))
      setSaving(false)
    }
  }

  return (
    <li className="bg-accent-soft/40 px-4 py-3 sm:px-6">
      <form onSubmit={submit} noValidate className="flex flex-wrap items-start gap-2">
        <div className="min-w-0 flex-1">
          <label htmlFor={`rename-${category.id}`} className="sr-only">
            Tên mới cho {category.code}
          </label>
          <input
            id={`rename-${category.id}`}
            value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => e.key === 'Escape' && onCancel()}
            maxLength={100}
            autoFocus
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? `rename-${category.id}-error` : undefined}
            className={`h-9 text-sm ${fieldClass(error ?? undefined)}`}
          />
          {error && (
            <p id={`rename-${category.id}-error`} className="mt-1 text-sm text-danger">
              {error}
            </p>
          )}
          <p className="mt-1 font-mono text-xs text-muted">{category.code}</p>
        </div>
        <Button type="submit" size="sm" loading={saving} disabled={name.trim() === category.name}>
          Lưu
        </Button>
        <Button variant="ghost" size="sm" onClick={onCancel}>
          Thôi
        </Button>
      </form>
    </li>
  )
}

function CreateForm({ onCreated }: { onCreated: (c: CategoryResponse) => void }) {
  const [values, setValues] = useState({ code: '', name: '' })
  const [errors, setErrors] = useState<FieldErrors>({})
  const [error, setError] = useState<ApiError | null>(null)
  const [saving, setSaving] = useState(false)

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const found = validateCategory(values)
    setErrors(found)
    setError(null)
    if (Object.keys(found).length > 0) return
    setSaving(true)
    try {
      onCreated(await catalogApi.createCategory({ code: values.code.trim(), name: values.name.trim() }))
    } catch (err) {
      const apiError = toApiError(err)
      if (apiError.code === 'CATEGORY_CODE_DUPLICATED') setErrors({ code: 'Mã này đã có. Chọn mã khác.' })
      else if (apiError.code === 'VALIDATION_FAILED') setErrors(apiError.fieldErrors)
      else setError(apiError)
      setSaving(false)
    }
  }

  return (
    <form onSubmit={submit} noValidate aria-labelledby="category-form-title" className="rounded-2xl bg-surface p-5 ring-1 ring-line sm:p-6 lg:sticky lg:top-24">
      <h2 id="category-form-title" className="text-lg font-extrabold tracking-tight">
        Thêm thể loại
      </h2>
      {error && <ErrorBox error={error} className="mt-4" />}
      <div className="mt-5 space-y-4">
        <FormField label="Tên thể loại" value={values.name} onChange={(v) => setValues((p) => ({ ...p, name: v }))} error={errors.name} maxLength={100} placeholder="vd Hài độc thoại" />
        <FormField
          label="Mã"
          value={values.code}
          // Tự viết hoa và đổi khoảng trắng / gạch ngang thành _ cho đỡ gõ sai
          onChange={(v) => setValues((p) => ({ ...p, code: v.toUpperCase().replace(/[\s-]/g, '_') }))}
          error={errors.code}
          hint="Chữ in hoa không dấu, số, dấu _. Dùng trong đường dẫn lọc, không đổi được sau khi tạo."
          maxLength={30}
          placeholder="vd STAND_UP_COMEDY"
          spellCheck={false}
          autoComplete="off"
          className="[&_input]:font-mono [&_input]:text-sm"
        />
      </div>
      <Button type="submit" loading={saving} block className="mt-6">
        <IconPlus className="size-4" />
        Thêm thể loại
      </Button>
    </form>
  )
}

import { useEffect, useRef, useState } from 'react'
import AIcon from '../../components/AIcon'
import { ABtn } from '../../components/ui'
import { useDeleteMedia, useRole } from '../../hooks/useAdmin'

export const MB = 1024 * 1024
export const MAX_VIDEO_MB = 100
export const MAX_IMAGE_MB = 10
export const MAX_FILES = 20

export const fmtBytes = (n) => (n >= MB ? `${(n / MB).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`)

export const controlCls =
  'w-full rounded-xl border border-line bg-surface px-3 py-2.5 text-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/30 disabled:opacity-60 aria-[invalid=true]:border-red-500'

export const GroupTitle = ({ children, first }) => (
  <h3 className={`text-xs font-semibold uppercase tracking-wider text-muted ${first ? '' : 'pt-3'}`}>{children}</h3>
)

// Label + hint + error around any control
export function Field({ id, label, required, hint, error, children }) {
  return (
    <div>
      {label && (
        <label htmlFor={id} className="mb-1 block text-sm font-medium">
          {label}
          {required && <span className="ml-0.5 text-red-500">*</span>}
        </label>
      )}
      {children}
      {error ? (
        <p role="alert" className="mt-1 text-sm text-red-600 dark:text-red-400">
          {error}
        </p>
      ) : (
        hint && <p className="mt-1 text-xs text-muted">{hint}</p>
      )}
    </div>
  )
}

export function TextField({ id, label, required, hint, error, multiline, ...props }) {
  const Tag = multiline ? 'textarea' : 'input'
  return (
    <Field id={id} label={label} required={required} hint={hint} error={error}>
      <Tag id={id} aria-invalid={error ? true : undefined} className={controlCls} {...props} />
    </Field>
  )
}

export function SelectField({ id, label, required, hint, error, options, emptyLabel, ...props }) {
  return (
    <Field id={id} label={label} required={required} hint={hint} error={error}>
      <select id={id} aria-invalid={error ? true : undefined} className={`${controlCls} cursor-pointer`} {...props}>
        {emptyLabel !== undefined && <option value="">{emptyLabel}</option>}
        {options.map((o) => (
          <option key={o} value={o}>
            {o}
          </option>
        ))}
      </select>
    </Field>
  )
}

export function Toggle({ label, hint, checked, onChange }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="flex w-full cursor-pointer items-center justify-between gap-4 rounded-xl border border-line px-4 py-3 text-left transition hover:bg-fg/5"
    >
      <span>
        <span className="block text-sm font-medium">{label}</span>
        {hint && <span className="block text-xs text-muted">{hint}</span>}
      </span>
      <span className={`relative h-6 w-11 shrink-0 rounded-full transition ${checked ? 'bg-brand-500 shadow-[0_0_14px] shadow-brand-500/60' : 'bg-fg/20'}`}>
        <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${checked ? 'left-[1.375rem]' : 'left-0.5'}`} />
      </span>
    </button>
  )
}

export function ProgressBar({ value }) {
  return (
    <div role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={value} className="h-2 overflow-hidden rounded-full bg-fg/10">
      <div className="h-full rounded-full bg-gradient-to-r from-brand-600 to-brand-400 transition-[width] duration-200" style={{ width: `${value}%` }} />
    </div>
  )
}

// Pick (or drop) files. `accept` is a list of MIME prefixes, e.g. ['image/']. Wrong type or too big files are refused here.
export function FileField({ id, label, accept, maxMB, multiple = false, files, onChange, required, hint, error, current }) {
  const [problem, setProblem] = useState('')
  const [dragging, setDragging] = useState(false)
  const [previews, setPreviews] = useState([])
  const input = useRef(null)

  useEffect(() => {
    const urls = files.map((f) => (f.type.startsWith('image/') ? URL.createObjectURL(f) : null))
    setPreviews(urls)
    return () => {
      urls.forEach((u) => u && URL.revokeObjectURL(u))
    }
  }, [files])

  const take = (list) => {
    const ok = []
    const bad = []
    for (const f of Array.from(list ?? [])) {
      if (!accept.some((p) => f.type.startsWith(p))) bad.push(`${f.name} is not an allowed file type`)
      else if (f.size > maxMB * MB) bad.push(`${f.name} is larger than ${maxMB} MB`)
      else ok.push(f)
    }
    setProblem(bad.join('. '))
    if (ok.length) onChange(multiple ? [...files, ...ok].slice(0, MAX_FILES) : [ok[0]])
  }

  const shownError = error || problem

  return (
    <Field id={id} label={label} required={required} hint={hint ?? `Up to ${maxMB} MB${multiple ? `, ${MAX_FILES} files at most` : ''}`} error={shownError}>
      <input
        ref={input}
        id={id}
        type="file"
        multiple={multiple}
        accept={accept.map((p) => `${p}*`).join(',')}
        className="sr-only"
        onChange={(e) => {
          take(e.target.files)
          e.target.value = ''
        }}
      />
      <button
        type="button"
        onClick={() => input.current?.click()}
        onDragOver={(e) => {
          e.preventDefault()
          setDragging(true)
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault()
          setDragging(false)
          take(e.dataTransfer.files)
        }}
        aria-invalid={shownError ? true : undefined}
        className={`flex w-full cursor-pointer flex-col items-center gap-1 rounded-xl border-2 border-dashed px-4 py-5 text-center text-sm transition ${
          dragging ? 'border-brand-500 bg-brand-500/10' : shownError ? 'border-red-500' : 'border-line hover:bg-fg/5'
        }`}
      >
        <AIcon name="upload" className="h-5 w-5 text-accent" />
        <span className="font-medium">{files.length && !multiple ? 'Choose a different file' : multiple ? 'Choose files or drop them here' : 'Choose a file or drop it here'}</span>
      </button>

      {current && files.length === 0 && <div className="mt-2 text-xs text-muted">{current}</div>}

      {files.length > 0 && (
        <ul className="mt-2 space-y-2">
          {files.map((f, i) => (
            <li key={`${f.name}-${i}`} className="flex items-center gap-3 rounded-xl border border-line p-2">
              {previews[i] ? (
                <img src={previews[i]} alt="" className="h-10 w-10 shrink-0 rounded-lg object-cover" />
              ) : (
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-brand-500/15 text-accent">
                  <AIcon name={f.type.startsWith('audio/') ? 'music' : 'film'} className="h-5 w-5" />
                </span>
              )}
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium">{f.name}</span>
                <span className="block text-xs text-muted">{fmtBytes(f.size)}</span>
              </span>
              <button
                type="button"
                aria-label={`Remove ${f.name}`}
                onClick={() => onChange(files.filter((_, j) => j !== i))}
                className="grid h-8 w-8 shrink-0 cursor-pointer place-items-center rounded-full hover:bg-fg/10"
              >
                <AIcon name="x" className="h-4 w-4" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </Field>
  )
}

// Sticky bottom bar of a form: error, upload progress, Cancel and Save
export function SubmitBar({ pending, progress, label, onCancel, error }) {
  return (
    <div className="sticky -bottom-5 -mx-5 mt-6 space-y-3 border-t border-line bg-[color:var(--surface)] px-5 py-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
      {error && (
        <p role="alert" className="rounded-xl bg-red-500/10 p-3 text-sm text-red-700 dark:text-red-300">
          {error}
        </p>
      )}
      {pending && <ProgressBar value={progress} />}
      <div className="flex gap-2">
        {onCancel && (
          <ABtn className="flex-1" onClick={onCancel} disabled={pending}>
            Cancel
          </ABtn>
        )}
        <ABtn type="submit" tone="primary" className="flex-1" loading={pending}>
          {pending ? (progress < 100 ? `Uploading ${progress}%` : 'Saving…') : label}
        </ABtn>
      </div>
    </div>
  )
}

// Keeps the sheet from closing while an upload is running
export function useBusyGuard(busyRef, pending) {
  useEffect(() => {
    busyRef.current = pending
    return () => {
      busyRef.current = false
    }
  }, [busyRef, pending])
}

export const safeHttps = (u) => /^https:\/\/\S+$/i.test(String(u ?? '').trim())

export function DetailRow({ label, children }) {
  return (
    <div className="flex justify-between gap-4 py-2.5 text-sm">
      <dt className="shrink-0 text-muted">{label}</dt>
      <dd className="min-w-0 break-words text-right font-medium">{children || <span className="text-muted">-</span>}</dd>
    </div>
  )
}

// The details of one item, with Edit (Managers and Owners) and Delete (Owners) underneath.
// `renderForm` returns the edit form.
export function ItemPanel({ kind, noun, item, onClose, view, renderForm }) {
  const { isEditor, isOwner } = useRole()
  const remove = useDeleteMedia(kind)
  const [mode, setMode] = useState('view') // 'view' | 'edit' | 'delete'
  const [password, setPassword] = useState('')

  if (mode === 'edit') return renderForm({ item, onDone: onClose, onCancel: () => setMode('view') })

  return (
    <>
      {view}
      <div className="sticky -bottom-5 -mx-5 mt-6 border-t border-line bg-[color:var(--surface)] px-5 py-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
        {!isEditor ? (
          <p className="text-center text-xs text-muted">You have view-only access.</p>
        ) : mode === 'delete' ? (
          <form
            className="space-y-3"
            onSubmit={(e) => {
              e.preventDefault()
              remove.mutate({ id: item.id, password }, { onSuccess: onClose })
            }}
          >
            <label htmlFor="del-media-pass" className="block text-sm font-medium">
              Enter your password to delete this {noun}
            </label>
            <input
              id="del-media-pass"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={controlCls}
            />
            {remove.error && (
              <p role="alert" className="rounded-xl bg-red-500/10 p-3 text-sm text-red-700 dark:text-red-300">
                {remove.error.message}
              </p>
            )}
            <div className="flex gap-2">
              <ABtn className="flex-1" onClick={() => setMode('view')} disabled={remove.isPending}>
                Cancel
              </ABtn>
              <ABtn type="submit" tone="danger" className="flex-1" loading={remove.isPending} disabled={!password}>
                Delete
              </ABtn>
            </div>
          </form>
        ) : (
          <div className="flex gap-2">
            <ABtn tone="primary" icon="pencil" className="flex-1" onClick={() => setMode('edit')}>
              Edit
            </ABtn>
            {isOwner && (
              <ABtn tone="dangerOutline" icon="trash" onClick={() => setMode('delete')}>
                Delete
              </ABtn>
            )}
          </div>
        )}
      </div>
    </>
  )
}
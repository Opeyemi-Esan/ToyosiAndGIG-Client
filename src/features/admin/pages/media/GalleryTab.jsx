import { useCallback, useRef, useState } from 'react'
import { safeUrl } from '../../../../shared/utils/security'
import AIcon from '../../components/AIcon'
import Sheet from '../../components/Sheet'
import { ABtn, EmptyState, ErrorState, Skeleton } from '../../components/ui'
import { useAdminGallery, useRole, useSaveMedia } from '../../hooks/useAdmin'
import { fmtDate } from '../../utils/adminFormat'
import { DetailRow, FileField, ItemPanel, MAX_IMAGE_MB, MAX_VIDEO_MB, SubmitBar, TextField, useBusyGuard } from './MediaShared'

const PAGE_SIZE = 12
const FILTERS = [
  ['', 'All'],
  ['Image', 'Photos'],
  ['Videos', 'Videos'],
]

function Preview({ item, controls = false }) {
  const url = safeUrl(item.fileUrl)
  if (!url) return <div className="grid h-full w-full place-items-center bg-fg/10 text-muted"><AIcon name="image" className="h-8 w-8" /></div>
  if (item.mediaType === 'Videos') {
    return <video src={url} controls={controls} muted={!controls} playsInline preload="metadata" className="h-full w-full bg-black object-cover" />
  }
  return <img src={url} alt={item.title || ''} loading="lazy" decoding="async" className="h-full w-full object-cover" />
}

function GalleryView({ item }) {
  return (
    <>
      <div className="overflow-hidden rounded-2xl bg-black">
        {item.mediaType === 'Videos' ? (
          <video src={safeUrl(item.fileUrl) ?? undefined} controls preload="metadata" playsInline className="max-h-[60dvh] w-full" />
        ) : (
          <img src={safeUrl(item.fileUrl) ?? undefined} alt={item.title || ''} className="max-h-[60dvh] w-full object-contain" />
        )}
      </div>
      <dl className="mt-4 divide-y divide-line">
        <DetailRow label="Title">{item.title}</DetailRow>
        <DetailRow label="Description">{item.description}</DetailRow>
        <DetailRow label="Type">{item.mediaType === 'Videos' ? 'Video' : 'Photo'}</DetailRow>
        <DetailRow label="Captured">{fmtDate(item.capturedDate)}</DetailRow>
        <DetailRow label="Uploaded">{fmtDate(item.uploadedAt)}</DetailRow>
      </dl>
    </>
  )
}

// ---- Upload one or many ---------------------------------------------------------------------------------------
function UploadForm({ onDone, onCancel, busy }) {
  const save = useSaveMedia('gallery')
  const [progress, setProgress] = useState(0)
  const [kind, setKind] = useState('Image')
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [files, setFiles] = useState([])
  const [error, setError] = useState('')
  const [result, setResult] = useState(null)
  useBusyGuard(busy, save.isPending)

  const isVideo = kind === 'Videos'

  function submit(e) {
    e.preventDefault()
    if (files.length === 0) {
      setError(`Please choose at least one ${isVideo ? 'video' : 'photo'}`)
      document.getElementById('gal-files')?.focus()
      return
    }
    setProgress(0)
    save.mutate(
      { onProgress: setProgress, fields: { Title: title.trim(), Description: description.trim(), MediaType: kind, Files: files } },
      {
        onSuccess: (data) => {
          const failed = data?.failed ?? []
          if (failed.length === 0) onDone()
          else setResult({ uploaded: data?.uploaded?.length ?? 0, failed })
        },
      },
    )
  }

  if (result) {
    return (
      <div>
        <p className="rounded-xl bg-emerald-500/10 p-3 text-sm text-emerald-700 dark:text-emerald-300">
          {result.uploaded} uploaded, {result.failed.length} could not be uploaded.
        </p>
        <ul className="mt-4 space-y-2">
          {result.failed.map((f, i) => (
            <li key={`${f.fileName}-${i}`} className="rounded-xl border border-red-500/30 p-3 text-sm">
              <p className="break-all font-medium">{f.fileName}</p>
              <p className="text-red-600 dark:text-red-400">{f.reason}</p>
            </li>
          ))}
        </ul>
        <ABtn tone="primary" className="mt-6 w-full" onClick={onDone}>
          Done
        </ABtn>
      </div>
    )
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <div role="group" aria-label="What are you uploading?" className="glass inline-flex rounded-full p-1">
        {[
          ['Image', 'Photos'],
          ['Videos', 'Videos'],
        ].map(([value, label]) => (
          <button
            key={value}
            type="button"
            aria-pressed={kind === value}
            disabled={save.isPending}
            onClick={() => {
              setKind(value)
              setFiles([])
              setError('')
            }}
            className={`cursor-pointer rounded-full px-5 py-1.5 text-sm font-medium transition ${kind === value ? 'bg-brand-500 text-ink shadow-[0_0_20px_-6px] shadow-brand-500' : 'text-muted hover:text-fg'}`}
          >
            {label}
          </button>
        ))}
      </div>

      <FileField
        id="gal-files"
        label={isVideo ? 'Videos' : 'Photos'}
        required
        multiple
        accept={[isVideo ? 'video/' : 'image/']}
        maxMB={isVideo ? MAX_VIDEO_MB : MAX_IMAGE_MB}
        files={files}
        onChange={(f) => {
          setFiles(f)
          setError('')
        }}
        error={error}
      />
      <TextField id="gal-title" label="Title" maxLength={200} value={title} onChange={(e) => setTitle(e.target.value)} hint="Optional. Applies to every file in this upload." />
      <TextField id="gal-desc" label="Description" multiline rows={3} maxLength={1000} value={description} onChange={(e) => setDescription(e.target.value)} />

      <SubmitBar pending={save.isPending} progress={progress} label={files.length > 1 ? `Upload ${files.length} files` : 'Upload'} onCancel={onCancel} error={save.error?.message} />
    </form>
  )
}

// ---- Edit one -----------------------------------------------------------------------------------------------------
function EditForm({ item, onDone, onCancel, busy }) {
  const save = useSaveMedia('gallery')
  const [progress, setProgress] = useState(0)
  const [v, setV] = useState({
    title: item.title ?? '',
    description: item.description ?? '',
    capturedDate: item.capturedDate ? String(item.capturedDate).slice(0, 10) : '',
  })
  const [files, setFiles] = useState([])
  const [errors, setErrors] = useState({})
  useBusyGuard(busy, save.isPending)

  const isVideo = item.mediaType === 'Videos'
  const set = (k) => (e) => {
    setV((p) => ({ ...p, [k]: e.target.value }))
    if (errors[k]) setErrors((p) => ({ ...p, [k]: '' }))
  }

  function submit(e) {
    e.preventDefault()
    const found = {}
    if (!v.title.trim()) found.title = 'Title is required'
    if (!v.capturedDate) found.capturedDate = 'Date is required'
    setErrors(found)
    const first = Object.keys(found)[0]
    if (first) {
      document.getElementById(`gal-${first}`)?.focus()
      return
    }
    setProgress(0)
    save.mutate(
      {
        id: item.id,
        onProgress: setProgress,
        fields: { Title: v.title.trim(), Description: v.description.trim(), MediaType: item.mediaType, CapturedDate: v.capturedDate, File: files[0] },
      },
      { onSuccess: onDone },
    )
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <TextField id="gal-title" label="Title" required maxLength={200} value={v.title} onChange={set('title')} error={errors.title} />
      <TextField id="gal-description" label="Description" multiline rows={3} maxLength={1000} value={v.description} onChange={set('description')} />
      <TextField id="gal-capturedDate" label="Date captured" type="date" required value={v.capturedDate} onChange={set('capturedDate')} error={errors.capturedDate} />
      <FileField
        id="gal-file"
        label={isVideo ? 'Replace the video' : 'Replace the photo'}
        accept={[isVideo ? 'video/' : 'image/']}
        maxMB={isVideo ? MAX_VIDEO_MB : MAX_IMAGE_MB}
        files={files}
        onChange={setFiles}
        current="Leave this empty to keep the current file."
      />
      <SubmitBar pending={save.isPending} progress={progress} label="Save changes" onCancel={onCancel} error={save.error?.message} />
    </form>
  )
}

export default function GalleryTab() {
  const { isEditor } = useRole()
  const [filter, setFilter] = useState('')
  const [page, setPage] = useState(1)
  const [panel, setPanel] = useState(null) // { item } | { create: true }
  const busy = useRef(false)
  const close = useCallback(() => {
    if (!busy.current) setPanel(null)
  }, [])

  const { data, isPending, isError, isPlaceholderData, refetch } = useAdminGallery({ mediaType: filter, pageNumber: page, pageSize: PAGE_SIZE })
  const items = data?.items ?? []
  const totalPages = data?.totalPages ?? 1

  return (
    <>
      <div className="glass flex flex-col gap-3 rounded-2xl p-3 sm:flex-row sm:items-center sm:justify-between sm:p-4">
        <div className="-mx-1 flex gap-2 overflow-x-auto px-1">
          {FILTERS.map(([value, label]) => (
            <button
              key={label}
              type="button"
              aria-pressed={filter === value}
              onClick={() => {
                setFilter(value)
                setPage(1)
              }}
              className={`shrink-0 cursor-pointer rounded-full border px-4 py-1.5 text-sm font-medium transition ${
                filter === value ? 'border-brand-500 bg-brand-500/15 text-accent shadow-[0_0_20px_-8px] shadow-brand-500' : 'border-line text-muted hover:bg-fg/5'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        {isEditor && (
          <ABtn tone="primary" icon="upload" onClick={() => setPanel({ create: true })}>
            Upload
          </ABtn>
        )}
      </div>

      <div className="mt-4">
        {isPending ? (
          <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 xl:grid-cols-4">
            {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
              <Skeleton key={i} className="aspect-square" />
            ))}
          </div>
        ) : isError ? (
          <ErrorState message="We couldn't load the gallery." onRetry={refetch} />
        ) : items.length === 0 ? (
          <EmptyState icon="image" title="Nothing here yet" text="Photos and videos you upload will show on the Gallery page.">
            {isEditor && (
              <ABtn tone="primary" icon="upload" onClick={() => setPanel({ create: true })}>
                Upload
              </ABtn>
            )}
          </EmptyState>
        ) : (
          <div className={isPlaceholderData ? 'opacity-60 transition-opacity' : 'transition-opacity'}>
            <p className="mb-2 text-sm text-muted">{data.totalCount} in total</p>
            <ul className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 xl:grid-cols-4">
              {items.map((g, i) => (
                <li key={g.id} className="rise" style={{ animationDelay: `${Math.min(i, 8) * 30}ms` }}>
                  <button
                    type="button"
                    onClick={() => setPanel({ item: g })}
                    aria-label={g.title || `Open ${g.mediaType === 'Videos' ? 'video' : 'photo'} ${g.id}`}
                    className="glass lift group relative block aspect-square w-full cursor-pointer overflow-hidden rounded-2xl"
                  >
                    <Preview item={g} />
                    {g.mediaType === 'Videos' && (
                      <span className="absolute right-2 top-2 grid h-8 w-8 place-items-center rounded-full bg-black/60 text-white backdrop-blur">
                        <AIcon name="play" className="h-3.5 w-3.5" />
                      </span>
                    )}
                    {g.title && (
                      <span className="absolute inset-x-0 bottom-0 truncate bg-gradient-to-t from-black/75 to-transparent px-3 pb-2.5 pt-8 text-left text-sm font-medium text-white">
                        {g.title}
                      </span>
                    )}
                  </button>
                </li>
              ))}
            </ul>

            {totalPages > 1 && (
              <div className="mt-5 flex items-center justify-between gap-3">
                <ABtn icon="left" disabled={page <= 1} onClick={() => setPage(page - 1)}>
                  Previous
                </ABtn>
                <span className="text-sm text-muted">
                  Page {page} of {totalPages}
                </span>
                <ABtn disabled={page >= totalPages} onClick={() => setPage(page + 1)} className="flex-row-reverse">
                  Next <AIcon name="right" className="h-4 w-4" />
                </ABtn>
              </div>
            )}
          </div>
        )}
      </div>

      <Sheet
        open={Boolean(panel)}
        onClose={close}
        title={panel?.create ? 'Upload to gallery' : (panel?.item?.title || 'Gallery item')}
        subtitle={panel?.create ? 'Photos or videos' : undefined}
        width="md:max-w-xl"
      >
        {panel?.create && <UploadForm busy={busy} onDone={() => setPanel(null)} onCancel={close} />}
        {panel?.item && (
          <ItemPanel
            key={panel.item.id}
            kind="gallery"
            noun="item"
            item={panel.item}
            onClose={() => setPanel(null)}
            view={<GalleryView item={panel.item} />}
            renderForm={({ item, onDone, onCancel }) => <EditForm item={item} busy={busy} onDone={onDone} onCancel={onCancel} />}
          />
        )}
      </Sheet>
    </>
  )
}
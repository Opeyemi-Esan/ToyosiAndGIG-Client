import { useCallback, useRef, useState } from 'react'
import { safeUrl } from '../../../../shared/utils/security'
import AIcon from '../../components/AIcon'
import Sheet from '../../components/Sheet'
import { ABtn, EmptyState, ErrorState, Skeleton } from '../../components/ui'
import { useAdminOwanbe, useRole, useSaveMedia } from '../../hooks/useAdmin'
import { fmtDate } from '../../utils/adminFormat'
import {
  DetailRow,
  FileField,
  ItemPanel,
  MAX_IMAGE_MB,
  MAX_VIDEO_MB,
  SelectField,
  SubmitBar,
  TextField,
  Toggle,
  safeHttps,
  useBusyGuard,
} from './MediaShared'

const CATEGORIES = ['Highlights', 'Live']
const FILTERS = [
  ['', 'All'],
  ['Highlights', 'Highlights'],
  ['Live', 'Live'],
]

function Thumb({ item }) {
  const url = safeUrl(item.thumbnailUrl)
  return url ? (
    <img src={url} alt="" loading="lazy" decoding="async" className="h-full w-full object-cover" />
  ) : (
    <div className="grid h-full w-full place-items-center bg-gradient-to-br from-brand-500/30 to-brand-700/20 text-accent">
      <AIcon name="film" className="h-10 w-10" />
    </div>
  )
}

function OwanbeView({ item }) {
  const video = safeUrl(item.videoUrl)
  const live = safeUrl(item.liveLink)
  return (
    <>
      <div className="aspect-video overflow-hidden rounded-2xl bg-black">
        {video ? <video src={video} controls preload="metadata" poster={safeUrl(item.thumbnailUrl) ?? undefined} playsInline className="h-full w-full" /> : <Thumb item={item} />}
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        <span className="rounded-full bg-brand-500/20 px-2 py-0.5 text-[11px] font-semibold text-accent">{item.owanbeCategory}</span>
        {item.isLive && <span className="rounded-full bg-red-500/20 px-2 py-0.5 text-[11px] font-semibold text-red-600 dark:text-red-400">Live now</span>}
      </div>

      <dl className="mt-4 divide-y divide-line">
        <DetailRow label="Title">{item.title}</DetailRow>
        <DetailRow label="Description">{item.description}</DetailRow>
        <DetailRow label="Event date">{fmtDate(item.eventDate)}</DetailRow>
        <DetailRow label="Uploaded">{fmtDate(item.dateUploaded)}</DetailRow>
      </dl>

      {live && (
        <a href={live} target="_blank" rel="noopener noreferrer" className="mt-4 inline-flex items-center gap-2 text-sm font-medium text-accent hover:underline">
          Open the live link <AIcon name="external" className="h-3.5 w-3.5" />
        </a>
      )}
    </>
  )
}

function OwanbeForm({ item, onDone, onCancel, busy }) {
  const save = useSaveMedia('owanbe')
  const [progress, setProgress] = useState(0)
  const [v, setV] = useState({
    title: item?.title ?? '',
    description: item?.description ?? '',
    category: item?.owanbeCategory || 'Highlights',
    liveLink: item?.liveLink ?? '',
    isLive: Boolean(item?.isLive),
    eventDate: item?.eventDate ? String(item.eventDate).slice(0, 10) : '',
  })
  const [video, setVideo] = useState([])
  const [thumb, setThumb] = useState([])
  const [errors, setErrors] = useState({})
  useBusyGuard(busy, save.isPending)

  const set = (k) => (e) => {
    setV((p) => ({ ...p, [k]: e.target.value }))
    if (errors[k]) setErrors((p) => ({ ...p, [k]: '' }))
  }

  function submit(e) {
    e.preventDefault()
    const found = {}
    if (!v.title.trim()) found.title = 'Title is required'
    if (!v.eventDate) found.eventDate = 'Event date is required'
    if (v.description.length > 200) found.description = 'Description must not exceed 200 characters'
    if (v.liveLink.trim() && !safeHttps(v.liveLink)) found.liveLink = 'Enter a valid link starting with https://'
    setErrors(found)
    const first = Object.keys(found)[0]
    if (first) {
      document.getElementById(`ow-${first}`)?.focus()
      return
    }
    setProgress(0)
    save.mutate(
      {
        id: item?.id,
        onProgress: setProgress,
        fields: {
          Title: v.title.trim(),
          Description: v.description.trim(),
          OwanbeCategory: v.category,
          LiveLink: v.liveLink.trim(),
          IsLive: v.isLive,
          EventDate: v.eventDate,
          VideoFile: video[0],
          Thumbnail: thumb[0],
        },
      },
      { onSuccess: onDone },
    )
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <TextField id="ow-title" label="Title" required maxLength={200} value={v.title} onChange={set('title')} error={errors.title} />
      <TextField
        id="ow-description"
        label="Description"
        multiline
        rows={3}
        maxLength={200}
        value={v.description}
        onChange={set('description')}
        error={errors.description}
        hint={`${v.description.length}/200`}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <SelectField id="ow-category" label="Category" required value={v.category} onChange={set('category')} options={CATEGORIES} />
        <TextField id="ow-eventDate" label="Event date" type="date" required value={v.eventDate} onChange={set('eventDate')} error={errors.eventDate} />
      </div>
      <TextField id="ow-liveLink" label="Live link" type="url" value={v.liveLink} onChange={set('liveLink')} error={errors.liveLink} placeholder="https://" hint="Optional. Where people can watch the live stream." />
      <Toggle label="Live now" hint="Shows a live badge on the website" checked={v.isLive} onChange={(x) => setV((p) => ({ ...p, isLive: x }))} />

      <FileField
        id="ow-video"
        label="Video"
        accept={['video/']}
        maxMB={MAX_VIDEO_MB}
        files={video}
        onChange={setVideo}
        current={item?.videoUrl ? 'A video is already uploaded. Leave this empty to keep it.' : null}
      />
      <FileField
        id="ow-thumb"
        label="Thumbnail"
        accept={['image/']}
        maxMB={MAX_IMAGE_MB}
        files={thumb}
        onChange={setThumb}
        current={item?.thumbnailUrl ? 'A thumbnail is already uploaded. Leave this empty to keep it.' : null}
      />

      <SubmitBar pending={save.isPending} progress={progress} label={item ? 'Save changes' : 'Add video'} onCancel={onCancel} error={save.error?.message} />
    </form>
  )
}

export default function OwanbeTab() {
  const { isEditor } = useRole()
  const [category, setCategory] = useState('')
  const [panel, setPanel] = useState(null) // { item } | { create: true }
  const busy = useRef(false)
  const close = useCallback(() => {
    if (!busy.current) setPanel(null)
  }, [])

  const { data, isPending, isError, isPlaceholderData, refetch } = useAdminOwanbe({ category })
  const items = data ?? []

  return (
    <>
      <div className="glass flex flex-col gap-3 rounded-2xl p-3 sm:flex-row sm:items-center sm:justify-between sm:p-4">
        <div className="-mx-1 flex gap-2 overflow-x-auto px-1">
          {FILTERS.map(([value, label]) => (
            <button
              key={label}
              type="button"
              aria-pressed={category === value}
              onClick={() => setCategory(value)}
              className={`shrink-0 cursor-pointer rounded-full border px-4 py-1.5 text-sm font-medium transition ${
                category === value ? 'border-brand-500 bg-brand-500/15 text-accent shadow-[0_0_20px_-8px] shadow-brand-500' : 'border-line text-muted hover:bg-fg/5'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        {isEditor && (
          <ABtn tone="primary" icon="plus" onClick={() => setPanel({ create: true })}>
            Add video
          </ABtn>
        )}
      </div>

      <div className="mt-4">
        {isPending ? (
          <div className="grid gap-3 sm:grid-cols-2 sm:gap-4 xl:grid-cols-3">
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <Skeleton key={i} className="h-60" />
            ))}
          </div>
        ) : isError ? (
          <ErrorState message="We couldn't load the Owanbe videos." onRetry={refetch} />
        ) : items.length === 0 ? (
          <EmptyState icon="film" title="No videos yet" text="Owanbe highlights and live streams you add will show on the website.">
            {isEditor && (
              <ABtn tone="primary" icon="plus" onClick={() => setPanel({ create: true })}>
                Add video
              </ABtn>
            )}
          </EmptyState>
        ) : (
          <div className={isPlaceholderData ? 'opacity-60 transition-opacity' : 'transition-opacity'}>
            <p className="mb-2 text-sm text-muted">
              {items.length} {items.length === 1 ? 'video' : 'videos'}
            </p>
            <ul className="grid gap-3 sm:grid-cols-2 sm:gap-4 xl:grid-cols-3">
              {items.map((o, i) => (
                <li key={o.id} className="rise" style={{ animationDelay: `${Math.min(i, 8) * 40}ms` }}>
                  <button type="button" onClick={() => setPanel({ item: o })} className="glass lift w-full cursor-pointer overflow-hidden rounded-2xl text-left">
                    <div className="relative aspect-video">
                      <Thumb item={o} />
                      {o.isLive && <span className="absolute left-3 top-3 rounded-full bg-red-500 px-2.5 py-1 text-[11px] font-bold text-white shadow-[0_0_14px] shadow-red-500/70">LIVE</span>}
                    </div>
                    <div className="p-4">
                      <p className="truncate font-semibold">{o.title}</p>
                      <p className="mt-0.5 flex items-center justify-between gap-3 text-xs text-muted">
                        <span>{fmtDate(o.eventDate)}</span>
                        <span className="rounded-full bg-fg/10 px-2 py-0.5 font-semibold">{o.owanbeCategory}</span>
                      </p>
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      <Sheet
        open={Boolean(panel)}
        onClose={close}
        title={panel?.create ? 'Add Owanbe video' : (panel?.item?.title ?? 'Owanbe')}
        subtitle={panel?.create ? 'Highlights or live' : panel?.item?.owanbeCategory}
        width="md:max-w-xl"
      >
        {panel?.create && <OwanbeForm busy={busy} onDone={() => setPanel(null)} onCancel={close} />}
        {panel?.item && (
          <ItemPanel
            key={panel.item.id}
            kind="owanbe"
            noun="video"
            item={panel.item}
            onClose={() => setPanel(null)}
            view={<OwanbeView item={panel.item} />}
            renderForm={({ item, onDone, onCancel }) => <OwanbeForm item={item} busy={busy} onDone={onDone} onCancel={onCancel} />}
          />
        )}
      </Sheet>
    </>
  )
}
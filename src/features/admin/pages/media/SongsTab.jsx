import { useCallback, useMemo, useRef, useState } from 'react'
import { safeUrl } from '../../../../shared/utils/security'
import AIcon from '../../components/AIcon'
import Sheet from '../../components/Sheet'
import { ABtn, EmptyState, ErrorState, Skeleton } from '../../components/ui'
import { useAdminSongs, useRole, useSaveMedia } from '../../hooks/useAdmin'
import { fmtDate } from '../../utils/adminFormat'
import {
  DetailRow,
  FileField,
  GroupTitle,
  ItemPanel,
  MAX_IMAGE_MB,
  MAX_VIDEO_MB,
  SelectField,
  SubmitBar,
  TextField,
  Toggle,
  controlCls,
  safeHttps,
  useBusyGuard,
} from './MediaShared'

const MEDIA_TYPES = ['Audio', 'Video']
const SONG_TYPES = ['Single', 'Album', 'EP', 'Mixtape', 'Live', 'Remix', 'Cover', 'Compilation']

const fmtDuration = (s) => (s ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` : '')

function Pill({ children, tone = 'plain' }) {
  const cls = tone === 'brand' ? 'bg-brand-500/20 text-accent' : 'bg-fg/10 text-muted'
  return <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${cls}`}>{children}</span>
}

function Cover({ song, className = '' }) {
  const url = safeUrl(song.coverUrl)
  return url ? (
    <img src={url} alt="" loading="lazy" decoding="async" className={`h-full w-full object-cover ${className}`} />
  ) : (
    <div className={`grid h-full w-full place-items-center bg-gradient-to-br from-brand-500/30 to-brand-700/20 text-accent ${className}`}>
      <AIcon name={song.mediaType === 'Video' ? 'film' : 'music'} className="h-10 w-10" />
    </div>
  )
}

function SongView({ song }) {
  const file = safeUrl(song.fileUrl)
  const links = [
    ['YouTube', song.youtubeLink],
    ['Audiomack', song.audioMackLink],
    ['Spotify', song.spotifyLink],
  ].filter(([, u]) => safeUrl(u))

  return (
    <>
      <div className="aspect-video overflow-hidden rounded-2xl">
        {song.mediaType === 'Video' && file ? (
          <video src={file} controls preload="metadata" poster={safeUrl(song.coverUrl) ?? undefined} className="h-full w-full bg-black" />
        ) : (
          <Cover song={song} />
        )}
      </div>
      {song.mediaType !== 'Video' && file && <audio src={file} controls preload="none" className="mt-3 w-full" />}

      <div className="mt-4 flex flex-wrap gap-2">
        <Pill tone="brand">{song.mediaType}</Pill>
        {song.songType && <Pill>{song.songType}</Pill>}
        {song.isFeatured && <Pill tone="brand">Featured</Pill>}
        {song.isDownloadable && <Pill>Downloadable</Pill>}
      </div>

      <dl className="mt-4 divide-y divide-line">
        <DetailRow label="Artist">{song.artist}</DetailRow>
        <DetailRow label="Album">{song.album}</DetailRow>
        <DetailRow label="Length">{fmtDuration(song.durationSeconds)}</DetailRow>
        <DetailRow label="Uploaded">{fmtDate(song.uploadedAt)}</DetailRow>
      </dl>

      {links.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-2">
          {links.map(([name, url]) => (
            <a
              key={name}
              href={safeUrl(url)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full border border-line px-3 py-1.5 text-sm font-medium text-accent hover:bg-fg/5"
            >
              {name} <AIcon name="external" className="h-3.5 w-3.5" />
            </a>
          ))}
        </div>
      )}
    </>
  )
}

function SongForm({ song, onDone, onCancel, busy }) {
  const save = useSaveMedia('song')
  const [progress, setProgress] = useState(0)
  const [v, setV] = useState({
    title: song?.title ?? '',
    artist: song?.artist ?? 'Toyosi & GIG',
    album: song?.album ?? '',
    mediaType: song?.mediaType || 'Audio',
    songType: song?.songType ?? '',
    duration: song?.durationSeconds ? String(song.durationSeconds) : '',
    isDownloadable: Boolean(song?.isDownloadable),
    isFeatured: Boolean(song?.isFeatured),
    youtubeLink: song?.youtubeLink ?? '',
    audioMackLink: song?.audioMackLink ?? '',
    spotifyLink: song?.spotifyLink ?? '',
  })
  const [media, setMedia] = useState([])
  const [cover, setCover] = useState([])
  const [errors, setErrors] = useState({})
  useBusyGuard(busy, save.isPending)

  const set = (k) => (e) => {
    setV((p) => ({ ...p, [k]: e.target.value }))
    if (errors[k]) setErrors((p) => ({ ...p, [k]: '' }))
  }
  const prefix = v.mediaType === 'Video' ? 'video/' : 'audio/'

  function submit(e) {
    e.preventDefault()
    const found = {}
    if (!v.title.trim()) found.title = 'Title is required'
    if (!v.artist.trim()) found.artist = 'Artist is required'
    if (!song && media.length === 0) found.media = `Please choose the ${v.mediaType.toLowerCase()} file`
    if (media[0] && !media[0].type.startsWith(prefix)) found.media = `This is not ${v.mediaType === 'Video' ? 'a video' : 'an audio'} file`
    if (v.duration && !(Number.isInteger(Number(v.duration)) && Number(v.duration) >= 1 && Number(v.duration) <= 86400)) found.duration = 'Enter seconds, between 1 and 86400'
    ;[
      ['youtubeLink', 'YouTube'],
      ['audioMackLink', 'Audiomack'],
      ['spotifyLink', 'Spotify'],
    ].forEach(([k, name]) => {
      if (v[k].trim() && !safeHttps(v[k])) found[k] = `Enter a valid ${name} link starting with https://`
    })
    setErrors(found)
    const first = Object.keys(found)[0]
    if (first) {
      document.getElementById(`song-${first}`)?.focus()
      return
    }
    setProgress(0)
    save.mutate(
      {
        id: song?.id,
        onProgress: setProgress,
        fields: {
          Title: v.title.trim(),
          Artist: v.artist.trim(),
          Album: v.album.trim(),
          MediaType: v.mediaType,
          SongType: v.songType,
          DurationSeconds: v.duration,
          IsDownloadable: v.isDownloadable,
          IsFeatured: v.isFeatured,
          YoutubeLink: v.youtubeLink.trim(),
          AudioMackLink: v.audioMackLink.trim(),
          SpotifyLink: v.spotifyLink.trim(),
          MediaFile: media[0],
          CoverImage: cover[0],
        },
      },
      { onSuccess: onDone },
    )
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <GroupTitle first>Details</GroupTitle>
      <TextField id="song-title" label="Title" required maxLength={200} value={v.title} onChange={set('title')} error={errors.title} />
      <TextField id="song-artist" label="Artist" required maxLength={200} value={v.artist} onChange={set('artist')} error={errors.artist} />
      <TextField id="song-album" label="Album" value={v.album} onChange={set('album')} />
      <div className="grid gap-4 sm:grid-cols-2">
        <SelectField
          id="song-mediaType"
          label="Kind"
          required
          value={v.mediaType}
          onChange={(e) => {
            setV((p) => ({ ...p, mediaType: e.target.value }))
            setMedia([])
          }}
          options={MEDIA_TYPES}
        />
        <SelectField id="song-songType" label="Song type" value={v.songType} onChange={set('songType')} options={SONG_TYPES} emptyLabel="Not set" />
      </div>
      <TextField
        id="song-duration"
        label="Length in seconds"
        inputMode="numeric"
        value={v.duration}
        onChange={set('duration')}
        error={errors.duration}
        hint="Optional. For example 215 for 3:35"
      />

      <GroupTitle>Files</GroupTitle>
      <FileField
        id="song-media"
        label={v.mediaType === 'Video' ? 'Video file' : 'Audio file'}
        required={!song}
        accept={[prefix]}
        maxMB={MAX_VIDEO_MB}
        files={media}
        onChange={(f) => {
          setMedia(f)
          setErrors((p) => ({ ...p, media: '' }))
        }}
        error={errors.media}
        current={song?.fileUrl ? 'A file is already uploaded. Leave this empty to keep it.' : null}
      />
      <FileField
        id="song-cover"
        label="Cover image"
        accept={['image/']}
        maxMB={MAX_IMAGE_MB}
        files={cover}
        onChange={setCover}
        current={song?.coverUrl ? 'A cover is already uploaded. Leave this empty to keep it.' : null}
      />

      <GroupTitle>Links</GroupTitle>
      <TextField id="song-youtubeLink" label="YouTube" type="url" value={v.youtubeLink} onChange={set('youtubeLink')} error={errors.youtubeLink} placeholder="https://" />
      <TextField id="song-audioMackLink" label="Audiomack" type="url" value={v.audioMackLink} onChange={set('audioMackLink')} error={errors.audioMackLink} placeholder="https://" />
      <TextField id="song-spotifyLink" label="Spotify" type="url" value={v.spotifyLink} onChange={set('spotifyLink')} error={errors.spotifyLink} placeholder="https://" />

      <GroupTitle>Show on the website</GroupTitle>
      <Toggle label="Featured" hint="Shown in the featured songs on the home page (the website allows 3)" checked={v.isFeatured} onChange={(x) => setV((p) => ({ ...p, isFeatured: x }))} />
      <Toggle label="Downloadable" hint="Visitors can download the file" checked={v.isDownloadable} onChange={(x) => setV((p) => ({ ...p, isDownloadable: x }))} />

      <SubmitBar pending={save.isPending} progress={progress} label={song ? 'Save changes' : 'Upload song'} onCancel={onCancel} error={save.error?.message} />
    </form>
  )
}

export default function SongsTab() {
  const { isEditor } = useRole()
  const { data, isPending, isError, refetch } = useAdminSongs()
  const [search, setSearch] = useState('')
  const [panel, setPanel] = useState(null) // { song } | { create: true }
  const busy = useRef(false)
  const close = useCallback(() => {
    if (!busy.current) setPanel(null)
  }, [])

  const list = useMemo(() => {
    const s = search.trim().toLowerCase()
    return (data ?? []).filter((x) => !s || [x.title, x.artist, x.album].some((t) => String(t ?? '').toLowerCase().includes(s)))
  }, [data, search])

  return (
    <>
      <div className="glass flex flex-col gap-3 rounded-2xl p-3 sm:flex-row sm:items-center sm:p-4">
        <div className="relative flex-1">
          <AIcon name="search" className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            maxLength={100}
            placeholder="Search title, artist or album"
            aria-label="Search songs"
            className={`${controlCls} pl-10`}
          />
        </div>
        {isEditor && (
          <ABtn tone="primary" icon="plus" onClick={() => setPanel({ create: true })}>
            Add song
          </ABtn>
        )}
      </div>

      <div className="mt-4">
        {isPending ? (
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3 xl:grid-cols-4">
            {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
              <Skeleton key={i} className="h-56" />
            ))}
          </div>
        ) : isError ? (
          <ErrorState message="We couldn't load the songs." onRetry={refetch} />
        ) : list.length === 0 ? (
          <EmptyState icon="music" title={data.length ? 'No songs match' : 'No songs yet'} text={data.length ? 'Try a different search.' : 'Upload your first song to show it on the website.'}>
            {!data.length && isEditor && (
              <ABtn tone="primary" icon="plus" onClick={() => setPanel({ create: true })}>
                Add song
              </ABtn>
            )}
          </EmptyState>
        ) : (
          <>
            <p className="mb-2 text-sm text-muted">
              {list.length} {list.length === 1 ? 'song' : 'songs'}
            </p>
            <ul className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3 xl:grid-cols-4">
              {list.map((s, i) => (
                <li key={s.id} className="rise" style={{ animationDelay: `${Math.min(i, 8) * 40}ms` }}>
                  <button type="button" onClick={() => setPanel({ song: s })} className="glass lift w-full cursor-pointer overflow-hidden rounded-2xl text-left">
                    <div className="aspect-square">
                      <Cover song={s} />
                    </div>
                    <div className="space-y-2 p-3 sm:p-4">
                      <div className="min-w-0">
                        <p className="truncate font-semibold">{s.title}</p>
                        <p className="truncate text-xs text-muted">{s.artist}</p>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        <Pill tone="brand">{s.mediaType}</Pill>
                        {s.isFeatured && <Pill tone="brand">Featured</Pill>}
                        {s.songType && <Pill>{s.songType}</Pill>}
                      </div>
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>

      <Sheet
        open={Boolean(panel)}
        onClose={close}
        title={panel?.create ? 'Add song' : (panel?.song?.title ?? 'Song')}
        subtitle={panel?.create ? 'Audio or video' : panel?.song?.artist}
        width="md:max-w-xl"
      >
        {panel?.create && <SongForm busy={busy} onDone={() => setPanel(null)} onCancel={close} />}
        {panel?.song && (
          <ItemPanel
            key={panel.song.id}
            kind="song"
            noun="song"
            item={panel.song}
            onClose={() => setPanel(null)}
            view={<SongView song={panel.song} />}
            renderForm={({ item, onDone, onCancel }) => <SongForm song={item} busy={busy} onDone={onDone} onCancel={onCancel} />}
          />
        )}
      </Sheet>
    </>
  )
}
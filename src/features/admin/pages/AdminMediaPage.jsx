import { useSearchParams } from 'react-router-dom'
import AIcon from '../components/AIcon'
import { PageHeader } from '../components/ui'
import GalleryTab from './media/GalleryTab'
import OwanbeTab from './media/OwanbeTab'
import SongsTab from './media/SongsTab'

const TABS = [
  { key: 'songs', label: 'Songs', icon: 'music', Component: SongsTab },
  { key: 'gallery', label: 'Gallery', icon: 'image', Component: GalleryTab },
  { key: 'owanbe', label: 'Owanbe', icon: 'film', Component: OwanbeTab },
]

export default function AdminMediaPage() {
  const [params, setParams] = useSearchParams()
  const active = TABS.find((t) => t.key === params.get('tab')) ?? TABS[0]
  const Tab = active.Component

  return (
    <>
      <PageHeader title="Media" subtitle="Everything that shows on the Music, Gallery and Owanbe pages." />

      <div role="tablist" aria-label="Media" className="glass mb-4 inline-flex max-w-full rounded-full p-1">
        {TABS.map((t) => (
          <button
            key={t.key}
            type="button"
            role="tab"
            id={`tab-${t.key}`}
            aria-selected={active.key === t.key}
            aria-controls="media-panel"
            onClick={() => setParams({ tab: t.key }, { replace: true })}
            className={`inline-flex cursor-pointer items-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition sm:px-5 ${
              active.key === t.key ? 'bg-brand-500 text-ink shadow-[0_0_20px_-6px] shadow-brand-500' : 'text-muted hover:text-fg'
            }`}
          >
            <AIcon name={t.icon} className="h-4 w-4" />
            {t.label}
          </button>
        ))}
      </div>

      <div id="media-panel" role="tabpanel" aria-labelledby={`tab-${active.key}`}>
        <Tab key={active.key} />
      </div>
    </>
  )
}
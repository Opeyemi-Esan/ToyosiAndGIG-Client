import { useEffect, useRef, useState } from 'react'
import AIcon from './AIcon'

// Side panel on tablets/desktops, bottom sheet on phones.
// It stays mounted while it animates out, locks page scroll, closes on Esc or backdrop click,
// and gives focus back to whatever opened it.
export default function Sheet({ open, onClose, title, subtitle, children, footer, width = 'md:max-w-lg' }) {
  const [mounted, setMounted] = useState(open)
  const [visible, setVisible] = useState(false)
  const panel = useRef(null)
  const opener = useRef(null)
  // Always the latest onClose, without making the effect below depend on it
  const onCloseRef = useRef(onClose)
  useEffect(() => {
    onCloseRef.current = onClose
  })

  useEffect(() => {
    if (open) {
      opener.current = document.activeElement
      setMounted(true)
      const id = requestAnimationFrame(() => requestAnimationFrame(() => setVisible(true)))
      return () => cancelAnimationFrame(id)
    }
    setVisible(false)
    const t = setTimeout(() => setMounted(false), 320)
    return () => clearTimeout(t)
  }, [open])

  useEffect(() => {
    if (!open) return undefined
    const onKey = (e) => e.key === 'Escape' && onCloseRef.current()
    window.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    // Only take focus if nothing inside the panel (an autoFocus field, say) already has it
    const focusTimer = setTimeout(() => {
      if (panel.current && !panel.current.contains(document.activeElement)) panel.current.focus()
    }, 60)
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = prev
      clearTimeout(focusTimer)
      if (opener.current instanceof HTMLElement) opener.current.focus()
    }
  }, [open])

  if (!mounted) return null

  return (
    <div className="fixed inset-0 z-[60]" role="presentation">
      <div
        onClick={onClose}
        aria-hidden="true"
        className={`absolute inset-0 bg-black/60 backdrop-blur-sm transition-opacity duration-300 motion-reduce:transition-none ${visible ? 'opacity-100' : 'opacity-0'}`}
      />
      <section
        ref={panel}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`glass-strong absolute flex max-h-[92dvh] w-full flex-col outline-none transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0.24,1)] motion-reduce:transition-none
          inset-x-0 bottom-0 rounded-t-3xl
          md:inset-y-0 md:left-auto md:right-0 md:max-h-none md:rounded-none md:rounded-l-3xl ${width}
          ${visible ? 'translate-y-0 md:translate-x-0' : 'translate-y-full md:translate-y-0 md:translate-x-full'}`}
      >
        {/* grab handle (phones) */}
        <span aria-hidden="true" className="mx-auto mt-2.5 h-1.5 w-10 rounded-full bg-fg/20 md:hidden" />

        <header className="flex items-start justify-between gap-3 border-b border-line px-5 py-4">
          <div className="min-w-0">
            <h2 className="truncate text-lg font-bold">{title}</h2>
            {subtitle && <p className="truncate text-sm text-muted">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="grid h-9 w-9 shrink-0 cursor-pointer place-items-center rounded-full border border-line hover:bg-fg/5"
          >
            <AIcon name="x" className="h-4 w-4" />
          </button>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5">{children}</div>

        {footer && <footer className="border-t border-line px-5 py-4 pb-[max(1rem,env(safe-area-inset-bottom))]">{footer}</footer>}
      </section>
    </div>
  )
}
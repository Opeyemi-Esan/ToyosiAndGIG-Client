import { useEffect, useRef, useState } from 'react'
import { initials } from '../utils/adminFormat'
import AIcon from './AIcon'

// ---- Status colours (same as the customer dashboard) -------------------------------------------
export const STATUS_COLORS = { Pending: '#e0a93b', Approved: '#22c55e', Rejected: '#ef4444', Completed: '#3b82f6' }

export function StatusPill({ status }) {
  const color = STATUS_COLORS[status] ?? '#94a3b8'
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold"
      style={{ background: `${color}22`, color }}
    >
      <span className="h-1.5 w-1.5 rounded-full" style={{ background: color }} />
      {status}
    </span>
  )
}

// waived: the Owner created the booking, so no booking fee was asked for
export function PaidPill({ paid, waived }) {
  if (waived && !paid) {
    return <span className="inline-flex items-center rounded-full bg-sky-500/15 px-2.5 py-1 text-xs font-semibold text-sky-600 dark:text-sky-400">No fee (Owner)</span>
  }
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ${
        paid ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400' : 'bg-fg/10 text-muted'
      }`}
    >
      {paid ? 'Paid' : 'Awaiting payment'}
    </span>
  )
}

// ---- Avatar: the picture if there is one, otherwise the initials ---------------------------------
export function UserAvatar({ name, src, className = 'h-10 w-10 text-sm' }) {
  const [broken, setBroken] = useState(false)
  if (src && !broken) {
    return <img src={src} alt="" onError={() => setBroken(true)} className={`shrink-0 rounded-full object-cover ${className}`} />
  }
  return (
    <span
      aria-hidden="true"
      className={`grid shrink-0 place-items-center rounded-full bg-gradient-to-br from-brand-400 to-brand-600 font-bold text-ink ${className}`}
    >
      {initials(name)}
    </span>
  )
}

// ---- Loading and empty states ---------------------------------------------------------------------
export const Skeleton = ({ className = '' }) => <div className={`animate-pulse rounded-xl bg-fg/10 ${className}`} />

export function EmptyState({ icon = 'inbox', title, text, children }) {
  return (
    <div className="glass grid place-items-center rounded-2xl px-6 py-14 text-center">
      <span className="grid h-14 w-14 place-items-center rounded-2xl bg-brand-500/15 text-accent">
        <AIcon name={icon} className="h-7 w-7" />
      </span>
      <p className="mt-4 text-base font-semibold">{title}</p>
      {text && <p className="mt-1 max-w-sm text-sm text-muted">{text}</p>}
      {children && <div className="mt-5">{children}</div>}
    </div>
  )
}

export function ErrorState({ message = "We couldn't load this. Please try again.", onRetry }) {
  return (
    <div role="alert" className="glass flex flex-wrap items-center justify-between gap-3 rounded-2xl p-5">
      <span className="flex items-center gap-3 text-sm text-red-600 dark:text-red-400">
        <AIcon name="alert" /> {message}
      </span>
      {onRetry && (
        <button type="button" onClick={onRetry} className="cursor-pointer rounded-lg border border-line px-3 py-1.5 text-sm font-medium hover:bg-fg/5">
          Try again
        </button>
      )}
    </div>
  )
}

// ---- Page heading --------------------------------------------------------------------------------
export function PageHeader({ title, subtitle, children }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0">
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-muted">{subtitle}</p>}
      </div>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </div>
  )
}

// ---- Small button set used across the admin ----------------------------------------------------------
const TONES = {
  primary: 'bg-brand-500 text-ink hover:bg-brand-400 shadow-[0_6px_20px_-8px] shadow-brand-500/70',
  outline: 'border border-line hover:bg-fg/5',
  success: 'bg-emerald-500 text-white hover:bg-emerald-400',
  danger: 'bg-red-500 text-white hover:bg-red-400',
  dangerOutline: 'border border-red-500/40 text-red-600 hover:bg-red-500/10 dark:text-red-400',
  ghost: 'hover:bg-fg/5',
}

export function ABtn({ tone = 'outline', icon, loading, className = '', children, ...props }) {
  return (
    <button
      type="button"
      {...props}
      disabled={props.disabled || loading}
      className={`inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 ${TONES[tone]} ${className}`}
    >
      {loading ? (
        <span aria-hidden="true" className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
      ) : (
        icon && <AIcon name={icon} className="h-4 w-4" />
      )}
      {children}
    </button>
  )
}

// ---- Count-up number (respects reduced motion) ----------------------------------------------------------
export function useCountUp(target, duration = 900) {
  const [value, setValue] = useState(0)
  const first = useRef(true)

  useEffect(() => {
    const end = Number(target) || 0
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduce || !first.current) {
      setValue(end)
      return undefined
    }
    first.current = false
    let raf
    const start = performance.now()
    const tick = (now) => {
      const t = Math.min(1, (now - start) / duration)
      setValue(end * (1 - Math.pow(1 - t, 3))) // ease-out
      if (t < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [target, duration])

  return value
}
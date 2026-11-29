import AIcon from '../../components/AIcon'
import { daysUntil, moneyExact } from '../../utils/adminFormat'

// One look for every availability state, so a glance tells you who is in and who is out
export const AVAIL = {
  Available: { label: 'Available', color: '#22c55e' },
  NotAvailable: { label: 'Not available', color: '#ef4444' },
  Pending: { label: 'No answer yet', color: '#e0a93b' },
}

export function AvailPill({ value, unread }) {
  const a = unread ? { label: 'New', color: '#3b82f6' } : (AVAIL[value] ?? AVAIL.Pending)
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold" style={{ background: `${a.color}22`, color: a.color }}>
      <span className="h-1.5 w-1.5 rounded-full" style={{ background: a.color }} />
      {a.label}
    </span>
  )
}

// For a finished event: did I get paid? Only shown to staff who said they would be there.
export function MyPayPill({ my }) {
  const cls = my.isPaid
    ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
    : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ${cls}`}>
      {my.isPaid ? `Paid ${moneyExact(my.amountPaid)}` : 'Not paid yet'}
    </span>
  )
}

// "Today", "Tomorrow", "In 5 days", "3 days ago"
export function When({ date }) {
  const d = daysUntil(date)
  if (d === null) return <span className="text-muted">Date to be confirmed</span>
  const text = d === 0 ? 'Today' : d === 1 ? 'Tomorrow' : d > 1 ? `In ${d} days` : d === -1 ? 'Yesterday' : `${-d} days ago`
  return <span className={d >= 0 && d <= 3 ? 'font-semibold text-accent' : 'text-muted'}>{text}</span>
}

// Available / not available / no answer as one proportional bar
export function CountsBar({ counts }) {
  const total = counts.total || 0
  const seg = [
    [counts.available, '#22c55e', 'available'],
    [counts.notAvailable, '#ef4444', 'not available'],
    [counts.noResponse, '#e0a93b', 'no answer yet'],
  ]
  return (
    <div>
      <div
        role="img"
        aria-label={`${counts.available} available, ${counts.notAvailable} not available, ${counts.noResponse} with no answer yet`}
        className="flex h-2 overflow-hidden rounded-full bg-fg/10"
      >
        {total > 0 &&
          seg.map(([n, color, key]) => n > 0 && <span key={key} style={{ width: `${(n * 100) / total}%`, background: color }} />)}
      </div>
      <p className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted">
        <span><b className="text-emerald-600 dark:text-emerald-400">{counts.available}</b> available</span>
        <span><b className="text-red-600 dark:text-red-400">{counts.notAvailable}</b> not available</span>
        <span><b className="text-amber-600 dark:text-amber-400">{counts.noResponse}</b> no answer</span>
        <span className="inline-flex items-center gap-1">
          <AIcon name="mailopen" className="h-3.5 w-3.5" /> {counts.read}/{counts.total} read
        </span>
      </p>
    </div>
  )
}
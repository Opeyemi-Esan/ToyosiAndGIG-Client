const naira = new Intl.NumberFormat('en-NG', { style: 'currency', currency: 'NGN', maximumFractionDigits: 0 })
const compact = new Intl.NumberFormat('en-NG', { notation: 'compact', maximumFractionDigits: 1 })

export const money = (n) => naira.format(Number(n) || 0)
const nairaKobo = new Intl.NumberFormat('en-NG', { style: 'currency', currency: 'NGN', minimumFractionDigits: 2, maximumFractionDigits: 2 })
export const moneyExact = (n) => (Number.isInteger(Number(n) || 0) ? naira : nairaKobo).format(Number(n) || 0)
export const moneyShort = (n) => `₦${compact.format(Number(n) || 0)}`

const parse = (v) => {
  const d = new Date(v)
  return Number.isNaN(d.getTime()) ? null : d
}

export function fmtDate(v) {
  const d = parse(v)
  return d ? new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }).format(d) : '-'
}

export function fmtDateTime(v) {
  const d = parse(v)
  return d
    ? new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }).format(d)
    : '-'
}

// "5 min ago", "3 h ago", "2 d ago", otherwise the date. The API sends UTC, so a missing "Z" is added.
export function timeAgo(v) {
  const raw = typeof v === 'string' && !/[zZ]|[+-]\d\d:?\d\d$/.test(v) ? `${v}Z` : v
  const d = parse(raw)
  if (!d) return ''
  const s = Math.max(0, (Date.now() - d.getTime()) / 1000)
  if (s < 60) return 'just now'
  if (s < 3600) return `${Math.floor(s / 60)} min ago`
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`
  if (s < 7 * 86400) return `${Math.floor(s / 86400)} d ago`
  return fmtDate(d)
}

export const place = (b) => [b.city, b.state].filter(Boolean).join(', ') || '-'

// Days from today until the date (0 = today). Negative = past.
export function daysUntil(v) {
  const d = parse(v)
  if (!d) return null
  const a = new Date(d.getFullYear(), d.getMonth(), d.getDate())
  const t = new Date()
  const b = new Date(t.getFullYear(), t.getMonth(), t.getDate())
  return Math.round((a - b) / 86400000)
}

export const initials = (name) =>
  (name ?? '')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('') || '?'
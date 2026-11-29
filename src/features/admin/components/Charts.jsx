import { useId, useState } from 'react'
import { moneyShort, money } from '../utils/adminFormat'
import { STATUS_COLORS } from './ui'

// Smooth line through the points (Catmull-Rom converted to cubic Béziers)
function smoothPath(pts) {
  if (pts.length < 2) return ''
  let d = `M ${pts[0][0]} ${pts[0][1]}`
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i]
    const p1 = pts[i]
    const p2 = pts[i + 1]
    const p3 = pts[i + 2] ?? p2
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6]
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6]
    d += ` C ${c1[0]} ${c1[1]}, ${c2[0]} ${c2[1]}, ${p2[0]} ${p2[1]}`
  }
  return d
}

// ---- Tiny trend line for the stat cards ------------------------------------------------------------
export function Sparkline({ values, className = '' }) {
  const id = useId()
  const W = 120
  const H = 36
  const max = Math.max(...values, 1)
  const pts = values.map((v, i) => [(i / Math.max(values.length - 1, 1)) * W, H - 4 - (v / max) * (H - 8)])
  const line = smoothPath(pts)
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className={`h-9 w-full ${className}`} preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="currentColor" stopOpacity="0.35" />
          <stop offset="100%" stopColor="currentColor" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={`${line} L ${W} ${H} L 0 ${H} Z`} fill={`url(#${id})`} />
      <path d={line} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
    </svg>
  )
}

// ---- Revenue area chart (hover or tap a month to see its numbers) ----------------------------------------
export function RevenueChart({ data, unit = 'new bookings' }) {
  const id = useId()
  const [active, setActive] = useState(null)
  const W = 600
  const H = 220
  const padTop = 16
  const padBottom = 8
  const max = Math.max(...data.map((d) => d.revenue), 1) * 1.15
  // Points sit in the middle of each month's column, so they line up with the labels below
  const x = (i) => ((i + 0.5) / data.length) * W
  const y = (v) => H - padBottom - (v / max) * (H - padTop - padBottom)
  const pts = data.map((d, i) => [x(i), y(d.revenue)])
  const line = smoothPath(pts)
  const total = data.reduce((s, d) => s + d.revenue, 0)
  const summary = `Revenue over the last ${data.length} months: ${data.map((d) => `${d.label} ${money(d.revenue)}`).join(', ')}`

  return (
    <div>
      <div className="relative">
        <svg viewBox={`0 0 ${W} ${H}`} className="h-56 w-full" preserveAspectRatio="none" role="img" aria-label={summary}>
          <defs>
            <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--color-brand-400)" stopOpacity="0.5" />
              <stop offset="100%" stopColor="var(--color-brand-400)" stopOpacity="0" />
            </linearGradient>
          </defs>
          {[0.25, 0.5, 0.75].map((g) => (
            <line key={g} x1="0" x2={W} y1={H * g} y2={H * g} stroke="var(--line)" strokeDasharray="4 6" vectorEffect="non-scaling-stroke" />
          ))}
          {total > 0 && (
            <>
              <path d={`${line} L ${pts[pts.length - 1][0]} ${H} L ${pts[0][0]} ${H} Z`} fill={`url(#${id})`} />
              <path
                d={line}
                fill="none"
                stroke="var(--color-brand-400)"
                strokeWidth="3"
                strokeLinecap="round"
                vectorEffect="non-scaling-stroke"
                style={{ filter: 'drop-shadow(0 0 8px var(--color-brand-400))' }}
              />
            </>
          )}
          {active !== null && <line x1={x(active)} x2={x(active)} y1="0" y2={H} stroke="var(--color-brand-400)" strokeOpacity="0.4" vectorEffect="non-scaling-stroke" />}
        </svg>

        {/* Dots are HTML so they stay round while the SVG stretches */}
        {total > 0 &&
          data.map((d, i) => (
            <span
              key={d.label + i}
              aria-hidden="true"
              className={`pointer-events-none absolute h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-brand-400 bg-bg transition-transform ${active === i ? 'scale-150' : ''}`}
              style={{ left: `${(x(i) / W) * 100}%`, top: `${(y(d.revenue) / H) * 100}%` }}
            />
          ))}

        {/* One hit area per month */}
        <div className="absolute inset-0 flex">
          {data.map((d, i) => (
            <button
              key={d.label + i}
              type="button"
              aria-label={`${d.label}: ${money(d.revenue)}, ${d.bookings} bookings`}
              onMouseEnter={() => setActive(i)}
              onMouseLeave={() => setActive(null)}
              onFocus={() => setActive(i)}
              onBlur={() => setActive(null)}
              onClick={() => setActive((a) => (a === i ? null : i))}
              className="h-full flex-1 cursor-pointer focus-visible:outline-offset-[-2px]"
            />
          ))}
        </div>

        {active !== null && (
          <div
            className="glass-strong pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full rounded-xl px-3 py-2 text-xs shadow-xl"
            style={{
              left: `${Math.min(88, Math.max(12, (x(active) / W) * 100))}%`,
              top: `${Math.max(14, (y(data[active].revenue) / H) * 100 - 6)}%`,
            }}
          >
            <p className="font-semibold">{money(data[active].revenue)}</p>
            <p className="text-muted">{data[active].bookings} new bookings</p>
          </div>
        )}
      </div>

      <div className="mt-2 flex" aria-hidden="true">
        {data.map((d, i) => (
          <span key={d.label + i} className={`flex-1 text-center text-xs ${active === i ? 'font-semibold text-accent' : 'text-muted'}`}>
            {d.label}
          </span>
        ))}
      </div>
      <p className="sr-only">{summary}</p>
      <p className="mt-3 text-xs text-muted">Peak month: {moneyShort(Math.max(...data.map((d) => d.revenue)))}</p>
    </div>
  )
}

// ---- Status donut -------------------------------------------------------------------------------------------
export function StatusDonut({ counts }) {
  const entries = Object.entries(counts)
  const total = entries.reduce((s, [, n]) => s + n, 0)
  const R = 52
  const C = 2 * Math.PI * R
  let offset = 0

  return (
    <div className="flex flex-col items-center gap-6 sm:flex-row sm:justify-center lg:flex-col xl:flex-row">
      <div className="relative h-44 w-44 shrink-0">
        <svg viewBox="0 0 140 140" className="h-full w-full -rotate-90" role="img" aria-label={`Bookings by status: ${entries.map(([k, n]) => `${k} ${n}`).join(', ')}`}>
          <circle cx="70" cy="70" r={R} fill="none" stroke="var(--line)" strokeWidth="14" />
          {total > 0 &&
            entries.map(([status, n]) => {
              if (!n) return null
              const len = (n / total) * C
              const gap = entries.filter(([, v]) => v).length > 1 ? 3 : 0
              const el = (
                <circle
                  key={status}
                  cx="70"
                  cy="70"
                  r={R}
                  fill="none"
                  stroke={STATUS_COLORS[status]}
                  strokeWidth="14"
                  strokeLinecap="round"
                  strokeDasharray={`${Math.max(len - gap, 0.1)} ${C}`}
                  strokeDashoffset={-offset}
                />
              )
              offset += len
              return el
            })}
        </svg>
        <div className="absolute inset-0 grid place-items-center text-center">
          <div>
            <p className="text-3xl font-bold leading-none">{total}</p>
            <p className="mt-1 text-xs text-muted">bookings</p>
          </div>
        </div>
      </div>

      <ul className="grid w-full max-w-[14rem] gap-2.5 text-sm">
        {entries.map(([status, n]) => (
          <li key={status} className="flex items-center justify-between gap-3">
            <span className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full" style={{ background: STATUS_COLORS[status], boxShadow: `0 0 10px ${STATUS_COLORS[status]}88` }} />
              {status}
            </span>
            <span className="font-semibold tabular-nums">{n}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}
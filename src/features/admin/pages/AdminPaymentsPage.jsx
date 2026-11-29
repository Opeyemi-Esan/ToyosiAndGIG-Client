import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useExportPayments, usePaymentSummary, usePayments, useRole } from '../hooks/useAdmin'
import AIcon from '../components/AIcon'
import { RevenueChart } from '../components/Charts'
import Sheet from '../components/Sheet'
import { ABtn, EmptyState, ErrorState, PageHeader, Skeleton, useCountUp } from '../components/ui'
import { fmtDateTime, money, moneyShort, timeAgo } from '../utils/adminFormat'

const STATUSES = ['', 'Success', 'Pending', 'Failed']
const PAGE_SIZE = 10
const PAY_COLORS = { Success: '#22c55e', Pending: '#e0a93b', Failed: '#ef4444' }
const LABELS = { Success: 'Paid', Pending: 'Pending', Failed: 'Failed' }

function PayPill({ status }) {
  const color = PAY_COLORS[status] ?? '#94a3b8'
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold" style={{ background: `${color}22`, color }}>
      <span className="h-1.5 w-1.5 rounded-full" style={{ background: color }} />
      {LABELS[status] ?? status}
    </span>
  )
}

function Stat({ icon, label, value, format = (n) => Math.round(n).toLocaleString('en-NG'), sub, delay = 0 }) {
  const shown = useCountUp(value)
  return (
    <div className="glass rise relative overflow-hidden rounded-2xl p-4 sm:p-5" style={{ animationDelay: `${delay}ms` }}>
      <span aria-hidden="true" className="pointer-events-none absolute -right-8 -top-8 h-28 w-28 rounded-full bg-brand-500/15 blur-2xl" />
      <div className="flex items-center justify-between">
        <p className="min-w-0 truncate text-xs font-medium text-muted sm:text-sm">{label}</p>
        <span className="grid h-9 w-9 place-items-center rounded-xl bg-brand-500/15 text-accent">
          <AIcon name={icon} className="h-[18px] w-[18px]" />
        </span>
      </div>
      <p className="mt-3 truncate text-xl font-bold tracking-tight tabular-nums min-[400px]:text-2xl sm:text-3xl">{format(shown)}</p>
      {sub && <p className="mt-1 truncate text-xs text-muted">{sub}</p>}
    </div>
  )
}

function Field({ label, children }) {
  return (
    <div className="flex justify-between gap-4 py-2.5 text-sm">
      <dt className="shrink-0 text-muted">{label}</dt>
      <dd className="min-w-0 break-words text-right font-medium">{children || <span className="text-muted">-</span>}</dd>
    </div>
  )
}

function Summary() {
  const { data, isPending, isError, refetch } = usePaymentSummary()

  if (isPending) {
    return (
      <div className="space-y-4" aria-busy="true">
        <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-28" />
          ))}
        </div>
        <Skeleton className="h-72" />
      </div>
    )
  }
  if (isError) return <ErrorState message="We couldn't load the payment totals." onRetry={refetch} />

  const channels = data.channels ?? []
  const maxChannel = Math.max(...channels.map((c) => c.amount), 1)
  // The chart expects {label, revenue, bookings}
  const monthly = (data.monthly ?? []).map((m) => ({ label: m.label, revenue: m.amount, bookings: m.count }))

  return (
    <>
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <Stat icon="trend" label="All time" value={data.totalCollected} format={money} sub={`${data.successCount} successful`} />
        <Stat icon="card" label="This month" value={data.collectedThisMonth} format={money} sub={`Average ${moneyShort(data.averageAmount)}`} delay={60} />
        <Stat icon="check" label="Success rate" value={data.successRate} format={(n) => `${n.toFixed(0)}%`} sub={`${data.successCount} of ${data.successCount + data.failedCount + data.pendingCount} attempts`} delay={120} />
        <Stat icon="alert" label="Failed or pending" value={data.failedCount + data.pendingCount} sub={`${data.failedCount} failed, ${data.pendingCount} pending`} delay={180} />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <section className="glass rise rounded-2xl p-5 lg:col-span-2" style={{ animationDelay: '240ms' }}>
          <h2 className="mb-4 font-semibold">Money collected, last 6 months</h2>
          <RevenueChart data={monthly} unit="payments" />
        </section>

        <section className="glass rise rounded-2xl p-5" style={{ animationDelay: '300ms' }}>
          <h2 className="mb-4 font-semibold">How customers pay</h2>
          {channels.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted">No successful payments yet.</p>
          ) : (
            <ul className="space-y-4">
              {channels.map((c) => (
                <li key={c.channel}>
                  <div className="flex items-baseline justify-between gap-3 text-sm">
                    <span className="font-medium capitalize">{(c.channel || 'unknown').replace(/_/g, ' ')}</span>
                    <span className="tabular-nums text-muted">
                      {c.count} · {moneyShort(c.amount)}
                    </span>
                  </div>
                  <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-fg/10">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-brand-600 to-brand-400 shadow-[0_0_12px] shadow-brand-400/60 transition-[width] duration-700"
                      style={{ width: `${Math.max(4, (c.amount / maxChannel) * 100)}%` }}
                    />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  )
}

export default function AdminPaymentsPage() {
  const [params, setParams] = useSearchParams()
  const status = params.get('status') ?? ''
  const q = params.get('q') ?? ''
  const from = params.get('from') ?? ''
  const to = params.get('to') ?? ''
  const page = Math.max(1, Number(params.get('page')) || 1)
  const { isEditor } = useRole()
  const exporter = useExportPayments()

  const [search, setSearch] = useState(q)
  const [selected, setSelected] = useState(null)

  useEffect(() => {
    setSearch(q)
  }, [q])

  const update = (next) => {
    const merged = { status, q, from, to, ...next }
    const clean = Object.fromEntries(Object.entries(merged).filter(([, v]) => v))
    if (!('page' in next)) delete clean.page
    setParams(clean, { replace: true })
  }

  useEffect(() => {
    if (search.trim() === q) return undefined
    const t = setTimeout(() => update({ q: search.trim(), page: '' }), 400)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search])

  const filters = { status, search: q, from, to }
  const { data, isPending, isError, isPlaceholderData, refetch } = usePayments({ ...filters, page, pageSize: PAGE_SIZE })
  const items = data?.items ?? []
  const filtered = Boolean(status || q || from || to)
  const totalPages = Math.max(1, data?.totalPages ?? 1)

  return (
    <>
      <PageHeader title="Payments" subtitle="Booking fees paid through Paystack.">
        {isEditor && (
          <ABtn icon="download" loading={exporter.isPending} onClick={() => exporter.mutate(filters)}>
            Export CSV
          </ABtn>
        )}
      </PageHeader>

      {exporter.isError && (
        <p role="alert" className="mb-4 rounded-xl bg-red-500/10 p-3 text-sm text-red-700 dark:text-red-300">
          We couldn&apos;t export the payments. Please try again.
        </p>
      )}

      <Summary />

      <h2 className="mb-3 mt-8 text-lg font-bold">All payments</h2>

      <div className="glass rounded-2xl p-3 sm:p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <AIcon name="search" className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              maxLength={100}
              placeholder="Search payment or booking reference, name or email"
              aria-label="Search payments"
              className="w-full rounded-xl border border-line bg-surface py-2.5 pl-10 pr-3 text-sm placeholder:text-muted/70 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/30"
            />
          </div>
          <div className="grid grid-cols-2 gap-3 lg:flex">
            <label className="flex items-center gap-2 text-sm text-muted">
              <span className="shrink-0">From</span>
              <input
                type="date"
                value={from}
                max={to || undefined}
                onChange={(e) => update({ from: e.target.value, page: '' })}
                className="w-full min-w-0 rounded-xl border border-line bg-surface px-3 py-2 text-sm text-fg focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/30"
              />
            </label>
            <label className="flex items-center gap-2 text-sm text-muted">
              <span className="shrink-0">To</span>
              <input
                type="date"
                value={to}
                min={from || undefined}
                onChange={(e) => update({ to: e.target.value, page: '' })}
                className="w-full min-w-0 rounded-xl border border-line bg-surface px-3 py-2 text-sm text-fg focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/30"
              />
            </label>
          </div>
        </div>

        <div className="-mx-1 mt-3 flex gap-2 overflow-x-auto px-1 pb-1">
          {STATUSES.map((s) => (
            <button
              key={s || 'all'}
              type="button"
              aria-pressed={status === s}
              onClick={() => update({ status: s, page: '' })}
              className={`shrink-0 cursor-pointer rounded-full border px-4 py-1.5 text-sm font-medium transition ${
                status === s ? 'border-brand-500 bg-brand-500/15 text-accent shadow-[0_0_20px_-8px] shadow-brand-500' : 'border-line text-muted hover:bg-fg/5'
              }`}
            >
              {s ? LABELS[s] : 'All'}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-4">
        {isPending ? (
          <div className="space-y-3">
            {[0, 1, 2, 3, 4].map((i) => (
              <Skeleton key={i} className="h-16" />
            ))}
          </div>
        ) : isError ? (
          <ErrorState message="We couldn't load payments." onRetry={refetch} />
        ) : items.length === 0 ? (
          <EmptyState
            icon="card"
            title={filtered ? 'No payments match' : 'No payments yet'}
            text={filtered ? 'Try a different search, status or date range.' : 'Payments made on the website will appear here.'}
          >
            {filtered && (
              <ABtn
                onClick={() => {
                  setSearch('')
                  setParams({}, { replace: true })
                }}
              >
                Clear filters
              </ABtn>
            )}
          </EmptyState>
        ) : (
          <div className={isPlaceholderData ? 'opacity-60 transition-opacity' : 'transition-opacity'}>
            <p className="mb-2 text-sm text-muted">
              {data.totalCount} {filtered ? 'matching' : 'in total'}
            </p>

            <div className="glass hidden overflow-hidden rounded-2xl md:block">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-line text-xs uppercase tracking-wider text-muted">
                  <tr>
                    <th scope="col" className="px-5 py-3 font-semibold">Customer</th>
                    <th scope="col" className="hidden px-3 py-3 font-semibold lg:table-cell">Reference</th>
                    <th scope="col" className="px-3 py-3 font-semibold">Amount</th>
                    <th scope="col" className="hidden px-3 py-3 font-semibold xl:table-cell">Channel</th>
                    <th scope="col" className="px-3 py-3 font-semibold">Status</th>
                    <th scope="col" className="px-5 py-3 text-right font-semibold">When</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {items.map((p) => (
                    <tr key={p.id} className="group cursor-pointer transition hover:bg-fg/[0.04]" onClick={() => setSelected(p)}>
                      <td className="max-w-[14rem] px-5 py-3.5">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation()
                            setSelected(p)
                          }}
                          className="block max-w-full cursor-pointer text-left"
                        >
                          <span className="block truncate font-semibold group-hover:text-accent">{p.customerName || 'Unknown'}</span>
                          <span className="block truncate text-xs text-muted">{p.bookingReference}</span>
                        </button>
                      </td>
                      <td className="hidden px-3 py-3.5 font-mono text-xs text-muted lg:table-cell">{p.reference}</td>
                      <td className="px-3 py-3.5 font-semibold tabular-nums">{money(p.amount)}</td>
                      <td className="hidden px-3 py-3.5 capitalize text-muted xl:table-cell">{(p.channel || '-').replace(/_/g, ' ')}</td>
                      <td className="px-3 py-3.5">
                        <PayPill status={p.status} />
                      </td>
                      <td className="px-5 py-3.5 text-right text-xs text-muted">{timeAgo(p.paidAt || p.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <ul className="space-y-3 md:hidden">
              {items.map((p) => (
                <li key={p.id}>
                  <button type="button" onClick={() => setSelected(p)} className="glass lift w-full cursor-pointer rounded-2xl p-4 text-left">
                    <span className="flex items-start justify-between gap-3">
                      <span className="min-w-0">
                        <span className="block truncate font-semibold">{p.customerName || 'Unknown'}</span>
                        <span className="block truncate text-xs text-muted">{p.bookingReference}</span>
                      </span>
                      <span className="shrink-0 font-bold tabular-nums">{money(p.amount)}</span>
                    </span>
                    <span className="mt-3 flex items-center justify-between gap-3 text-xs text-muted">
                      <span>{timeAgo(p.paidAt || p.createdAt)}</span>
                      <PayPill status={p.status} />
                    </span>
                  </button>
                </li>
              ))}
            </ul>

            {totalPages > 1 && (
              <div className="mt-5 flex items-center justify-between gap-3">
                <ABtn icon="left" disabled={page <= 1} onClick={() => update({ page: String(page - 1) })}>
                  Previous
                </ABtn>
                <span className="text-sm text-muted">
                  Page {page} of {totalPages}
                </span>
                <ABtn disabled={page >= totalPages} onClick={() => update({ page: String(page + 1) })} className="flex-row-reverse">
                  Next <AIcon name="right" className="h-4 w-4" />
                </ABtn>
              </div>
            )}
          </div>
        )}
      </div>

      <Sheet open={Boolean(selected)} onClose={() => setSelected(null)} title={selected ? money(selected.amount) : 'Payment'} subtitle={selected?.reference}>
        {selected && (
          <>
            <PayPill status={selected.status} />
            <h3 className="mt-6 text-xs font-semibold uppercase tracking-wider text-muted">Payment</h3>
            <dl className="divide-y divide-line">
              <Field label="Amount">{money(selected.amount)}</Field>
              <Field label="Currency">{selected.currency}</Field>
              <Field label="Channel">
                <span className="capitalize">{(selected.channel || '').replace(/_/g, ' ')}</span>
              </Field>
              <Field label="Paid on">{selected.paidAt ? fmtDateTime(selected.paidAt) : ''}</Field>
              <Field label="Started">{fmtDateTime(selected.createdAt)}</Field>
              <Field label="Reference">
                <span className="font-mono text-xs">{selected.reference}</span>
              </Field>
            </dl>
            <h3 className="mt-6 text-xs font-semibold uppercase tracking-wider text-muted">Booking</h3>
            <dl className="divide-y divide-line">
              <Field label="Customer">{selected.customerName}</Field>
              <Field label="Email">
                {selected.customerEmail && (
                  <a href={`mailto:${selected.customerEmail}`} className="break-all text-accent hover:underline">
                    {selected.customerEmail}
                  </a>
                )}
              </Field>
              <Field label="Booking">
                <span className="font-mono text-xs">{selected.bookingReference}</span>
              </Field>
            </dl>
            {selected.bookingReference && (
              <Link
                to={`/admin/bookings?q=${encodeURIComponent(selected.bookingReference)}`}
                className="mt-6 inline-flex items-center gap-2 text-sm font-medium text-accent hover:underline"
              >
                Open this booking <AIcon name="right" className="h-4 w-4" />
              </Link>
            )}
          </>
        )}
      </Sheet>
    </>
  )
}
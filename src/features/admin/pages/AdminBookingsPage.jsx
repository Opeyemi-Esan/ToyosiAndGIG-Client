import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useAdminBookings, useDeleteBooking, useRole, useSetBookingStatus } from '../hooks/useAdmin'
import AIcon from '../components/AIcon'
import { MoneyInput, toAmount } from '../components/MoneyField'
import Sheet from '../components/Sheet'
import { ABtn, EmptyState, ErrorState, PageHeader, PaidPill, Skeleton, StatusPill } from '../components/ui'
import { fmtDate, fmtDateTime, moneyExact, place, timeAgo } from '../utils/adminFormat'

const STATUSES = ['', 'Pending', 'Approved', 'Rejected', 'Completed']
const PAGE_SIZE = 10
const safeUrl = (u) => (typeof u === 'string' && /^https?:\/\//i.test(u) ? u : null)

function Pager({ page, totalPages, onPage }) {
  if (totalPages <= 1) return null
  return (
    <div className="mt-5 flex items-center justify-between gap-3">
      <ABtn icon="left" disabled={page <= 1} onClick={() => onPage(page - 1)}>
        Previous
      </ABtn>
      <span className="text-sm text-muted">
        Page {page} of {totalPages}
      </span>
      <ABtn disabled={page >= totalPages} onClick={() => onPage(page + 1)} className="flex-row-reverse">
        Next <AIcon name="right" className="h-4 w-4" />
      </ABtn>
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

// Details plus the actions this person is allowed to take
// Details plus the actions this person is allowed to take
function BookingSheet({ booking, onClose }) {
  const { isOwner } = useRole()
  const setStatus = useSetBookingStatus()
  const remove = useDeleteBooking()
  const [mode, setMode] = useState(null) // null | 'reject' | 'approve' | 'complete' | 'delete'
  const [reason, setReason] = useState('')
  const [amount, setAmount] = useState('') // Final Booking Amount (approve) or Total Made on Stage (complete)
  const [password, setPassword] = useState('')

  const busy = setStatus.isPending || remove.isPending
  const error = setStatus.error?.message || remove.error?.message
  const flyer = safeUrl(booking.eventFlyer)

  const change = (status, extra = {}) =>
    setStatus.mutate({ bookingNumber: booking.bookingReference, status, ...extra }, { onSuccess: onClose })

  const typed = toAmount(amount)
  const feeUnsettled = !booking.isPaid && !booking.isFeeWaived

  // Approving and completing carry the money figures, so only the Owner can do them
  let footer = null
  if (isOwner) {
    if (mode === 'reject') {
      footer = (
        <div className="space-y-3">
          <label htmlFor="reject-reason" className="block text-sm font-medium">
            Reason for rejection <span className="text-red-500">*</span>
          </label>
          <textarea
            id="reject-reason"
            rows={3}
            maxLength={500}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="The customer will see this reason."
            className="w-full rounded-xl border border-line bg-surface px-3 py-2.5 text-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/30"
          />
          <div className="flex gap-2">
            <ABtn className="flex-1" onClick={() => setMode(null)} disabled={busy}>
              Cancel
            </ABtn>
            <ABtn tone="danger" className="flex-1" loading={setStatus.isPending} disabled={!reason.trim()} onClick={() => change('Rejected', { reasonForRejection: reason.trim() })}>
              Reject booking
            </ABtn>
          </div>
        </div>
      )
    } else if (mode === 'approve') {
      footer = (
        <div className="space-y-3">
          {feeUnsettled && (
            <p className="rounded-xl bg-amber-500/10 p-3 text-sm text-amber-700 dark:text-amber-300">
              The booking fee has not been paid yet. Approving will email the customer and your whole team.
            </p>
          )}
          <label htmlFor="final-amount" className="block text-sm font-medium">
            Final Booking Amount <span className="text-red-500">*</span>
          </label>
          <div className="flex">
            <MoneyInput id="final-amount" label="Final Booking Amount" value={amount} onChange={setAmount} placeholder="The amount agreed with the customer" autoFocus />
          </div>
          <div className="flex gap-2">
            <ABtn className="flex-1" onClick={() => setMode(null)} disabled={busy}>
              Cancel
            </ABtn>
            <ABtn tone="success" icon="check" className="flex-1" loading={setStatus.isPending} disabled={!(typed > 0)} onClick={() => change('Approved', { finalBookingAmount: typed })}>
              Approve booking
            </ABtn>
          </div>
        </div>
      )
    } else if (mode === 'complete') {
      footer = (
        <div className="space-y-3">
          <label htmlFor="stage-total" className="block text-sm font-medium">
            Total Made on Stage <span className="text-red-500">*</span>
          </label>
          <div className="flex">
            <MoneyInput id="stage-total" label="Total Made on Stage" value={amount} onChange={setAmount} placeholder="Everything made on stage" autoFocus />
          </div>
          <p className="text-xs text-muted">Enter 0 if nothing was made on stage.</p>
          <div className="flex gap-2">
            <ABtn className="flex-1" onClick={() => setMode(null)} disabled={busy}>
              Cancel
            </ABtn>
            <ABtn tone="primary" icon="check" className="flex-1" loading={setStatus.isPending} disabled={!Number.isFinite(typed)} onClick={() => change('Completed', { totalMadeOnStage: typed })}>
              Mark completed
            </ABtn>
          </div>
        </div>
      )
    } else if (mode === 'delete') {
      footer = (
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault()
            remove.mutate({ bookingNumber: booking.bookingReference, password }, { onSuccess: onClose })
          }}
        >
          <label htmlFor="del-pass" className="block text-sm font-medium">
            Enter your password to delete this booking
          </label>
          <input
            id="del-pass"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full rounded-xl border border-line bg-surface px-3 py-2.5 text-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/30"
          />
          <div className="flex gap-2">
            <ABtn className="flex-1" onClick={() => setMode(null)} disabled={busy}>
              Cancel
            </ABtn>
            <ABtn type="submit" tone="danger" className="flex-1" loading={remove.isPending} disabled={!password}>
              Delete
            </ABtn>
          </div>
        </form>
      )
    } else {
      footer = (
        <div className="flex flex-wrap gap-2">
          {booking.status === 'Pending' && (
            <>
              <ABtn
                tone="success"
                icon="check"
                className="flex-1"
                onClick={() => {
                  setAmount('')
                  setMode('approve')
                }}
              >
                Approve
              </ABtn>
              <ABtn tone="dangerOutline" icon="x" className="flex-1" onClick={() => setMode('reject')}>
                Reject
              </ABtn>
            </>
          )}
          {booking.status === 'Approved' && (
            <ABtn
              tone="primary"
              icon="check"
              className="flex-1"
              onClick={() => {
                setAmount('')
                setMode('complete')
              }}
            >
              Mark completed
            </ABtn>
          )}
          <ABtn tone="dangerOutline" icon="trash" onClick={() => setMode('delete')}>
            Delete
          </ABtn>
        </div>
      )
    }
  }

  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        <StatusPill status={booking.status} />
        <PaidPill paid={booking.isPaid} waived={booking.isFeeWaived} />
      </div>

      {booking.status === 'Rejected' && booking.rejectionReason && (
        <p className="mt-4 rounded-xl bg-red-500/10 p-3 text-sm text-red-700 dark:text-red-300">Reason: {booking.rejectionReason}</p>
      )}
      {error && (
        <p role="alert" className="mt-4 rounded-xl bg-red-500/10 p-3 text-sm text-red-700 dark:text-red-300">
          {error}
        </p>
      )}

      <h3 className="mt-6 text-xs font-semibold uppercase tracking-wider text-muted">Customer</h3>
      <dl className="divide-y divide-line">
        <Field label="Name">{booking.customerName}</Field>
        <Field label="Phone">
          {booking.customerPhone && (
            <a href={`tel:${booking.customerPhone}`} className="text-accent hover:underline">
              {booking.customerPhone}
            </a>
          )}
        </Field>
        <Field label="Email">
          {booking.customerEmail && (
            <a href={`mailto:${booking.customerEmail}`} className="break-all text-accent hover:underline">
              {booking.customerEmail}
            </a>
          )}
        </Field>
      </dl>

      <h3 className="mt-6 text-xs font-semibold uppercase tracking-wider text-muted">Event</h3>
      <dl className="divide-y divide-line">
        <Field label="Type">{booking.eventType}</Field>
        <Field label="Date">{fmtDate(booking.eventDate)}</Field>
        <Field label="Venue">{booking.venue}</Field>
        <Field label="Town / city">{booking.city}</Field>
        <Field label="State">{booking.state}</Field>
        <Field label="Country">{booking.country}</Field>
        {booking.notes && <Field label="Notes">{booking.notes}</Field>}
      </dl>

      {flyer && (
        <a href={flyer} target="_blank" rel="noopener noreferrer" className="mt-4 inline-flex items-center gap-2 text-sm font-medium text-accent hover:underline">
          <AIcon name="image" className="h-4 w-4" /> View event flyer <AIcon name="external" className="h-3.5 w-3.5" />
        </a>
      )}

      <h3 className="mt-6 text-xs font-semibold uppercase tracking-wider text-muted">Payment and record</h3>
      <dl className="divide-y divide-line">
        <Field label="Booking fee">
          {booking.bookingFee != null ? moneyExact(booking.bookingFee) : booking.isFeeWaived ? 'Waived (Owner booking)' : booking.isPaid ? 'Paid' : 'Unpaid'}
        </Field>
        {booking.paidAt && <Field label="Fee paid on">{fmtDateTime(booking.paidAt)}</Field>}
        <Field label="Final Booking Amount">{booking.bookingAmount != null ? moneyExact(booking.bookingAmount) : 'Set when approved'}</Field>
        <Field label="Total Made on Stage">{booking.totalMadeOnStage != null ? moneyExact(booking.totalMadeOnStage) : 'Set when completed'}</Field>
        <Field label="Reference">
          <span className="font-mono text-xs">{booking.bookingReference}</span>
        </Field>
        <Field label="Booked">{fmtDateTime(booking.createdAt)}</Field>
      </dl>

      {/* The footer lives in the sheet's footer slot through this portal-free pattern: render it last */}
      <div className="sticky -bottom-5 -mx-5 mt-6 border-t border-line bg-[color:var(--surface)] px-5 py-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
        {footer ?? <p className="text-center text-xs text-muted">Only the Owner can approve, reject, complete or delete bookings.</p>}
      </div>
    </>
  )
}

export default function AdminBookingsPage() {
  const [params, setParams] = useSearchParams()
  const status = params.get('status') ?? ''
  const isPaid = params.get('paid') ?? ''
  const q = params.get('q') ?? ''
  const page = Math.max(1, Number(params.get('page')) || 1)

  const [search, setSearch] = useState(q)
  const [selected, setSelected] = useState(null)

  // The box can change by itself (a link from the overview sets ?q=...)
  useEffect(() => {
    setSearch(q)
  }, [q])

  const update = (next) => {
    const merged = { status, paid: isPaid, q, ...next }
    const clean = Object.fromEntries(Object.entries(merged).filter(([, v]) => v))
    if (!('page' in next)) delete clean.page
    setParams(clean, { replace: true })
  }

  // Wait until typing pauses before asking the server
  useEffect(() => {
    if (search.trim() === q) return undefined
    const t = setTimeout(() => update({ q: search.trim(), page: '' }), 400)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search])

  const { data, isPending, isError, isPlaceholderData, refetch } = useAdminBookings({
    status,
    isPaid,
    search: q,
    page,
    pageSize: PAGE_SIZE,
  })
  const items = data?.items ?? []
  const filtered = Boolean(status || isPaid || q)

  return (
    <>
      <PageHeader title="Bookings" subtitle={data ? `${data.totalCount} ${filtered ? 'matching' : 'in total'}` : 'Every booking in one place.'} />

      <div className="glass rounded-2xl p-3 sm:p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <AIcon name="search" className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              maxLength={100}
              placeholder="Search name, email, phone, reference or event"
              aria-label="Search bookings"
              className="w-full rounded-xl border border-line bg-surface py-2.5 pl-10 pr-3 text-sm placeholder:text-muted/70 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/30"
            />
          </div>
          <select
            value={isPaid}
            onChange={(e) => update({ paid: e.target.value, page: '' })}
            aria-label="Filter by payment"
            className="cursor-pointer rounded-xl border border-line bg-surface px-3 py-2.5 text-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/30"
          >
            <option value="">All payments</option>
            <option value="true">Paid</option>
            <option value="false">Awaiting payment</option>
          </select>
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
              {s || 'All'}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-4">
        {isPending ? (
          <div className="space-y-3">
            {[0, 1, 2, 3, 4].map((i) => (
              <Skeleton key={i} className="h-20" />
            ))}
          </div>
        ) : isError ? (
          <ErrorState message="We couldn't load bookings." onRetry={refetch} />
        ) : items.length === 0 ? (
          <EmptyState
            icon="calendar"
            title={filtered ? 'No bookings match' : 'No bookings yet'}
            text={filtered ? 'Try a different search or clear the filters.' : 'New bookings from the website will appear here.'}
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
            {/* Tablets and desktops: a table */}
            <div className="glass hidden overflow-hidden rounded-2xl md:block">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-line text-xs uppercase tracking-wider text-muted">
                  <tr>
                    <th scope="col" className="px-5 py-3 font-semibold">Customer</th>
                    <th scope="col" className="px-3 py-3 font-semibold">Event</th>
                    <th scope="col" className="hidden px-3 py-3 font-semibold xl:table-cell">Location</th>
                    <th scope="col" className="px-3 py-3 font-semibold">Payment</th>
                    <th scope="col" className="px-3 py-3 font-semibold">Status</th>
                    <th scope="col" className="hidden px-5 py-3 text-right font-semibold lg:table-cell">Booked</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {items.map((b) => (
                    <tr key={b.id} className="group cursor-pointer transition hover:bg-fg/[0.04]" onClick={() => setSelected(b)}>
                      <td className="max-w-[14rem] px-5 py-3.5">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation()
                            setSelected(b)
                          }}
                          className="block max-w-full cursor-pointer text-left"
                        >
                          <span className="block truncate font-semibold group-hover:text-accent">{b.customerName}</span>
                          <span className="block truncate text-xs text-muted">{b.customerEmail}</span>
                        </button>
                      </td>
                      <td className="px-3 py-3.5">
                        <span className="block font-medium">{b.eventType}</span>
                        <span className="block text-xs text-muted">{fmtDate(b.eventDate)}</span>
                      </td>
                      <td className="hidden px-3 py-3.5 text-muted xl:table-cell">{place(b)}</td>
                      <td className="px-3 py-3.5">
                        {/* <PaidPill paid={b.isPaid} /> */}
                        <PaidPill paid={b.isPaid} waived={b.isFeeWaived} />
                      </td>
                      <td className="px-3 py-3.5">
                        <StatusPill status={b.status} />
                      </td>
                      <td className="hidden px-5 py-3.5 text-right text-xs text-muted lg:table-cell">{timeAgo(b.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Phones: cards */}
            <ul className="space-y-3 md:hidden">
              {items.map((b) => (
                <li key={b.id}>
                  <button type="button" onClick={() => setSelected(b)} className="glass lift w-full cursor-pointer rounded-2xl p-4 text-left">
                    <span className="flex items-start justify-between gap-3">
                      <span className="min-w-0">
                        <span className="block truncate font-semibold">{b.customerName}</span>
                        <span className="block truncate text-xs text-muted">{b.eventType} · {fmtDate(b.eventDate)}</span>
                      </span>
                      <StatusPill status={b.status} />
                    </span>
                    <span className="mt-3 flex items-center justify-between gap-3 text-xs text-muted">
                      <span className="truncate">{place(b)}</span>
                      {/* <PaidPill paid={b.isPaid} /> */}
                      <PaidPill paid={b.isPaid} waived={b.isFeeWaived} />
                    </span>
                  </button>
                </li>
              ))}
            </ul>

            <Pager page={page} totalPages={Math.max(1, data.totalPages ?? 1)} onPage={(p) => update({ page: String(p) })} />
          </div>
        )}
      </div>

      <Sheet open={Boolean(selected)} onClose={() => setSelected(null)} title={selected?.eventType ?? 'Booking'} subtitle={selected?.bookingReference}>
        {selected && <BookingSheet key={selected.bookingReference} booking={selected} onClose={() => setSelected(null)} />}
      </Sheet>
    </>
  )
}
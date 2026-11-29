import { useState } from 'react'
import AIcon from '../../components/AIcon'
import { ABtn, ErrorState, Skeleton, UserAvatar } from '../../components/ui'
import { useMarkPaid, usePayouts, useRole, useSetAttendance, useUndoPaid } from '../../hooks/useAdmin'
import { fmtDateTime, moneyExact } from '../../utils/adminFormat'

function CopyButton({ text, label }) {
  const [done, setDone] = useState(false)
  return (
    <button
      type="button"
      aria-label={label}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text)
          setDone(true)
          setTimeout(() => setDone(false), 1500)
        } catch {
          /* clipboard blocked: the number is still on screen */
        }
      }}
      className="grid h-7 w-7 shrink-0 cursor-pointer place-items-center rounded-full text-muted hover:bg-fg/10 hover:text-fg"
    >
      <AIcon name={done ? 'check' : 'copy'} className="h-3.5 w-3.5" />
    </button>
  )
}

// digits and one dot, two decimals at most
const cleanAmount = (v) => {
  const t = v.replace(/[^\d.]/g, '')
  const [a, ...rest] = t.split('.')
  return rest.length ? `${a}.${rest.join('').slice(0, 2)}` : a
}

function PayoutRow({ p }) {
  const { isOwner } = useRole()
  const attendance = useSetAttendance()
  const pay = useMarkPaid()
  const undo = useUndoPaid()
  const [amount, setAmount] = useState('')
  const [confirm, setConfirm] = useState(false)
  const [error, setError] = useState('')

  const present = p.attendance === 'Present'
  const absent = p.attendance === 'Absent'
  const apiError = attendance.error?.message || pay.error?.message || undo.error?.message

  function ask() {
    const n = Number(amount)
    if (!amount || !Number.isFinite(n) || n <= 0) {
      setError('Enter the amount you paid')
      return
    }
    setError('')
    setConfirm(true)
  }

  return (
    <li className="glass rounded-2xl p-4">
      <div className="flex items-start gap-3">
        <UserAvatar name={p.name} />
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold">{p.name}</p>
          <p className="text-xs text-muted">{p.employeeCode}</p>
        </div>
        {p.isPaid ? (
          <span className="rounded-full bg-emerald-500/15 px-2.5 py-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400">Paid</span>
        ) : (
          <span className="rounded-full bg-fg/10 px-2.5 py-1 text-xs font-semibold text-muted">Not paid</span>
        )}
      </div>

      <dl className="mt-3 grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
        <div>
          <dt className="text-xs text-muted">Phone</dt>
          <dd className="flex flex-wrap items-center gap-x-3 font-medium">
            {p.phone ? <a href={`tel:${p.phone}`} className="text-accent hover:underline">{p.phone}</a> : <span className="text-muted">-</span>}
            {p.altPhone && <a href={`tel:${p.altPhone}`} className="text-accent hover:underline">{p.altPhone}</a>}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-muted">Bank account</dt>
          <dd className="flex items-center gap-1 font-medium">
            <span className="min-w-0 break-words">
              {p.accountNumber ? `${p.accountNumber} · ${p.bankName || 'Bank not set'}` : <span className="text-muted">No account details</span>}
            </span>
            {p.accountNumber && <CopyButton text={p.accountNumber} label={`Copy ${p.name}'s account number`} />}
          </dd>
        </div>
      </dl>

      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-3 border-t border-line pt-4">
        <div role="group" aria-label={`Attendance for ${p.name}`} className="inline-flex rounded-xl border border-line p-0.5">
          {[
            ['Present', present, 'bg-emerald-500 text-white'],
            ['Absent', absent, 'bg-red-500 text-white'],
          ].map(([value, on, onCls]) => (
            <button
              key={value}
              type="button"
              aria-pressed={on}
              disabled={attendance.isPending || on || (value === 'Absent' && p.isPaid)}
              onClick={() => attendance.mutate({ recipientId: p.recipientId, attendance: value })}
              className={`cursor-pointer rounded-[10px] px-4 py-2 text-sm font-semibold transition disabled:cursor-default ${on ? onCls : 'text-muted hover:bg-fg/5 disabled:opacity-40'}`}
            >
              {value}
            </button>
          ))}
        </div>
        {p.attendance === 'NotMarked' && <span className="text-xs text-muted">Mark attendance first</span>}
      </div>

      <div className="mt-3">
        {p.isPaid ? (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-emerald-500/10 p-3 text-sm">
            <span>
              <b className="text-emerald-700 dark:text-emerald-300">{moneyExact(p.amountPaid)}</b> paid
              <span className="block text-xs text-muted">
                {fmtDateTime(p.paidAt)}
                {p.paidBy ? ` by ${p.paidBy}` : ''}
              </span>
            </span>
            {isOwner && (
              <ABtn tone="dangerOutline" className="!py-1.5" loading={undo.isPending} onClick={() => undo.mutate({ recipientId: p.recipientId })}>
                Undo payment
              </ABtn>
            )}
          </div>
        ) : confirm ? (
          <div className="rounded-xl border border-brand-500/40 bg-brand-500/10 p-3">
            <p className="text-sm">
              Mark <b>{moneyExact(amount)}</b> as paid to <b>{p.name}</b>?
            </p>
            <div className="mt-3 flex gap-2">
              <ABtn className="flex-1" onClick={() => setConfirm(false)} disabled={pay.isPending}>Cancel</ABtn>
              <ABtn
                tone="success"
                icon="check"
                className="flex-1"
                loading={pay.isPending}
                onClick={() => pay.mutate({ recipientId: p.recipientId, amount: Number(amount) }, { onSuccess: () => setConfirm(false) })}
              >
                Confirm paid
              </ABtn>
            </div>
          </div>
        ) : (
          <div>
            <div className="flex gap-2">
              <div className="relative min-w-0 flex-1">
                <label htmlFor={`amt-${p.recipientId}`} className="sr-only">Amount paid to {p.name}</label>
                <span aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted">₦</span>
                <input
                  id={`amt-${p.recipientId}`}
                  inputMode="decimal"
                  autoComplete="off"
                  value={amount}
                  disabled={!present}
                  onChange={(e) => {
                    setAmount(cleanAmount(e.target.value))
                    setError('')
                  }}
                  placeholder={present ? 'Amount paid' : 'Present staff only'}
                  aria-invalid={error ? true : undefined}
                  className="w-full rounded-xl border border-line bg-surface py-2.5 pl-7 pr-3 text-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/30 disabled:opacity-50 aria-[invalid=true]:border-red-500"
                />
              </div>
              <ABtn tone="primary" disabled={!present} onClick={ask}>Mark paid</ABtn>
            </div>
            {error && <p role="alert" className="mt-1 text-sm text-red-600 dark:text-red-400">{error}</p>}
          </div>
        )}
      </div>

      {apiError && <p role="alert" className="mt-3 rounded-xl bg-red-500/10 p-3 text-sm text-red-700 dark:text-red-300">{apiError}</p>}
    </li>
  )
}

const Stat = ({ label, value }) => (
  <div className="glass rounded-2xl p-3.5">
    <p className="text-xs text-muted">{label}</p>
    <p className="mt-0.5 truncate text-xl font-bold">{value}</p>
  </div>
)

// "Paying for the event": Managers and Owners only. Lists the staff who said they would be available.
export default function PayoutPanel({ orderId, open }) {
  const { data, isPending, isError, refetch } = usePayouts(orderId, open)

  return (
    <section aria-labelledby="pay-title" className="space-y-3">
      <div className="flex items-center gap-2">
        <h2 id="pay-title" className="text-base font-bold">Paying for the event</h2>
        <span className="rounded-full bg-brand-500/20 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-accent">Managers and Owners</span>
      </div>

      {!open ? (
        <div className="glass flex items-center gap-3 rounded-2xl p-5 text-sm text-muted">
          <AIcon name="lock" className="h-5 w-5 shrink-0" />
          Payments open once this booking is marked Completed.
        </div>
      ) : isPending ? (
        <div className="space-y-3">
          <Skeleton className="h-20" />
          <Skeleton className="h-48" />
        </div>
      ) : isError ? (
        <ErrorState message="We couldn't load the payout list." onRetry={refetch} />
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Stat label="Available staff" value={data.summary.availableCount} />
            <Stat label="Present" value={`${data.summary.present}${data.summary.absent ? ` · ${data.summary.absent} absent` : ''}`} />
            <Stat label="Paid" value={`${data.summary.paidCount}/${data.summary.availableCount}`} />
            <Stat label="Total paid" value={moneyExact(data.summary.totalPaid)} />
          </div>
          {data.items.length === 0 ? (
            <p className="glass rounded-2xl p-5 text-sm text-muted">Nobody said they would be available for this event, so there is no one to pay.</p>
          ) : (
            <ul className="grid gap-3 lg:grid-cols-2">
              {data.items.map((p) => (
                <PayoutRow key={p.recipientId} p={p} />
              ))}
            </ul>
          )}
        </>
      )}
    </section>
  )
}
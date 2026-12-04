import { useState } from 'react'
import AIcon from '../../components/AIcon'
import { AmountEntry } from '../../components/MoneyField'
import { ABtn, ErrorState, Skeleton, UserAvatar } from '../../components/ui'
import { useFinancialReport, useMarkPaid, useRole, useSetAttendance, useSetExpense, useUndoExpense, useUndoPaid } from '../../hooks/useAdmin'
import { fmtDateTime, moneyExact } from '../../utils/adminFormat'

// The three extra disbursements, in the order they are shown
const EXPENSES = [
  { category: 'Sound', label: 'Total Paid for Sounds' },
  { category: 'Logistics', label: 'Logistics and Accommodation' },
  { category: 'Contractors', label: 'Total Paid for Contractors' },
]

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

const Line = ({ label, hint, children, strong }) => (
  <div className={`flex items-start justify-between gap-4 py-3 text-sm ${strong ? 'font-bold' : ''}`}>
    <span className="min-w-0">
      <span className={strong ? '' : 'text-muted'}>{label}</span>
      {hint && <span className="block text-xs font-normal text-muted">{hint}</span>}
    </span>
    <span className="shrink-0 text-right font-semibold">{children}</span>
  </div>
)

// ---- Funds -------------------------------------------------------------------------------------------------------
function Funds({ funds }) {
  const none = <span className="font-normal text-muted">Not recorded</span>
  return (
    <section className="glass rounded-2xl p-4 sm:p-5" aria-labelledby="funds-title">
      <h3 id="funds-title" className="text-sm font-bold uppercase tracking-wider text-accent">Funds</h3>
      <div className="divide-y divide-line">
        <Line label="Booking Fee" hint={funds.feeWaived && funds.bookingFee == null ? 'No fee: the Owner created this booking' : undefined}>
          {funds.bookingFee != null ? moneyExact(funds.bookingFee) : funds.feeWaived ? <span className="font-normal text-muted">Waived</span> : none}
        </Line>
        <Line label="Final Booking Amount">{funds.finalBookingAmount != null ? moneyExact(funds.finalBookingAmount) : none}</Line>
        <Line label="Total Made on Stage">{funds.totalMadeOnStage != null ? moneyExact(funds.totalMadeOnStage) : none}</Line>
        <Line label="Total of all funds" strong>
          <span className="text-emerald-600 dark:text-emerald-400">{moneyExact(funds.total)}</span>
        </Line>
      </div>
    </section>
  )
}

// ---- Disbursements -----------------------------------------------------------------------------------------------
function ExpenseLine({ orderId, spec, expense }) {
  const { isOwner } = useRole()
  const save = useSetExpense()
  const undo = useUndoExpense()
  const error = save.error?.message || undo.error?.message

  return (
    <div className="py-3">
      <div className="flex items-start justify-between gap-4 text-sm">
        <span className="text-muted">{spec.label}</span>
        {expense && <span className="shrink-0 font-semibold">{moneyExact(expense.amount)}</span>}
      </div>

      {expense ? (
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
          <span>
            Paid {fmtDateTime(expense.paidAt)}
            {expense.paidBy ? ` by ${expense.paidBy}` : ''}
          </span>
          {isOwner && (
            <ABtn tone="dangerOutline" className="!px-3 !py-1" loading={undo.isPending} onClick={() => undo.mutate({ orderId, category: spec.category })}>
              Undo
            </ABtn>
          )}
        </div>
      ) : (
        <div className="mt-2">
          <AmountEntry
            id={`exp-${spec.category}`}
            label={spec.label}
            placeholder="Amount paid"
            button="Record"
            pending={save.isPending}
            question={(amount) => (
              <>
                Record <b>{amount}</b> for <b>{spec.label.replace(/^Total Paid for /, '').toLowerCase()}</b>?
              </>
            )}
            onConfirm={(amount, reset) => save.mutate({ orderId, category: spec.category, amount }, { onSuccess: reset })}
          />
        </div>
      )}

      {error && (
        <p role="alert" className="mt-2 rounded-xl bg-red-500/10 p-3 text-sm text-red-700 dark:text-red-300">
          {error}
        </p>
      )}
    </div>
  )
}

function Disbursements({ orderId, data }) {
  const byCategory = Object.fromEntries(data.expenses.map((e) => [e.category, e]))
  return (
    <section className="glass rounded-2xl p-4 sm:p-5" aria-labelledby="disb-title">
      <h3 id="disb-title" className="text-sm font-bold uppercase tracking-wider text-accent">Disbursements</h3>
      <div className="divide-y divide-line">
        <ExpenseLine orderId={orderId} spec={EXPENSES[0]} expense={byCategory.Sound} />
        <Line label="Total Paid to Staffs" hint="Worked out from the staff payments below">
          {moneyExact(data.totalPaidToStaffs)}
        </Line>
        <ExpenseLine orderId={orderId} spec={EXPENSES[1]} expense={byCategory.Logistics} />
        <ExpenseLine orderId={orderId} spec={EXPENSES[2]} expense={byCategory.Contractors} />
        <Line label="Total of all Disbursements" strong>
          <span className="text-red-600 dark:text-red-400">{moneyExact(data.total)}</span>
        </Line>
      </div>
    </section>
  )
}

// ---- Staff -------------------------------------------------------------------------------------------------------
function StaffRow({ p }) {
  const { isOwner } = useRole()
  const attendance = useSetAttendance()
  const pay = useMarkPaid()
  const undo = useUndoPaid()

  const present = p.attendance === 'Present'
  const absent = p.attendance === 'Absent'
  const apiError = attendance.error?.message || pay.error?.message || undo.error?.message

  return (
    <li className="glass rounded-2xl p-4">
      <div className="flex items-start gap-3">
        <UserAvatar name={p.name} src={p.profilePictureUrl} />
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
            {p.phone ? (
              <a href={`tel:${p.phone}`} className="text-accent hover:underline">
                {p.phone}
              </a>
            ) : (
              <span className="text-muted">-</span>
            )}
            {p.altPhone && p.altPhone !== p.phone && (
              <a href={`tel:${p.altPhone}`} className="text-accent hover:underline">
                {p.altPhone}
              </a>
            )}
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
        ) : (
          <AmountEntry
            id={`amt-${p.recipientId}`}
            label={`Amount paid to ${p.name}`}
            placeholder={present ? 'Amount paid' : 'Present staff only'}
            disabled={!present}
            pending={pay.isPending}
            question={(amount) => (
              <>
                Mark <b>{amount}</b> as paid to <b>{p.name}</b>?
              </>
            )}
            onConfirm={(amount, reset) => pay.mutate({ recipientId: p.recipientId, amount }, { onSuccess: reset })}
          />
        )}
      </div>

      {apiError && (
        <p role="alert" className="mt-3 rounded-xl bg-red-500/10 p-3 text-sm text-red-700 dark:text-red-300">
          {apiError}
        </p>
      )}
    </li>
  )
}

const Stat = ({ label, value }) => (
  <div className="glass rounded-2xl p-3.5">
    <p className="text-xs text-muted">{label}</p>
    <p className="mt-0.5 truncate text-xl font-bold">{value}</p>
  </div>
)

// "Financial Report": Managers and Owners only. Funds, Disbursements and the staff who said they would be available.
export default function FinancialReport({ orderId, open }) {
  const { data, isPending, isError, refetch } = useFinancialReport(orderId, open)

  return (
    <section aria-labelledby="report-title" className="space-y-3">
      <div className="flex items-center gap-2">
        <h2 id="report-title" className="text-base font-bold">Financial Report</h2>
        <span className="rounded-full bg-brand-500/20 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-accent">Managers and Owners</span>
      </div>

      {!open ? (
        <div className="glass flex items-center gap-3 rounded-2xl p-5 text-sm text-muted">
          <AIcon name="lock" className="h-5 w-5 shrink-0" />
          The Financial Report opens once this booking is marked Completed.
        </div>
      ) : isPending ? (
        <div className="space-y-3">
          <Skeleton className="h-40" />
          <Skeleton className="h-48" />
        </div>
      ) : isError ? (
        <ErrorState message="We couldn't load the Financial Report." onRetry={refetch} />
      ) : (
        <>
          <div className="grid gap-3 lg:grid-cols-2">
            <Funds funds={data.funds} />
            <Disbursements orderId={orderId} data={data.disbursements} />
          </div>

          <h3 className="pt-2 text-sm font-bold uppercase tracking-wider text-accent">Staff</h3>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Stat label="Available staff" value={data.summary.availableCount} />
            <Stat label="Present" value={`${data.summary.present}${data.summary.absent ? ` · ${data.summary.absent} absent` : ''}`} />
            <Stat label="Paid" value={`${data.summary.paidCount}/${data.summary.availableCount}`} />
            <Stat label="Total Paid to Staffs" value={moneyExact(data.disbursements.totalPaidToStaffs)} />
          </div>
          {data.staff.length === 0 ? (
            <p className="glass rounded-2xl p-5 text-sm text-muted">Nobody said they would be available for this event, so there is no one to pay.</p>
          ) : (
            <ul className="grid gap-3 lg:grid-cols-2">
              {data.staff.map((p) => (
                <StaffRow key={p.recipientId} p={p} />
              ))}
            </ul>
          )}
        </>
      )}
    </section>
  )
}
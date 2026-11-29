import { fmtDateTime, moneyExact } from '../../utils/adminFormat'

// What the signed-in employee was paid for this event. Only their own figures, never anyone else's.
export default function MyPayment({ order }) {
  const { my } = order
  // Only for events that are finished, and only for staff who said they would be there
  if (!my || my.availability !== 'Available' || order.bookingStatus !== 'Completed') return null

  const absent = my.attendance === 'Absent'
  return (
    <section className="glass rounded-2xl p-4 sm:p-5" aria-labelledby="mypay-title">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="mypay-title" className="text-base font-bold">Your payment</h2>
        {my.isPaid ? (
          <span className="rounded-full bg-emerald-500/15 px-2.5 py-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400">Paid</span>
        ) : (
          <span className="rounded-full bg-amber-500/15 px-2.5 py-1 text-xs font-semibold text-amber-700 dark:text-amber-300">Not paid yet</span>
        )}
      </div>
      <dl className="mt-3 divide-y divide-line text-sm">
        <div className="flex justify-between gap-4 py-2.5">
          <dt className="text-muted">Attendance</dt>
          <dd className="font-medium">{my.attendance === 'NotMarked' ? 'Not marked yet' : my.attendance}</dd>
        </div>
        <div className="flex justify-between gap-4 py-2.5">
          <dt className="text-muted">Amount paid</dt>
          <dd className="font-semibold">{my.isPaid ? moneyExact(my.amountPaid) : '-'}</dd>
        </div>
        {my.isPaid && my.paidAt && (
          <div className="flex justify-between gap-4 py-2.5">
            <dt className="text-muted">Paid on</dt>
            <dd className="font-medium">{fmtDateTime(my.paidAt)}</dd>
          </div>
        )}
      </dl>
      {!my.isPaid && absent && <p className="mt-2 text-xs text-muted">You were marked absent, so no payment is due.</p>}
    </section>
  )
}
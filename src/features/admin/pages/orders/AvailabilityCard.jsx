import { useState } from 'react'
import AIcon from '../../components/AIcon'
import { ABtn } from '../../components/ui'
import { useRespondToOrder } from '../../hooks/useAdmin'
import { fmtDateTime } from '../../utils/adminFormat'
import { controlCls } from '../media/MediaShared'
import { AvailPill } from './OrderShared'

const MIN = 3
const MAX = 300

// "Will you be there?" The employee's own answer. It can be changed until the event date.
export default function AvailabilityCard({ order }) {
  const { my, canRespond } = order
  const respond = useRespondToOrder()
  const [choice, setChoice] = useState(null) // 'yes' | 'no' while the form is open
  const [reason, setReason] = useState('')
  const [error, setError] = useState('')

  if (!my) {
    return (
      <section className="glass rounded-2xl p-4 text-sm text-muted sm:p-5">
        You are not on this order's list, so you can see everyone's answers but you cannot answer for yourself.
      </section>
    )
  }

  const answered = my.availability !== 'Pending'
  const editing = choice !== null

  function openForm(next) {
    setChoice(next)
    setReason(next === 'no' ? (my.reason ?? '') : '')
    setError('')
    respond.reset()
  }

  function submit(e) {
    e.preventDefault()
    const available = choice === 'yes'
    const text = reason.trim()
    if (!available && text.length < MIN) {
      setError(`Please tell us why you cannot make it (at least ${MIN} characters)`)
      document.getElementById('avail-reason')?.focus()
      return
    }
    respond.mutate({ id: order.id, available, reason: text }, { onSuccess: () => setChoice(null) })
  }

  return (
    <section className="glass rounded-2xl p-4 sm:p-5" aria-labelledby="avail-title">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="avail-title" className="text-base font-bold">Your availability</h2>
        <AvailPill value={my.availability} />
      </div>

      {answered && !editing && (
        <p className="mt-2 text-sm text-muted">
          {my.availability === 'Available' ? 'You told the team you will be there.' : 'You told the team you cannot make it.'}{' '}
          {my.respondedAt && <span>Answered {fmtDateTime(my.respondedAt)}.</span>}
        </p>
      )}
      {answered && !editing && my.availability === 'NotAvailable' && my.reason && (
        <p className="mt-2 rounded-xl bg-red-500/10 p-3 text-sm text-red-700 dark:text-red-300">
          <span className="font-semibold">Your reason:</span> {my.reason}
        </p>
      )}
      {!answered && !editing && canRespond && (
        <p className="mt-2 text-sm text-muted">Please tell the team if you will be there, so replacements can be arranged early.</p>
      )}

      {!canRespond ? (
        <p className="mt-3 flex items-center gap-2 text-xs text-muted">
          <AIcon name="lock" className="h-3.5 w-3.5" /> Answers are closed because the event date has passed or the booking is no longer open.
        </p>
      ) : !editing ? (
        <div className="mt-4 grid grid-cols-2 gap-2 sm:max-w-md">
          <ABtn tone={my.availability === 'Available' ? 'success' : 'outline'} icon="check" onClick={() => openForm('yes')} aria-pressed={my.availability === 'Available'}>
            {my.availability === 'Available' ? "I'm available" : 'I will be available'}
          </ABtn>
          <ABtn tone={my.availability === 'NotAvailable' ? 'danger' : 'outline'} icon="x" onClick={() => openForm('no')} aria-pressed={my.availability === 'NotAvailable'}>
            {my.availability === 'NotAvailable' ? "I can't make it" : "I won't be available"}
          </ABtn>
        </div>
      ) : (
        <form onSubmit={submit} noValidate className="mt-4 space-y-3">
          {choice === 'yes' ? (
            <p className="text-sm">Confirm that you <b>will be available</b> for this event?</p>
          ) : (
            <div>
              <label htmlFor="avail-reason" className="mb-1 block text-sm font-medium">
                Why will you not be available? <span className="text-red-500">*</span>
              </label>
              <textarea
                id="avail-reason"
                rows={3}
                maxLength={MAX}
                value={reason}
                onChange={(e) => {
                  setReason(e.target.value)
                  setError('')
                }}
                aria-invalid={error ? true : undefined}
                className={controlCls}
                placeholder="For example: travelling that weekend"
              />
              <p className="mt-1 flex justify-between text-xs text-muted">
                <span>Everyone on the team will see this.</span>
                <span>{reason.length}/{MAX}</span>
              </p>
              {error && <p role="alert" className="mt-1 text-sm text-red-600 dark:text-red-400">{error}</p>}
            </div>
          )}
          {respond.error && (
            <p role="alert" className="rounded-xl bg-red-500/10 p-3 text-sm text-red-700 dark:text-red-300">{respond.error.message}</p>
          )}
          <div className="flex gap-2 sm:max-w-md">
            <ABtn className="flex-1" onClick={() => setChoice(null)} disabled={respond.isPending}>Cancel</ABtn>
            <ABtn type="submit" tone={choice === 'yes' ? 'success' : 'danger'} className="flex-1" loading={respond.isPending}>
              {choice === 'yes' ? 'Yes, I will be there' : 'Send my answer'}
            </ABtn>
          </div>
        </form>
      )}
    </section>
  )
}
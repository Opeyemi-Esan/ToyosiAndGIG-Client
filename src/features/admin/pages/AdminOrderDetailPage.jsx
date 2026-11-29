import { useEffect } from 'react'
import { Link, useParams } from 'react-router-dom'
import AIcon from '../components/AIcon'
import { ErrorState, PageHeader, Skeleton, StatusPill } from '../components/ui'
import { useMarkOrderRead, useOrder, useRole } from '../hooks/useAdmin'
import { fmtDate } from '../utils/adminFormat'
import AvailabilityCard from './orders/AvailabilityCard'
import FinancialReport from './orders/FinancialReport'
import MyPayment from './orders/MyPayment'
import { CountsBar, When } from './orders/OrderShared'
import Roster from './orders/Roster'

const Row = ({ icon, label, children }) => (
  <div className="flex items-start gap-3 py-2.5 text-sm">
    <AIcon name={icon} className="mt-0.5 h-4 w-4 text-muted" />
    <dt className="w-20 shrink-0 text-muted">{label}</dt>
    <dd className="min-w-0 flex-1 break-words font-medium">{children || <span className="text-muted">-</span>}</dd>
  </div>
)

export default function AdminOrderDetailPage() {
  const { id } = useParams()
  const { isEditor } = useRole()
  const { data: o, isPending, isError, error, refetch } = useOrder(id)
  const markRead = useMarkOrderRead()

  // Opening the order counts as reading it. Only the first time, and only for someone on the list.
  const needsRead = Boolean(o?.my && !o.my.readAt)
  useEffect(() => {
    if (needsRead && !markRead.isPending && !markRead.isSuccess) markRead.mutate(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [needsRead, id])

  const back = (
    <Link to="/admin/orders" className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-fg">
      <AIcon name="left" className="h-4 w-4" /> All orders
    </Link>
  )

  if (isPending) {
    return (
      <>
        {back}
        <Skeleton className="mb-4 h-10 w-64" />
        <Skeleton className="h-52" />
      </>
    )
  }
  if (isError) {
    return (
      <>
        {back}
        <ErrorState message={error?.message || "We couldn't load this order."} onRetry={refetch} />
      </>
    )
  }

  return (
    <>
      {back}
      <PageHeader title={o.eventType} subtitle={o.bookingReference}>
        <StatusPill status={o.bookingStatus} />
      </PageHeader>

      <div className="grid gap-4 lg:grid-cols-[1fr_1fr]">
        <section className="glass rounded-2xl p-4 sm:p-5" aria-labelledby="event-title">
          <h2 id="event-title" className="mb-1 text-base font-bold">Event details</h2>
          <dl className="divide-y divide-line">
            <Row icon="calendar" label="Date">
              {o.eventDate ? (
                <>
                  {fmtDate(o.eventDate)} · <When date={o.eventDate} />
                </>
              ) : (
                'To be confirmed'
              )}
            </Row>
            <Row icon="pin" label="Venue">{o.venue || 'To be confirmed'}</Row>
            <Row icon="globe" label="Location">{o.location}</Row>
            <Row icon="inbox" label="Notes">{o.notes}</Row>
          </dl>
          <div className="mt-4 border-t border-line pt-4">
            <CountsBar counts={o.counts} />
          </div>
        </section>

        <div className="space-y-4">
          <AvailabilityCard key={o.my?.availability} order={o} />
          <MyPayment order={o} />
        </div>
      </div>

      <div className="mt-6">
        <Roster people={o.roster} />
      </div>

      {isEditor && (
        <div className="mt-8">
          <FinancialReport orderId={o.id} open={o.bookingStatus === 'Completed'} />
        </div>
      )}
    </>
  )
}
import { Link, useSearchParams } from 'react-router-dom'
import AIcon from '../components/AIcon'
import { EmptyState, ErrorState, PageHeader, Skeleton, StatusPill } from '../components/ui'
import { useOrders } from '../hooks/useAdmin'
import { fmtDate } from '../utils/adminFormat'
//import { AvailPill, CountsBar, When } from './orders/OrderShared'
import { AvailPill, CountsBar, MyPayPill, When } from './orders/OrderShared'

const SCOPES = [
  ['upcoming', 'Upcoming'],
  ['past', 'Past'],
]

function OrderCard({ o, i }) {
  const unread = o.my && !o.my.readAt
  return (
    <li className="rise" style={{ animationDelay: `${Math.min(i, 8) * 40}ms` }}>
      <Link
        to={`/admin/orders/${o.id}`}
        className={`glass lift block rounded-2xl p-4 sm:p-5 ${unread ? 'ring-1 ring-brand-500/60 shadow-[0_0_30px_-12px] shadow-brand-500' : ''}`}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate text-base font-bold">{o.eventType}</p>
            <p className="text-xs text-muted">{o.bookingReference}</p>
          </div>
          <div className="flex shrink-0 flex-col items-end gap-1.5">
            {o.my ? <AvailPill value={o.my.availability} unread={unread} /> : <StatusPill status={o.bookingStatus} />}
            {o.bookingStatus === 'Completed' && o.my?.availability === 'Available' && <MyPayPill my={o.my} />}
          </div>
        </div>

        <dl className="mt-3 grid gap-x-6 gap-y-1.5 text-sm sm:grid-cols-2">
          <div className="flex items-center gap-2">
            <AIcon name="calendar" className="h-4 w-4 text-muted" />
            <dd>
              {fmtDate(o.eventDate)} · <When date={o.eventDate} />
            </dd>
          </div>
          <div className="flex min-w-0 items-center gap-2">
            <AIcon name="pin" className="h-4 w-4 shrink-0 text-muted" />
            <dd className="truncate">{[o.venue, o.location].filter(Boolean).join(', ') || 'Venue to be confirmed'}</dd>
          </div>
        </dl>

        <div className="mt-4">
          <CountsBar counts={o.counts} />
        </div>
      </Link>
    </li>
  )
}

export default function AdminOrdersPage() {
  const [params, setParams] = useSearchParams()
  const scope = params.get('scope') === 'past' ? 'past' : 'upcoming'
  const { data, isPending, isError, isPlaceholderData, refetch } = useOrders(scope)
  const items = data ?? []

  return (
    <>
      <PageHeader title="Order" subtitle="Approved events. Tell the team if you will be there and see who else is." />

      <div role="tablist" aria-label="Orders" className="glass mb-4 inline-flex rounded-full p-1">
        {SCOPES.map(([key, label]) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={scope === key}
            onClick={() => setParams(key === 'upcoming' ? {} : { scope: key }, { replace: true })}
            className={`cursor-pointer rounded-full px-5 py-2 text-sm font-medium transition ${
              scope === key ? 'bg-brand-500 text-ink shadow-[0_0_20px_-6px] shadow-brand-500' : 'text-muted hover:text-fg'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {isPending ? (
        <div className="grid gap-3 lg:grid-cols-2">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-44" />
          ))}
        </div>
      ) : isError ? (
        <ErrorState message="We couldn't load the orders." onRetry={refetch} />
      ) : items.length === 0 ? (
        <EmptyState
          icon="clipboard"
          title={scope === 'upcoming' ? 'No upcoming events' : 'No past events'}
          text={scope === 'upcoming' ? 'When a booking is approved it shows up here for the whole team.' : 'Events that are over are kept here.'}
        />
      ) : (
        <ul className={`grid gap-3 lg:grid-cols-2 ${isPlaceholderData ? 'opacity-60 transition-opacity' : 'transition-opacity'}`}>
          {items.map((o, i) => (
            <OrderCard key={o.id} o={o} i={i} />
          ))}
        </ul>
      )}
    </>
  )
}
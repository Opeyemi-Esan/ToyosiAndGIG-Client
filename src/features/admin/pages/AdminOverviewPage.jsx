import { Link } from 'react-router-dom'
import { useAuth } from '../../auth/hooks/useAuth'
import { useOverview } from '../hooks/useAdmin'
import AIcon from '../components/AIcon'
import { RevenueChart, Sparkline, StatusDonut } from '../components/Charts'
import { EmptyState, ErrorState, PageHeader, Skeleton, StatusPill, useCountUp } from '../components/ui'
import { daysUntil, fmtDate, money, moneyShort, timeAgo } from '../utils/adminFormat'

function greeting() {
  const h = new Date().getHours()
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'
}

function StatCard({ icon, label, value, format = (n) => Math.round(n).toLocaleString('en-NG'), sub, spark, to, delay = 0, tone = 'text-accent' }) {
  const shown = useCountUp(value)
  const Tag = to ? Link : 'div'
  return (
    <Tag
      {...(to ? { to } : {})}
      className="glass lift rise relative block overflow-hidden rounded-2xl p-4 sm:p-5"
      style={{ animationDelay: `${delay}ms` }}
    >
      <span aria-hidden="true" className="pointer-events-none absolute -right-8 -top-8 h-28 w-28 rounded-full bg-brand-500/15 blur-2xl" />
      <div className="flex items-center justify-between">
        <p className="min-w-0 truncate text-xs font-medium text-muted sm:text-sm">{label}</p>
        <span className="grid h-9 w-9 place-items-center rounded-xl bg-brand-500/15 text-accent">
          <AIcon name={icon} className="h-[18px] w-[18px]" />
        </span>
      </div>
      <p className="mt-3 truncate text-xl font-bold tracking-tight tabular-nums min-[400px]:text-2xl sm:text-3xl">{format(shown)}</p>
      {sub && <p className="mt-1 truncate text-xs text-muted">{sub}</p>}
      {spark && <Sparkline values={spark} className={`mt-3 hidden sm:block ${tone}`} />}
    </Tag>
  )
}

function Panel({ title, action, children, className = '', delay = 0 }) {
  return (
    <section className={`glass rise rounded-2xl p-5 ${className}`} style={{ animationDelay: `${delay}ms` }}>
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="font-semibold">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  )
}

const ViewAll = ({ to, children = 'View all' }) => (
  <Link to={to} className="inline-flex items-center gap-1 text-sm font-medium text-accent hover:underline">
    {children} <AIcon name="right" className="h-4 w-4" />
  </Link>
)

function OverviewSkeleton() {
  return (
    <div className="space-y-4" aria-busy="true" aria-label="Loading overview">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-40" />
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        <Skeleton className="h-80 lg:col-span-2" />
        <Skeleton className="h-80" />
      </div>
      <Skeleton className="h-72" />
    </div>
  )
}

export default function AdminOverviewPage() {
  const { user } = useAuth()
  const { data, isPending, isError, refetch } = useOverview()

  const first = user?.firstName || user?.fullName?.split(' ')[0] || ''
  const today = new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date())

  if (isPending) {
    return (
      <>
        <PageHeader title={`${greeting()}${first ? `, ${first}` : ''}`} subtitle={today} />
        <OverviewSkeleton />
      </>
    )
  }
  if (isError) {
    return (
      <>
        <PageHeader title="Overview" />
        <ErrorState message="We couldn't load the overview." onRetry={refetch} />
      </>
    )
  }

  const d = data
  const pending = d.statusCounts?.Pending ?? 0
  const nextEvent = d.upcomingList?.[0]
  const revenueSeries = d.monthly.map((m) => m.revenue)
  const bookingSeries = d.monthly.map((m) => m.bookings)

  return (
    <>
      <PageHeader title={`${greeting()}${first ? `, ${first}` : ''}`} subtitle={`${today}. Here is how the business is doing.`}>
        <Link
          to="/admin/bookings?status=Pending"
          className="inline-flex items-center gap-2 rounded-xl bg-brand-500 px-4 py-2.5 text-sm font-semibold text-ink shadow-[0_6px_20px_-8px] shadow-brand-500/70 transition hover:bg-brand-400"
        >
          <AIcon name="calendar" className="h-4 w-4" /> Review pending
          {pending > 0 && <span className="rounded-full bg-ink/15 px-2 text-xs">{pending}</span>}
        </Link>
      </PageHeader>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatCard
          icon="trend"
          label="Revenue this month"
          value={d.revenueThisMonth}
          format={money}
          sub={`${money(d.totalRevenue)} all time`}
          spark={revenueSeries}
          delay={0}
        />
        <StatCard
          icon="calendar"
          label="Total bookings"
          value={d.totalBookings}
          sub={`${d.awaitingPayment} awaiting payment`}
          spark={bookingSeries}
          to="/admin/bookings"
          delay={60}
        />
        <StatCard
          icon="clock"
          label="Pending approval"
          value={pending}
          sub={pending ? 'Needs your decision' : 'All caught up'}
          to="/admin/bookings?status=Pending"
          delay={120}
        />
        <StatCard
          icon="pin"
          label="Upcoming events"
          value={d.upcomingEvents}
          sub={nextEvent ? `Next: ${nextEvent.eventType}, ${fmtDate(nextEvent.eventDate)}` : 'Nothing scheduled'}
          to="/admin/bookings?status=Approved"
          delay={180}
        />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Panel title="Revenue, last 6 months" className="lg:col-span-2" delay={240}>
          <RevenueChart data={d.monthly} />
        </Panel>
        <Panel title="Bookings by status" delay={300} className="flex flex-col" action={<ViewAll to="/admin/bookings" />}>
          <div className="grid flex-1 place-items-center">
            <StatusDonut counts={d.statusCounts} />
          </div>
        </Panel>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Panel title="Upcoming events" delay={360} action={<ViewAll to="/admin/bookings?status=Approved" />}>
          {d.upcomingList.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted">No approved events coming up.</p>
          ) : (
            <ul className="space-y-3">
              {d.upcomingList.map((b) => {
                const days = daysUntil(b.eventDate)
                const date = new Date(b.eventDate)
                return (
                  <li key={b.id}>
                    <Link to={`/admin/bookings?q=${encodeURIComponent(b.bookingReference)}`} className="flex items-center gap-3 rounded-xl p-2 transition hover:bg-fg/5">
                      <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-brand-500/15 text-center leading-none text-accent">
                        <span>
                          <span className="block text-lg font-bold">{date.getDate()}</span>
                          <span className="block text-[10px] font-semibold uppercase">{date.toLocaleString('en-GB', { month: 'short' })}</span>
                        </span>
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold">{b.eventType}</span>
                        <span className="block truncate text-xs text-muted">{[b.venue, b.city].filter(Boolean).join(', ') || b.customerName}</span>
                      </span>
                      <span className="shrink-0 text-xs font-medium text-muted">{days === 0 ? 'Today' : days === 1 ? 'Tomorrow' : `in ${days} d`}</span>
                    </Link>
                  </li>
                )
              })}
            </ul>
          )}
        </Panel>

        <Panel title="Recent bookings" className="lg:col-span-2" delay={420} action={<ViewAll to="/admin/bookings" />}>
          {d.recentBookings.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted">No bookings yet.</p>
          ) : (
            <ul className="divide-y divide-line">
              {d.recentBookings.map((b) => (
                <li key={b.id}>
                  <Link to={`/admin/bookings?q=${encodeURIComponent(b.bookingReference)}`} className="flex items-center gap-3 py-3 transition hover:bg-fg/[0.03]">
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold">{b.customerName}</span>
                      <span className="block truncate text-xs text-muted">
                        {b.eventType} · {fmtDate(b.eventDate)} · {timeAgo(b.createdAt)}
                      </span>
                    </span>
                    <span className="hidden shrink-0 text-sm font-medium tabular-nums sm:block">{b.isPaid ? moneyShort(b.bookingAmount) : ''}</span>
                    <StatusPill status={b.status} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Panel title="Latest messages" className="lg:col-span-2" delay={480} action={<ViewAll to="/admin/messages" />}>
          {d.recentMessages.length === 0 ? (
            <EmptyState icon="inbox" title="No messages yet" text="Messages from your contact page will show up here." />
          ) : (
            <ul className="divide-y divide-line">
              {d.recentMessages.map((m) => (
                <li key={m.id}>
                  <Link to="/admin/messages" className="flex items-start gap-3 py-3 transition hover:bg-fg/[0.03]">
                    <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${m.isRead ? 'bg-transparent' : 'bg-brand-400 shadow-[0_0_8px] shadow-brand-400'}`} />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-baseline justify-between gap-3">
                        <span className={`truncate text-sm ${m.isRead ? 'font-medium' : 'font-bold'}`}>{m.name}</span>
                        <span className="shrink-0 text-xs text-muted">{timeAgo(m.createdAt)}</span>
                      </span>
                      <span className="block truncate text-xs font-medium">{m.subject}</span>
                      <span className="mt-0.5 line-clamp-1 text-xs text-muted">{m.message}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel title="At a glance" delay={540}>
          <dl className="grid gap-2">
            {[
              { icon: 'mail', label: 'Unread messages', value: d.unreadMessages, to: '/admin/messages' },
              { icon: 'users', label: 'Active team members', value: d.activeEmployees, to: '/admin/team' },
              { icon: 'globe', label: 'Customer accounts', value: d.totalCustomers },
            ].map((r) => {
              const Row = r.to ? Link : 'div'
              return (
                <Row key={r.label} {...(r.to ? { to: r.to } : {})} className="flex items-center gap-3 rounded-xl border border-line p-3 transition hover:bg-fg/5">
                  <span className="grid h-9 w-9 place-items-center rounded-lg bg-brand-500/15 text-accent">
                    <AIcon name={r.icon} className="h-[18px] w-[18px]" />
                  </span>
                  <dt className="flex-1 text-sm text-muted">{r.label}</dt>
                  <dd className="text-lg font-bold tabular-nums">{r.value}</dd>
                </Row>
              )
            })}
          </dl>
        </Panel>
      </div>
    </>
  )
}
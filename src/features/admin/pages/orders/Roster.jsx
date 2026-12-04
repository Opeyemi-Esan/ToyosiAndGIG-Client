import { UserAvatar } from '../../components/ui'
import { timeAgo } from '../../utils/adminFormat'

const GROUPS = [
  { key: 'yes', title: 'Available', color: '#22c55e', test: (p) => p.availability === 'Available' },
  { key: 'no', title: 'Not available', color: '#ef4444', test: (p) => p.availability === 'NotAvailable' },
  { key: 'seen', title: 'Read, no answer yet', color: '#e0a93b', test: (p) => p.availability === 'Pending' && p.readAt },
  { key: 'unseen', title: 'Not read yet', color: '#94a3b8', test: (p) => p.availability === 'Pending' && !p.readAt },
]

function Person({ p, group }) {
  return (
    <li className="flex items-start gap-3 py-3">
      <UserAvatar name={p.name} src={p.profilePictureUrl} className="h-9 w-9 text-xs" />
      <div className="min-w-0 flex-1">
        <p className="flex flex-wrap items-center gap-x-2 text-sm font-semibold">
          <span className="truncate">{p.name}</span>
          {p.isMe && <span className="rounded-full bg-brand-500/20 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-accent">You</span>}
        </p>
        <p className="truncate text-xs text-muted">
          {[p.position, p.respondedAt ? `Answered ${timeAgo(p.respondedAt)}` : p.readAt ? `Read ${timeAgo(p.readAt)}` : 'Has not opened it'].filter(Boolean).join(' · ')}
        </p>
        {group.key === 'no' && p.reason && (
          <p className="mt-1.5 rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-700 dark:text-red-300">{p.reason}</p>
        )}
      </div>
    </li>
  )
}

// Everyone on the order, grouped by where they stand, so replacements can be found quickly
export default function Roster({ people }) {
  return (
    <section aria-labelledby="roster-title" className="space-y-3">
      <h2 id="roster-title" className="text-base font-bold">Who is available</h2>
      {people.length === 0 ? (
        <p className="glass rounded-2xl p-5 text-sm text-muted">No team members were on the list when this booking was approved.</p>
      ) : (
        <div className="grid gap-3 lg:grid-cols-2">
          {GROUPS.map((g) => {
            const list = people.filter(g.test)
            return (
              <div key={g.key} className="glass rounded-2xl p-4 sm:p-5">
                <h3 className="flex items-center justify-between text-sm font-semibold">
                  <span className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full" style={{ background: g.color, boxShadow: `0 0 10px ${g.color}` }} />
                    {g.title}
                  </span>
                  <span className="rounded-full bg-fg/10 px-2 py-0.5 text-xs">{list.length}</span>
                </h3>
                {list.length === 0 ? (
                  <p className="mt-3 text-sm text-muted">Nobody here.</p>
                ) : (
                  <ul className="mt-1 divide-y divide-line">
                    {list.map((p) => (
                      <Person key={p.recipientId} p={p} group={g} />
                    ))}
                  </ul>
                )}
              </div>
            )
          })}
        </div>
      )}
    </section>
  )
}
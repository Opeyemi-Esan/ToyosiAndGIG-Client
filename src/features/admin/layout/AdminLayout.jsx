import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../../auth/hooks/useAuth'
import ThemeToggle from '../../../shared/components/ThemeToggle'
import { SITE } from '../../../shared/constants/site'
import logo from '../../../assets/images/logo.png'
import AIcon from '../components/AIcon'
import { UserAvatar } from '../components/ui'
import { useOrderUnread, useRole, useUnreadCount } from '../hooks/useAdmin'

const NAV = [
  { to: '/admin', label: 'Overview', icon: 'grid', end: true, phone: true },
  { to: '/admin/bookings', label: 'Bookings', icon: 'calendar', phone: true },
  { to: '/admin/orders', label: 'Order', icon: 'clipboard', badge: 'orders', phone: true },
  { to: '/admin/payments', label: 'Payments', icon: 'card' },
  { to: '/admin/media', label: 'Media', icon: 'music' },
  { to: '/admin/messages', label: 'Messages', icon: 'mail', badge: 'messages', phone: true },
  { to: '/admin/team', label: 'Team', icon: 'users' },
]

const TITLES = { '/admin': 'Overview', '/admin/bookings': 'Bookings', '/admin/orders': 'Order', '/admin/payments': 'Payments', '/admin/media': 'Media', '/admin/messages': 'Messages', '/admin/team': 'Team', '/admin/profile': 'My profile' }

const STORAGE_KEY = 'tg.admin.sidebar'
const readCollapsed = () => {
  try {
    return localStorage.getItem(STORAGE_KEY) === '1'
  } catch {
    return false
  }
}

function useIsDesktop() {
  const query = '(min-width: 1024px)'
  const [matches, setMatches] = useState(() => window.matchMedia(query).matches)
  useEffect(() => {
    const mq = window.matchMedia(query)
    const onChange = () => setMatches(mq.matches)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])
  return matches
}

function Badge({ count, className = '' }) {
  if (!count) return null
  return (
    <span className={`grid min-w-5 place-items-center rounded-full bg-brand-500 px-1.5 text-[11px] font-bold leading-5 text-ink ${className}`}>
      {count > 99 ? '99+' : count}
    </span>
  )
}

// One sidebar, used both on desktop (collapsible) and inside the phone drawer
function SidebarContent({ collapsed, onNavigate, onToggle, onClose, badges }) {
  const { user, logout } = useAuth()
  const { label } = useRole()
  const navigate = useNavigate()
  const onLogout = () => logout.mutate(undefined, { onSettled: () => navigate('/', { replace: true }) })

  return (
    <div className="relative flex h-full flex-col">
      {/* Phone drawer only: the top-bar button is hidden behind the drawer, so it gets its own close button */}
      {onClose && (
        <button
          type="button"
          onClick={onClose}
          aria-label="Close menu"
          className="absolute right-0 top-1.5 grid h-9 w-9 cursor-pointer place-items-center rounded-full border border-line hover:bg-fg/5"
        >
          <AIcon name="x" className="h-4 w-4" />
        </button>
      )}
      <Link
        to="/"
        onClick={onNavigate}
        aria-label={`${SITE.name} website`}
        className={`flex items-center gap-3 rounded-2xl p-2 ${collapsed ? 'justify-center' : ''}`}
      >
        <img src={logo} alt="" width="40" height="40" className="h-10 w-10 shrink-0 rounded-full ring-2 ring-brand-500/40" />
        {!collapsed && (
          <span className={`min-w-0 ${onClose ? "pr-10" : ""}`}>
            <span className="block truncate font-bold leading-tight">{SITE.name}</span>
            <span className="block text-[11px] font-semibold uppercase tracking-[0.18em] text-accent">Admin</span>
          </span>
        )}
      </Link>

      <nav aria-label="Admin" className="mt-6 flex-1 space-y-1 overflow-y-auto">
        {NAV.map((n) => (
          <NavLink
            key={n.to}
            to={n.to}
            end={n.end}
            onClick={onNavigate}
            title={collapsed ? n.label : undefined}
            className={({ isActive }) =>
              `group relative flex items-center gap-3 rounded-xl px-3.5 py-3 text-sm font-medium transition ${collapsed ? 'justify-center' : ''} ${
                isActive
                  ? 'bg-brand-500/15 text-accent shadow-[0_0_30px_-10px] shadow-brand-500'
                  : 'text-muted hover:bg-fg/5 hover:text-fg'
              }`
            }
          >
            {({ isActive }) => (
              <>
                <span
                  aria-hidden="true"
                  className={`absolute left-0 top-1/2 h-6 w-1 -translate-y-1/2 rounded-r-full bg-brand-400 transition-opacity ${isActive ? 'opacity-100' : 'opacity-0'}`}
                />
                <span className="relative">
                  <AIcon name={n.icon} />
                  {n.badge && collapsed && badges[n.badge] > 0 && <span className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full bg-brand-400 ring-2 ring-surface" />}
                </span>
                <span className={collapsed ? 'sr-only' : ''}>{n.label}</span>
                {n.badge && !collapsed && <Badge count={badges[n.badge]} className="ml-auto" />}
              </>
            )}
          </NavLink>
        ))}
      </nav>

      <div className="space-y-2 border-t border-line pt-4">
        {/* Your picture and name open your profile */}
        <NavLink
          to="/admin/profile"
          onClick={onNavigate}
          title={collapsed ? 'My profile' : undefined}
          aria-label={`My profile, ${user?.fullName ?? ''}`.trim()}
          className={({ isActive }) =>
            `flex items-center gap-3 rounded-2xl p-2 transition hover:bg-fg/5 ${collapsed ? 'justify-center' : ''} ${isActive ? 'bg-brand-500/15' : ''}`
          }
        >
          <UserAvatar name={user?.fullName} src={user?.profilePictureUrl} />
          {!collapsed && (
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold">{user?.fullName}</p>
              <p className="text-xs text-muted">{label}</p>
            </div>
          )}
          {!collapsed && <AIcon name="right" className="h-4 w-4 shrink-0 text-muted" />}
        </NavLink>

        <Link
          to="/"
          onClick={onNavigate}
          title={collapsed ? 'View website' : undefined}
          className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm text-muted transition hover:bg-fg/5 hover:text-fg ${collapsed ? 'justify-center' : ''}`}
        >
          <AIcon name="globe" />
          <span className={collapsed ? 'sr-only' : ''}>View website</span>
        </Link>

        <button
          type="button"
          onClick={onLogout}
          disabled={logout.isPending}
          title={collapsed ? 'Log out' : undefined}
          className={`flex w-full cursor-pointer items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm text-muted transition hover:bg-red-500/10 hover:text-red-600 disabled:opacity-60 dark:hover:text-red-400 ${collapsed ? 'justify-center' : ''}`}
        >
          <AIcon name="logout" />
          <span className={collapsed ? 'sr-only' : ''}>Log out</span>
        </button>

        {onToggle && (
          <button
            type="button"
            onClick={onToggle}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-pressed={collapsed}
            className={`flex w-full cursor-pointer items-center gap-3 rounded-xl border border-line px-3.5 py-2.5 text-sm text-muted transition hover:bg-fg/5 hover:text-fg ${collapsed ? 'justify-center' : ''}`}
          >
            <AIcon name={collapsed ? 'right' : 'left'} />
            <span className={collapsed ? 'sr-only' : ''}>Collapse</span>
          </button>
        )}
      </div>
    </div>
  )
}

export default function AdminLayout() {
  const isDesktop = useIsDesktop()
  const { pathname } = useLocation()
  const [open, setOpen] = useState(false)
  const [collapsed, setCollapsed] = useState(readCollapsed)
  const unread = useUnreadCount().data ?? 0
  const orderUnread = useOrderUnread().data ?? 0
  const badges = { messages: unread, orders: orderUnread }

  const toggleCollapsed = () =>
    setCollapsed((c) => {
      try {
        localStorage.setItem(STORAGE_KEY, c ? '0' : '1')
      } catch {
        /* storage blocked: the setting simply isn't remembered */
      }
      return !c
    })

  useEffect(() => {
    setOpen(false)
  }, [pathname])
  useEffect(() => {
    if (isDesktop) setOpen(false)
  }, [isDesktop])

  useEffect(() => {
    if (!open) return undefined
    const onKey = (e) => e.key === 'Escape' && setOpen(false)
    window.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = prev
    }
  }, [open])

  // Back to the top when moving between sections
  useEffect(() => {
    window.scrollTo({ top: 0 })
  }, [pathname])

  // "/admin/orders/12" still reads "Order"
  const title =
    Object.entries(TITLES)
      .filter(([path]) => pathname === path || (path !== '/admin' && pathname.startsWith(`${path}/`)))
      .map(([, name]) => name)
      .pop() ?? 'Admin'

  return (
    <div
      className="min-h-dvh transition-[grid-template-columns] duration-300 ease-out motion-reduce:transition-none lg:grid lg:grid-cols-[var(--sb)_1fr]"
      style={{ '--sb': collapsed ? '5.25rem' : '16.5rem' }}
    >
      <div className="admin-aurora" aria-hidden="true" />

      {/* Desktop sidebar */}
      <aside className="glass sticky top-0 hidden h-dvh border-y-0 border-l-0 p-3 lg:block">
        <SidebarContent collapsed={collapsed} onToggle={toggleCollapsed} badges={badges} />
      </aside>

      {/* Phone drawer */}
      <div
        onClick={() => setOpen(false)}
        aria-hidden="true"
        className={`fixed inset-0 z-40 bg-black/60 backdrop-blur-sm transition-opacity duration-300 motion-reduce:transition-none lg:hidden ${
          open ? 'opacity-100' : 'pointer-events-none opacity-0'
        }`}
      />
      <aside
        id="admin-drawer"
        inert={!open}
        aria-label="Admin menu"
        className={`glass-strong fixed inset-y-0 left-0 z-50 w-72 max-w-[85vw] rounded-r-3xl p-4 transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0.24,1)] motion-reduce:transition-none lg:hidden ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <SidebarContent collapsed={false} onNavigate={() => setOpen(false)} onClose={() => setOpen(false)} badges={badges} />
      </aside>

      <div className="min-w-0">
        {/* Top bar */}
        <header className="glass sticky top-0 z-30 flex h-16 items-center gap-3 border-x-0 border-t-0 px-4 sm:px-6 lg:px-8">
          <button
            type="button"
            onClick={() => setOpen((o) => !o)}
            aria-expanded={open}
            aria-controls="admin-drawer"
            aria-label={open ? 'Close menu' : 'Open menu'}
            className="grid h-10 w-10 cursor-pointer place-items-center rounded-full border border-line lg:hidden"
          >
            <AIcon name={open ? 'x' : 'menu'} />
          </button>

          <p className="min-w-0 truncate text-base font-bold sm:text-lg">{title}</p>

          <div className="ml-auto flex items-center gap-2">
            <Link
              to="/"
              className="hidden items-center gap-2 rounded-full border border-line px-4 py-2 text-sm font-medium transition hover:bg-fg/5 sm:inline-flex"
            >
              <AIcon name="globe" className="h-4 w-4" /> View website
            </Link>
            <Link
              to="/admin/messages"
              aria-label={unread ? `${unread} unread messages` : 'Messages'}
              className="relative grid h-10 w-10 place-items-center rounded-full border border-line transition hover:bg-fg/5"
            >
              <AIcon name="bell" />
              {unread > 0 && (
                <span className="absolute right-1.5 top-1.5 grid h-2.5 w-2.5">
                  <span className="ping-soft absolute inset-0 rounded-full bg-brand-400" />
                  <span className="relative h-2.5 w-2.5 rounded-full bg-brand-400" />
                </span>
              )}
            </Link>
            <ThemeToggle />
          </div>
        </header>

        <main id="main" className="min-w-0 px-4 pb-28 pt-6 sm:px-6 lg:px-8 lg:pb-10 lg:pt-8">
          <Outlet />
        </main>
      </div>

      {/* Phone bottom bar: the busiest sections one tap away, the rest under More */}
      <nav
        aria-label="Admin quick links"
        className="glass-strong fixed inset-x-3 bottom-3 z-30 flex rounded-2xl p-1.5 pb-[max(0.375rem,env(safe-area-inset-bottom))] lg:hidden"
      >
        {NAV.filter((n) => n.phone).map((n) => (
          <NavLink
            key={n.to}
            to={n.to}
            end={n.end}
            className={({ isActive }) =>
              `relative flex flex-1 flex-col items-center gap-0.5 rounded-xl px-1 py-2 text-[11px] font-medium transition ${
                isActive ? 'bg-brand-500/15 text-accent shadow-[0_0_24px_-8px] shadow-brand-500' : 'text-muted'
              }`
            }
          >
            <span className="relative">
              <AIcon name={n.icon} />
              {n.badge && badges[n.badge] > 0 && <span className="absolute -right-1.5 -top-1 h-2.5 w-2.5 rounded-full bg-brand-400 ring-2 ring-surface" />}
            </span>
            {n.label}
          </NavLink>
        ))}
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-controls="admin-drawer"
          aria-expanded={open}
          className="flex flex-1 cursor-pointer flex-col items-center gap-0.5 rounded-xl px-1 py-2 text-[11px] font-medium text-muted"
        >
          <AIcon name="more" />
          More
        </button>
      </nav>
    </div>
  )
}
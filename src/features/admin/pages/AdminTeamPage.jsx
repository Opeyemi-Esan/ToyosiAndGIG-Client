import { useMemo, useState } from 'react'
import { useAuth } from '../../auth/hooks/useAuth'
import {
  useCreateEmployee,
  useDeleteEmployee,
  useEmployee,
  useEmployees,
  useRole,
  useRoles,
  useSetSuspended,
  useUpdateEmployee,
} from '../hooks/useAdmin'
import Input from '../../../shared/components/Input'
import FormError from '../../../shared/components/FormError'
import AIcon from '../components/AIcon'
import Sheet from '../components/Sheet'
import { ABtn, EmptyState, ErrorState, PageHeader, Skeleton, UserAvatar } from '../components/ui'
import { fmtDate } from '../utils/adminFormat'

const FILTERS = [
  ['all', 'All'],
  ['active', 'Active'],
  ['suspended', 'Suspended'],
]

function StatePill({ e }) {
  const [text, cls] = e.isSuspended
    ? ['Suspended', 'bg-red-500/15 text-red-600 dark:text-red-400']
    : !e.emailConfirmed
      ? ['Email not confirmed', 'bg-amber-500/15 text-amber-700 dark:text-amber-300']
      : ['Active', 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400']
  return <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${cls}`}>{text}</span>
}

const Row = ({ label, children }) => (
  <div className="flex justify-between gap-4 py-2.5 text-sm">
    <dt className="shrink-0 text-muted">{label}</dt>
    <dd className="min-w-0 break-words text-right font-medium">{children || <span className="text-muted">-</span>}</dd>
  </div>
)

// ---- Employee details, edit, suspend, delete ---------------------------------------------------------------
function EmployeeSheet({ userId, onClose }) {
  const { user: me } = useAuth()
  const { isEditor, isOwner } = useRole()
  const { data: e, isPending, isError } = useEmployee(userId)
  const update = useUpdateEmployee()
  const suspend = useSetSuspended()
  const remove = useDeleteEmployee()
  const roles = useRoles(isOwner)
  const roleOptions = (roles.data ?? ['Member', 'Manager']).filter((r) => r === 'Member' || r === 'Manager')

  const [mode, setMode] = useState(null) // null | 'edit' | 'delete'
  const [form, setForm] = useState({})
  const [password, setPassword] = useState('')
  const [errors, setErrors] = useState({})

  if (isPending) return <Skeleton className="h-64" />
  if (isError || !e) return <ErrorState message="We couldn't load this team member." />

  const isMe = e.userId === me?.id
  const set = (name) => (ev) => {
    setForm((p) => ({ ...p, [name]: ev.target.value }))
    if (errors[name]) setErrors((p) => ({ ...p, [name]: '' }))
  }
  const error = update.error?.message || suspend.error?.message || remove.error?.message

   // Only the Owner changes roles, never their own and never another Owner's
  const canChangeRole = isOwner && !isMe && e.role !== 'Owner'

  function startEdit() {
    setForm({
      firstName: e.firstName,
      lastName: e.lastName,
      phoneNumber: e.phoneNumber,
      position: e.position,
      department: e.department,
      role: e.role,
      currentPassword: '',
    })
    setErrors({})
    update.reset()
    setMode('edit')
  }

  function saveEdit(ev) {
    ev.preventDefault()
    const found = {}
    ;[
      ['firstName', 'First name'],
      ['lastName', 'Last name'],
      ['phoneNumber', 'Phone number'],
    ].forEach(([k, label]) => {
      if (!String(form[k] ?? '').trim()) found[k] = `${label} is required`
    })
    // setErrors(found)
    // if (Object.keys(found).length) return
    // update.mutate({ email: e.email, ...form }, { onSuccess: () => setMode(null) })
    if (!form.currentPassword) found.currentPassword = 'Enter your password to confirm'
    setErrors(found)
    if (Object.keys(found).length) return
    // The role is only sent when it really changed
    const role = canChangeRole && form.role !== e.role ? form.role : undefined
    update.mutate({ email: e.email, ...form, role }, { onSuccess: () => setMode(null) })
  }

  if (mode === 'edit') {
    return (
      <form onSubmit={saveEdit} noValidate className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Input required label="First name" value={form.firstName} error={errors.firstName} onChange={set('firstName')} />
          <Input required label="Last name" value={form.lastName} error={errors.lastName} onChange={set('lastName')} />
        </div>
        <Input required label="Phone number" type="tel" value={form.phoneNumber} error={errors.phoneNumber} onChange={set('phoneNumber')} />
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="Position" value={form.position ?? ''} onChange={set('position')} />
          <Input label="Department" value={form.department ?? ''} onChange={set('department')} />
        </div>
                {canChangeRole && (
          <div>
            <label htmlFor="edit-role" className="mb-1 block text-sm font-medium">
              Role
            </label>
            <select
              id="edit-role"
              value={form.role ?? ''}
              onChange={set('role')}
              className="w-full cursor-pointer rounded-lg border border-line bg-surface px-3 py-2.5 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/30"
            >
              {roleOptions.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
            {form.role !== e.role && (
              <p className="mt-1 text-sm text-muted">{e.firstName} will have to sign in again for the new role to apply.</p>
            )}
          </div>
        )}
        <Input
          required
          label="Your password"
          type="password"
          autoComplete="current-password"
          hint="Enter your own password to confirm this change."
          value={form.currentPassword ?? ''}
          error={errors.currentPassword}
          onChange={set('currentPassword')}
        />
        <FormError message={update.error?.message} />
        <div className="flex gap-2">
          <ABtn className="flex-1" onClick={() => setMode(null)} disabled={update.isPending}>
            Cancel
          </ABtn>
          <ABtn type="submit" tone="primary" className="flex-1" loading={update.isPending}>
            Save changes
          </ABtn>
        </div>
      </form>
    )
  }

  return (
    <>
      <div className="flex items-center gap-4">
        <UserAvatar name={e.fullName} src={e.profilePictureUrl} className="h-16 w-16 text-xl" />
        <div className="min-w-0">
          <p className="truncate text-lg font-bold">{e.fullName}</p>
          <p className="truncate text-sm text-muted">{[e.position, e.department].filter(Boolean).join(' · ') || e.role}</p>
          <div className="mt-2">
            <StatePill e={e} />
          </div>
        </div>
      </div>

      {error && (
        <p role="alert" className="mt-4 rounded-xl bg-red-500/10 p-3 text-sm text-red-700 dark:text-red-300">
          {error}
        </p>
      )}

      <h3 className="mt-6 text-xs font-semibold uppercase tracking-wider text-muted">Contact</h3>
      <dl className="divide-y divide-line">
        <Row label="Email">
          <a href={`mailto:${e.email}`} className="break-all text-accent hover:underline">
            {e.email}
          </a>
        </Row>
        <Row label="Phone">{e.phoneNumber}</Row>
        <Row label="Alternative phone">{e.alternativePhoneNumber}</Row>
        <Row label="Address">{e.residentialAddress}</Row>
      </dl>

      <h3 className="mt-6 text-xs font-semibold uppercase tracking-wider text-muted">Work</h3>
      <dl className="divide-y divide-line">
        <Row label="Employee code">
          <span className="font-mono text-xs">{e.employeeCode}</span>
        </Row>
        <Row label="Role">{e.role}</Row>
        <Row label="Position">{e.position}</Row>
        <Row label="Department">{e.department}</Row>
        <Row label="Employed on">{fmtDate(e.dateOfEmployment)}</Row>
      </dl>

      {isOwner && (
        <>
          <h3 className="mt-6 text-xs font-semibold uppercase tracking-wider text-muted">Bank details</h3>
          <dl className="divide-y divide-line">
            <Row label="Bank">{e.bankName}</Row>
            <Row label="Account number">
              <span className="font-mono">{e.accountNumber}</span>
            </Row>
          </dl>
        </>
      )}

      {isEditor && (
        <div className="mt-8 space-y-3 border-t border-line pt-5">
          {mode === 'delete' ? (
            <form
              className="space-y-3"
              onSubmit={(ev) => {
                ev.preventDefault()
                remove.mutate({ email: e.email, password }, { onSuccess: onClose })
              }}
            >
              <p className="rounded-xl bg-red-500/10 p-3 text-sm text-red-700 dark:text-red-300">
                This deletes {e.fullName}&apos;s account and they will no longer be able to sign in. Enter your password to confirm.
              </p>
              <input
                type="password"
                aria-label="Your password"
                autoComplete="current-password"
                value={password}
                onChange={(ev) => setPassword(ev.target.value)}
                className="w-full rounded-xl border border-line bg-surface px-3 py-2.5 text-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/30"
              />
              <div className="flex gap-2">
                <ABtn className="flex-1" onClick={() => setMode(null)} disabled={remove.isPending}>
                  Cancel
                </ABtn>
                <ABtn type="submit" tone="danger" className="flex-1" loading={remove.isPending} disabled={!password}>
                  Delete account
                </ABtn>
              </div>
            </form>
          ) : (
            <div className="flex flex-wrap gap-2">
              <ABtn icon="pencil" className="flex-1" onClick={startEdit}>
                Edit details
              </ABtn>
              {isOwner && !isMe && (
                <>
                  <ABtn
                    tone={e.isSuspended ? 'success' : 'dangerOutline'}
                    icon={e.isSuspended ? 'check' : 'ban'}
                    className="flex-1"
                    loading={suspend.isPending}
                    onClick={() => suspend.mutate({ userId: e.userId, suspend: !e.isSuspended })}
                  >
                    {e.isSuspended ? 'Reinstate' : 'Suspend'}
                  </ABtn>
                  <ABtn tone="dangerOutline" icon="trash" onClick={() => setMode('delete')}>
                    Delete
                  </ABtn>
                </>
              )}
            </div>
          )}
        </div>
      )}
    </>
  )
}

// ---- Add employee (Owner only) -----------------------------------------------------------------------------------
const REQUIRED = {
  firstName: 'First name',
  lastName: 'Last name',
  email: 'Email',
  phoneNumber: 'Phone number',
  alternativePhoneNumber: 'Alternative phone number',
  residentialAddress: 'Residential address',
  bankName: 'Bank name',
  accountNumber: 'Account number',
  role: 'Role',
  duty: 'Duty',
  department: 'Department',
  dateOfEmployment: 'Date of employment',
}

const emptyForm = () => ({
  firstName: '',
  lastName: '',
  email: '',
  phoneNumber: '',
  alternativePhoneNumber: '',
  residentialAddress: '',
  bankName: '',
  accountNumber: '',
  role: '',
  duty: '',
  department: '',
  dateOfEmployment: new Date().toISOString().slice(0, 10),
})

function CreateForm({ create, onDone }) {
  const roles = useRoles(true)
  const [form, setForm] = useState(emptyForm)
  const [errors, setErrors] = useState({})

  // Employees are Members or Managers; the API may also list Customer, which makes no sense here
  const roleOptions = (roles.data ?? ['Member', 'Manager']).filter((r) => r === 'Member' || r === 'Manager')

  const set = (name) => (ev) => {
    setForm((p) => ({ ...p, [name]: ev.target.value }))
    if (errors[name]) setErrors((p) => ({ ...p, [name]: '' }))
  }

  function submit(ev) {
    ev.preventDefault()
    const found = {}
    for (const [k, label] of Object.entries(REQUIRED)) if (!String(form[k]).trim()) found[k] = `${label} is required`
    if (!found.accountNumber && !/^\d{10}$/.test(form.accountNumber.trim())) found.accountNumber = 'Account number must be 10 digits'
    setErrors(found)
    const first = Object.keys(found)[0]
    if (first) {
      document.getElementById(`emp-${first}`)?.focus()
      return
    }
    create.mutate(
      { ...form, email: form.email.trim(), accountNumber: form.accountNumber.trim(), dateOfEmployment: new Date(form.dateOfEmployment).toISOString() },
      { onSuccess: onDone },
    )
  }

  const f = (name, label, extra = {}) => (
    <Input required label={label} id={`emp-${name}`} value={form[name]} error={errors[name]} onChange={set(name)} {...extra} />
  )

  return (
    <form id="create-employee" onSubmit={submit} noValidate className="space-y-4">
      <h3 className="text-xs font-semibold uppercase tracking-wider text-muted">Personal</h3>
      <div className="grid gap-4 sm:grid-cols-2">
        {f('firstName', 'First name', { autoComplete: 'off' })}
        {f('lastName', 'Last name', { autoComplete: 'off' })}
      </div>
      {f('email', 'Email', { type: 'email', autoComplete: 'off' })}
      <div className="grid gap-4 sm:grid-cols-2">
        {f('phoneNumber', 'Phone number', { type: 'tel' })}
        {f('alternativePhoneNumber', 'Alternative phone', { type: 'tel' })}
      </div>
      {f('residentialAddress', 'Residential address')}

      <h3 className="pt-2 text-xs font-semibold uppercase tracking-wider text-muted">Work</h3>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="emp-role" className="mb-1 block text-sm font-medium">
            Role <span className="text-red-500">*</span>
          </label>
          <select
            id="emp-role"
            value={form.role}
            onChange={set('role')}
            aria-invalid={errors.role ? true : undefined}
            className="w-full cursor-pointer rounded-lg border border-line bg-surface px-3 py-2.5 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/30 aria-[invalid=true]:border-red-500"
          >
            <option value="">Choose a role</option>
            {roleOptions.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
          {errors.role && (
            <p role="alert" className="mt-1 text-sm text-red-600 dark:text-red-400">
              {errors.role}
            </p>
          )}
        </div>
        {f('dateOfEmployment', 'Date of employment', { type: 'date' })}
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        {f('duty', 'Duty (position)', { placeholder: 'Drummer, vocalist…' })}
        {f('department', 'Department')}
      </div>

      <h3 className="pt-2 text-xs font-semibold uppercase tracking-wider text-muted">Bank details</h3>
      <div className="grid gap-4 sm:grid-cols-2">
        {f('bankName', 'Bank name')}
        {f('accountNumber', 'Account number', { inputMode: 'numeric', maxLength: 10 })}
      </div>

      {/* <h3 className="pt-2 text-xs font-semibold uppercase tracking-wider text-muted">Sign-in</h3>
      <div className="relative">
        {f('password', 'Temporary password', { type: showPass ? 'text' : 'password', autoComplete: 'new-password', hint: 'At least 8 characters. They get a code by email to confirm their address.' })}
        <button
          type="button"
          onClick={() => setShowPass((s) => !s)}
          className="absolute right-3 top-8 cursor-pointer text-xs font-semibold text-accent"
        >
          {showPass ? 'Hide' : 'Show'}
        </button>
      </div> */}

      <h3 className="pt-2 text-xs font-semibold uppercase tracking-wider text-muted">Sign-in</h3>
      <p className="rounded-xl border border-line bg-bg p-3 text-sm text-muted">
        A temporary password is created automatically and sent to the employee by email and SMS, together with a code to confirm their email address.
      </p>

      <FormError message={create.error?.message} />
    </form>
  )
}

export default function AdminTeamPage() {
  const { isOwner } = useRole()
  const { data, isPending, isError, refetch } = useEmployees()
  const create = useCreateEmployee()
  const [filter, setFilter] = useState('all')
  const [search, setSearch] = useState('')
  const [openId, setOpenId] = useState(null)
  const [adding, setAdding] = useState(false)
  const [notice, setNotice] = useState('')

  const list = useMemo(() => {
    const s = search.trim().toLowerCase()
    return (data ?? []).filter((e) => {
      if (filter === 'active' && (e.isSuspended || !e.isActive)) return false
      if (filter === 'suspended' && !e.isSuspended) return false
      if (!s) return true
      return [e.fullName, e.email, e.position, e.department, e.employeeCode].some((v) => String(v ?? '').toLowerCase().includes(s))
    })
  }, [data, filter, search])

  return (
    <>
      <PageHeader title="Team" subtitle={data ? `${data.length} ${data.length === 1 ? 'member' : 'members'}` : 'Your Gang in Groove.'}>
        {isOwner && (
          <ABtn tone="primary" icon="plus" onClick={() => setAdding(true)}>
            Add employee
          </ABtn>
        )}
      </PageHeader>

      {notice && (
        <p role="status" className="mb-4 flex items-start justify-between gap-3 rounded-xl bg-emerald-500/10 p-3 text-sm text-emerald-700 dark:text-emerald-300">
          <span>{notice}</span>
          <button type="button" onClick={() => setNotice('')} aria-label="Dismiss" className="cursor-pointer">
            <AIcon name="x" className="h-4 w-4" />
          </button>
        </p>
      )}

      <div className="glass flex flex-col gap-3 rounded-2xl p-3 sm:p-4 lg:flex-row lg:items-center">
        <div className="relative flex-1">
          <AIcon name="search" className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            maxLength={100}
            placeholder="Search name, email, position or code"
            aria-label="Search team"
            className="w-full rounded-xl border border-line bg-surface py-2.5 pl-10 pr-3 text-sm placeholder:text-muted/70 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/30"
          />
        </div>
        <div className="flex gap-2">
          {FILTERS.map(([key, label]) => (
            <button
              key={key}
              type="button"
              aria-pressed={filter === key}
              onClick={() => setFilter(key)}
              className={`cursor-pointer rounded-full border px-4 py-1.5 text-sm font-medium transition ${
                filter === key ? 'border-brand-500 bg-brand-500/15 text-accent shadow-[0_0_20px_-8px] shadow-brand-500' : 'border-line text-muted hover:bg-fg/5'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-4">
        {isPending ? (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <Skeleton key={i} className="h-36" />
            ))}
          </div>
        ) : isError ? (
          <ErrorState message="We couldn't load the team." onRetry={refetch} />
        ) : list.length === 0 ? (
          <EmptyState icon="users" title={data.length ? 'No one matches' : 'No team members yet'} text={data.length ? 'Try a different search or filter.' : 'Add your first employee to get started.'}>
            {!data.length && isOwner && (
              <ABtn tone="primary" icon="plus" onClick={() => setAdding(true)}>
                Add employee
              </ABtn>
            )}
          </EmptyState>
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {list.map((e, i) => (
              <li key={e.userId} className="rise" style={{ animationDelay: `${Math.min(i, 8) * 40}ms` }}>
                <button type="button" onClick={() => setOpenId(e.userId)} className="glass lift w-full cursor-pointer rounded-2xl p-5 text-left">
                  <span className="flex items-center gap-4">
                    <UserAvatar name={e.fullName} src={e.profilePictureUrl} className="h-14 w-14 text-lg" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold">{e.fullName}</span>
                      <span className="block truncate text-sm text-muted">{e.position || e.role}</span>
                      <span className="block truncate text-xs text-muted">{e.department}</span>
                    </span>
                  </span>
                  <span className="mt-4 flex items-center justify-between gap-3">
                    <StatePill e={e} />
                    <span className="rounded-full border border-line px-2.5 py-1 text-xs font-medium text-muted">{e.role}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <Sheet open={Boolean(openId)} onClose={() => setOpenId(null)} title="Team member" subtitle="Details and actions">
        {openId && <EmployeeSheet key={openId} userId={openId} onClose={() => setOpenId(null)} />}
      </Sheet>

      <Sheet
        open={adding}
        onClose={() => {
          if (!create.isPending) setAdding(false)
        }}
        title="Add employee"
        subtitle="They will get a code by email to confirm their address"
        width="md:max-w-xl"
        footer={
          <ABtn type="submit" form="create-employee" tone="primary" className="w-full" loading={create.isPending}>
            Create employee
          </ABtn>
        }
      >
        {adding && (
          <CreateForm
            create={create}
            onDone={() => {
              setAdding(false)
              setNotice('Employee created. A confirmation code has been emailed to them.')
            }}
          />
        )}
      </Sheet>
    </>
  )
}
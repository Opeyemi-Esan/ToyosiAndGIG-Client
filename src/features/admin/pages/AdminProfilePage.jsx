import { useEffect, useMemo, useRef, useState } from 'react'
import FormError from '../../../shared/components/FormError'
import Input from '../../../shared/components/Input'
import PasswordChecklist from '../../../shared/components/PasswordChecklist'
import { meetsPasswordPolicy } from '../../../shared/utils/passwordPolicy'
import AIcon from '../components/AIcon'
import Sheet from '../components/Sheet'
import { ABtn, ErrorState, PageHeader, Skeleton, UserAvatar } from '../components/ui'
import { useAdminProfile, useRole, useSaveProfile } from '../hooks/useAdmin'

const MAX_PICTURE = 5 * 1024 * 1024
const PICTURE_TYPES = ['image/jpeg', 'image/png', 'image/webp']

const FIELDS = [
  ['firstName', 'First name'],
  ['lastName', 'Last name'],
  ['phoneNumber', 'Phone number'],
  ['alternativePhoneNumber', 'Alternative phone number'],
  ['residentialAddress', 'Residential address'],
  ['bankName', 'Bank name'],
  ['accountNumber', 'Account number'],
]

const pick = (p) => Object.fromEntries(FIELDS.map(([k]) => [k, p?.[k] ?? '']))

function Section({ title, hint, children }) {
  return (
    <section className="glass rounded-2xl p-5">
      <h2 className="font-semibold">{title}</h2>
      {hint && <p className="mt-0.5 text-sm text-muted">{hint}</p>}
      <div className="mt-4 space-y-4">{children}</div>
    </section>
  )
}

function PasswordInput({ label, value, onChange, error, hint, id, autoComplete, autoFocus }) {
  const [show, setShow] = useState(false)
  return (
    <div className="relative">
      <Input
        id={id}
        label={label}
        type={show ? 'text' : 'password'}
        value={value}
        onChange={onChange}
        error={error}
        hint={hint}
        autoComplete={autoComplete}
        autoFocus={autoFocus}
        className="[&_input]:pr-16"
      />
      <button
        type="button"
        onClick={() => setShow((s) => !s)}
        aria-label={show ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`}
        className="absolute right-3 top-8 cursor-pointer text-xs font-semibold text-accent"
      >
        {show ? 'Hide' : 'Show'}
      </button>
    </div>
  )
}

function ProfileForm({ profile }) {
  const { label: roleLabel } = useRole()
  const save = useSaveProfile()

  const [form, setForm] = useState(() => pick(profile))
  const [errors, setErrors] = useState({})
  const [picture, setPicture] = useState(null)
  const [pictureError, setPictureError] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [currentPassword, setCurrentPassword] = useState('')
  const [currentError, setCurrentError] = useState('')
  const [done, setDone] = useState(false)
  const fileRef = useRef(null)

  // A preview of the chosen picture, released when it changes or the page closes
  const preview = useMemo(() => (picture ? URL.createObjectURL(picture) : null), [picture])
  useEffect(() => {
    return () => {
      if (preview) URL.revokeObjectURL(preview)
    }
  }, [preview])

  const baseline = useMemo(() => pick(profile), [profile])
  const changedFields = FIELDS.filter(([k]) => String(form[k]).trim() !== String(baseline[k]).trim()).map(([k]) => k)
  const dirty = changedFields.length > 0 || Boolean(picture) || newPassword !== '' || confirmPassword !== ''

  const set = (name) => (ev) => {
    setForm((p) => ({ ...p, [name]: ev.target.value }))
    if (errors[name]) setErrors((p) => ({ ...p, [name]: '' }))
    setDone(false)
  }

  function choosePicture(ev) {
    const file = ev.target.files?.[0]
    ev.target.value = '' // lets the same file be picked again after Discard
    if (!file) return
    if (!PICTURE_TYPES.includes(file.type)) return setPictureError('Choose a JPG, PNG or WebP image.')
    if (file.size > MAX_PICTURE) return setPictureError('The image must be under 5 MB.')
    setPictureError('')
    setPicture(file)
    setDone(false)
  }

  function discard() {
    setForm(pick(profile))
    setErrors({})
    setPicture(null)
    setPictureError('')
    setNewPassword('')
    setConfirmPassword('')
    save.reset()
  }

  function review(ev) {
    ev.preventDefault()
    const found = {}
    for (const [k, label] of FIELDS) if (!String(form[k]).trim()) found[k] = `${label} is required`
    if (!found.accountNumber && !/^\d{10}$/.test(form.accountNumber.trim())) found.accountNumber = 'Account number must be 10 digits'
    if (newPassword || confirmPassword) {
      // if (newPassword.length < 8) found.newPassword = 'Password must be at least 8 characters'
      if (!meetsPasswordPolicy(newPassword)) found.newPassword = 'Your new password does not meet all the rules yet'
      else if (newPassword !== confirmPassword) found.confirmPassword = 'The passwords do not match'
    }
    setErrors(found)
    const first = Object.keys(found)[0]
    if (first) {
      document.getElementById(`pf-${first}`)?.focus()
      return
    }
    save.reset()
    setCurrentPassword('')
    setCurrentError('')
    setConfirmOpen(true)
  }

  function confirm(ev) {
    ev.preventDefault()
    if (!currentPassword) {
      setCurrentError('Enter your current password')
      return
    }
    if (newPassword && newPassword === currentPassword) {
      setCurrentError('Your new password must be different from the current one')
      return
    }
    setCurrentError('')
    const fields = Object.fromEntries(changedFields.map((k) => [k, form[k].trim()]))
    save.mutate(
      { fields, picture, currentPassword, newPassword: newPassword || undefined },
      {
        onSuccess: () => {
          setConfirmOpen(false)
          setCurrentPassword('')
          setPicture(null)
          setNewPassword('')
          setConfirmPassword('')
          setDone(true)
        },
      },
    )
  }

  const shownPicture = preview ?? profile.profilePictureUrl
  const fullName = `${form.firstName} ${form.lastName}`.trim()
  const f = (name, label, extra = {}) => <Input required label={label} id={`pf-${name}`} value={form[name]} error={errors[name]} onChange={set(name)} {...extra} />

  return (
    <>
      <form onSubmit={review} noValidate className="space-y-4 pb-24">
        {done && (
          <p role="status" className="flex items-center gap-2 rounded-xl bg-emerald-500/10 p-3 text-sm font-medium text-emerald-700 dark:text-emerald-300">
            <AIcon name="check" className="h-4 w-4" /> Your profile was updated.
          </p>
        )}

        {/* Identity */}
        <section className="glass rise flex flex-col items-center gap-4 rounded-2xl p-5 text-center sm:flex-row sm:text-left">
          <div className="relative shrink-0">
            <UserAvatar name={fullName} src={shownPicture} className="h-24 w-24 text-3xl" />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              aria-label="Change profile picture"
              className="absolute -bottom-1 -right-1 grid h-9 w-9 cursor-pointer place-items-center rounded-full bg-brand-500 text-ink shadow-lg ring-2 ring-surface transition hover:bg-brand-400"
            >
              <AIcon name="pencil" className="h-4 w-4" />
            </button>
            <input ref={fileRef} type="file" accept={PICTURE_TYPES.join(',')} onChange={choosePicture} className="sr-only" tabIndex={-1} aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-xl font-bold">{fullName || 'Your name'}</p>
            <p className="mt-0.5 text-sm text-muted">{roleLabel}</p>
            <p className="mt-2 flex items-center justify-center gap-1.5 text-sm sm:justify-start">
              <AIcon name="lock" className="h-3.5 w-3.5 shrink-0 text-muted" />
              <span className="min-w-0 [overflow-wrap:anywhere]">{profile.email}</span>
            </p>
            <p className="text-xs text-muted">Your email can't be changed.</p>
            {picture && (
              <p className="mt-2 text-xs text-accent">
                New picture ready: {picture.name}. It is saved when you confirm.
              </p>
            )}
            {pictureError && (
              <p role="alert" className="mt-2 text-sm text-red-600 dark:text-red-400">
                {pictureError}
              </p>
            )}
          </div>
        </section>

        <Section title="Personal">
          <div className="grid gap-4 sm:grid-cols-2">
            {f('firstName', 'First name', { autoComplete: 'given-name' })}
            {f('lastName', 'Last name', { autoComplete: 'family-name' })}
          </div>
          <Input label="Email" id="pf-email" value={profile.email ?? ''} readOnly disabled hint="Your email is your sign-in and can't be changed here." />
        </Section>

        <Section title="Contact">
          <div className="grid gap-4 sm:grid-cols-2">
            {f('phoneNumber', 'Phone number', { type: 'tel', autoComplete: 'tel' })}
            {f('alternativePhoneNumber', 'Alternative phone', { type: 'tel' })}
          </div>
          {f('residentialAddress', 'Residential address', { autoComplete: 'street-address' })}
        </Section>

        <Section title="Bank details" hint="Where your event payments are sent.">
          <div className="grid gap-4 sm:grid-cols-2">
            {f('bankName', 'Bank name')}
            {f('accountNumber', 'Account number', { inputMode: 'numeric', maxLength: 10 })}
          </div>
        </Section>

        <Section title="Password" hint="Leave these empty to keep your current password.">
          <div className="grid gap-4 sm:grid-cols-2">
            <PasswordInput
              id="pf-newPassword"
              label="New password"
              value={newPassword}
              onChange={(e) => {
                setNewPassword(e.target.value)
                setErrors((p) => ({ ...p, newPassword: '' }))
                setDone(false)
              }}
              error={errors.newPassword}
              autoComplete="new-password"
            />
            <PasswordInput
              id="pf-confirmPassword"
              label="Confirm new password"
              value={confirmPassword}
              onChange={(e) => {
                setConfirmPassword(e.target.value)
                setErrors((p) => ({ ...p, confirmPassword: '' }))
              }}
              error={errors.confirmPassword}
              autoComplete="new-password"
            />
          </div>
          {newPassword && <PasswordChecklist password={newPassword} className="mt-4" />}
        </Section>

        {/* Save bar: sticks above the phone bottom bar */}
        <div className="glass-strong fixed inset-x-3 bottom-24 z-20 flex items-center justify-between gap-3 rounded-2xl p-3 sm:inset-x-6 lg:bottom-6 lg:left-[calc(var(--sb)+2rem)] lg:right-8">
          <p className="min-w-0 truncate pl-1 text-sm text-muted">{dirty ? 'You have unsaved changes.' : 'No changes yet.'}</p>
          <div className="flex shrink-0 gap-2">
            <ABtn tone="ghost" onClick={discard} disabled={!dirty}>
              Discard
            </ABtn>
            <ABtn tone="primary" type="submit" icon="check" disabled={!dirty}>
              Save changes
            </ABtn>
          </div>
        </div>
      </form>

      <Sheet
        open={confirmOpen}
        onClose={() => !save.isPending && setConfirmOpen(false)}
        title="Confirm it's you"
        subtitle="Enter your current password to save these changes"
        footer={
          <div className="flex justify-end gap-2">
            <ABtn tone="ghost" onClick={() => setConfirmOpen(false)} disabled={save.isPending}>
              Cancel
            </ABtn>
            <ABtn tone="primary" type="submit" form="confirm-profile" loading={save.isPending}>
              Confirm and save
            </ABtn>
          </div>
        }
      >
        <form id="confirm-profile" onSubmit={confirm} noValidate className="space-y-4">
          <ul className="space-y-1 rounded-xl border border-line p-3 text-sm">
            {changedFields.map((k) => (
              <li key={k} className="flex items-center gap-2">
                <AIcon name="check" className="h-3.5 w-3.5 text-accent" />
                {FIELDS.find(([key]) => key === k)[1]} updated
              </li>
            ))}
            {picture && (
              <li className="flex items-center gap-2">
                <AIcon name="check" className="h-3.5 w-3.5 text-accent" /> New profile picture
              </li>
            )}
            {newPassword && (
              <li className="flex items-center gap-2">
                <AIcon name="check" className="h-3.5 w-3.5 text-accent" /> New password
              </li>
            )}
          </ul>
          <PasswordInput
            id="pf-currentPassword"
            label="Current password"
            value={currentPassword}
            onChange={(e) => {
              setCurrentPassword(e.target.value)
              setCurrentError('')
            }}
            error={currentError}
            autoComplete="current-password"
            autoFocus
          />
          <FormError message={save.error?.message} />
        </form>
      </Sheet>
    </>
  )
}

export default function AdminProfilePage() {
  const { data, isPending, isError, refetch } = useAdminProfile()

  return (
    <>
      <PageHeader title="My profile" subtitle="Update your details, picture and password. We ask for your password before saving." />
      {isPending ? (
        <div className="space-y-4" aria-busy="true" aria-label="Loading your profile">
          <Skeleton className="h-36" />
          <Skeleton className="h-48" />
          <Skeleton className="h-48" />
        </div>
      ) : isError ? (
        <ErrorState message="We couldn't load your profile." onRetry={refetch} />
      ) : (
        <ProfileForm profile={data} />
      )}
    </>
  )
}
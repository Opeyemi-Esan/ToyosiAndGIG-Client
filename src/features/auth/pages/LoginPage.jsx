import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import FormError from '../../../shared/components/FormError'
import { safeRedirect } from '../../../shared/utils/validation'
import Input from '../../../shared/components/Input'
import Button from '../../../shared/components/Button'

export default function LoginPage() {
  const { isAuthenticated, login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  //const redirectTo = safeRedirect(location.state?.from)
  const redirectTo = location.state?.from ? safeRedirect(location.state.from) : '/dashboard'
  // Set after a password reset: the backend's message, and the email they used
  const notice = location.state?.notice

  const [values, setValues] = useState({ email: location.state?.email ?? '', password: '' })

  if (isAuthenticated) return <Navigate to={redirectTo} replace />

  const set = (name) => (e) => setValues((p) => ({ ...p, [name]: e.target.value }))

  function onSubmit(e) {
    e.preventDefault()
    login.mutate(values, { onSuccess: () => navigate(redirectTo, { replace: true }) })
  }

  return (
    <>
      <h1 className="text-2xl font-bold">Welcome back</h1>
      <p className="mt-1 text-sm text-muted">Sign in to see your bookings and manage your profile.</p>

      {notice && (
        <p role="status" className="mt-4 rounded-xl bg-emerald-500/10 p-3 text-sm text-emerald-700 dark:text-emerald-300">
          {notice}
        </p>
      )}

      <form onSubmit={onSubmit} noValidate className="mt-6 space-y-4">
        <Input label="Email" type="email" autoComplete="email" maxLength={254} value={values.email} onChange={set('email')} />
        <Input label="Password" type="password" autoComplete="current-password" maxLength={128} value={values.password} onChange={set('password')} />
        <div className="text-right">
          <Link to="/forgot-password" state={{ email: values.email }} className="text-sm font-semibold text-accent hover:underline">
            Forgot password?
          </Link>
        </div>
        <FormError message={login.error?.message} />
        {/confirm/i.test(login.error?.message ?? '') && (
          <p className="text-center text-sm">
            <Link to="/confirm-email" state={{ email: values.email }} className="font-semibold text-accent hover:underline">
              Enter your confirmation code
            </Link>
          </p>
        )}
        <Button type="submit" className="w-full cursor-pointer" loading={login.isPending}>
          Sign in
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-muted">
        New here?{' '}
        <Link to="/register" className="font-semibold text-accent hover:underline">
          Create an account
        </Link>
      </p>
    </>
  )
}
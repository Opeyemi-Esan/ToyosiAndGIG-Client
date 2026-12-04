import { useEffect, useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useMutation } from '@tanstack/react-query'
import { useAuth } from '../hooks/useAuth'
import * as authApi from '../api/authApi'
import FormError from '../../../shared/components/FormError'
import Input from '../../../shared/components/Input'
import Button from '../../../shared/components/Button'
import PasswordChecklist from '../../../shared/components/PasswordChecklist'
import { meetsPasswordPolicy } from '../../../shared/utils/passwordPolicy'

const RESEND_SECONDS = 60
const looksLikeEmail = (v) => /^\S+@\S+\.\S+$/.test(v.trim())

// Step 1: enter your email and get a code. Step 2: enter the code and choose a new password.
export default function ForgotPasswordPage() {
  const { isAuthenticated } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  const [step, setStep] = useState('email') // 'email' | 'reset'
  const [email, setEmail] = useState(location.state?.email ?? '')
  const [otp, setOtp] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [errors, setErrors] = useState({})
  const [info, setInfo] = useState('')
  const [wait, setWait] = useState(0) // seconds until "Send a new code" works again

  const sendCode = useMutation({ mutationFn: authApi.forgotPassword })
  const reset = useMutation({ mutationFn: authApi.resetPassword })

  useEffect(() => {
    if (wait <= 0) return undefined
    const t = setTimeout(() => setWait((w) => w - 1), 1000)
    return () => clearTimeout(t)
  }, [wait])

  if (isAuthenticated) return <Navigate to="/dashboard" replace />

  function requestCode(e) {
    e?.preventDefault()
    if (!looksLikeEmail(email)) {
      setErrors({ email: 'Enter a valid email address' })
      return
    }
    setErrors({})
    sendCode.mutate(email.trim(), {
      onSuccess: (message) => {
        setInfo(message || 'A reset code has been sent to your email.')
        setStep('reset')
        setWait(RESEND_SECONDS)
      },
    })
  }

  function resendCode() {
    if (wait > 0 || sendCode.isPending) return
    sendCode.mutate(email.trim(), {
      onSuccess: (message) => {
        setInfo(message || 'A reset code has been sent to your email.')
        setWait(RESEND_SECONDS)
      },
    })
  }

  function submitReset(e) {
    e.preventDefault()
    const found = {}
    if (!/^\d{6}$/.test(otp.trim())) found.otp = 'Enter the 6-digit code from your email'
    if (!meetsPasswordPolicy(password)) found.password = 'Your password does not meet all the rules yet'
    else if (password !== confirm) found.confirm = 'Passwords do not match'
    setErrors(found)
    if (Object.keys(found).length) return

    reset.mutate(
      { email: email.trim(), otp: otp.trim(), newPassword: password },
      { onSuccess: (message) => navigate('/login', { replace: true, state: { notice: message, email: email.trim() } }) },
    )
  }

  if (step === 'email') {
    return (
      <>
        <h1 className="text-2xl font-bold">Forgot your password?</h1>
        <p className="mt-1 text-sm text-muted">Enter the email you signed up with and we will send you a code to choose a new one.</p>

        <form onSubmit={requestCode} noValidate className="mt-6 space-y-4">
          <Input
            label="Email"
            type="email"
            autoComplete="email"
            maxLength={254}
            value={email}
            error={errors.email}
            onChange={(e) => {
              setEmail(e.target.value)
              setErrors({})
            }}
          />
          <FormError message={sendCode.error?.message} />
          <Button type="submit" className="w-full cursor-pointer" loading={sendCode.isPending}>
            Send reset code
          </Button>
        </form>

        <p className="mt-6 text-center text-sm text-muted">
          Remembered it?{' '}
          <Link to="/login" className="font-semibold text-accent hover:underline">
            Back to sign in
          </Link>
        </p>
      </>
    )
  }

  return (
    <>
      <h1 className="text-2xl font-bold">Choose a new password</h1>
      {info && (
        <p role="status" className="mt-2 rounded-xl bg-emerald-500/10 p-3 text-sm text-emerald-700 dark:text-emerald-300">
          {info}
        </p>
      )}
      <p className="mt-2 text-sm text-muted [overflow-wrap:anywhere]">
        Code sent to <span className="font-medium text-fg">{email.trim()}</span>. It expires in 10 minutes.
      </p>

      <form onSubmit={submitReset} noValidate className="mt-6 space-y-4">
        <Input
          label="6-digit code"
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={6}
          value={otp}
          error={errors.otp}
          onChange={(e) => {
            setOtp(e.target.value.replace(/\D/g, ''))
            setErrors((p) => ({ ...p, otp: '' }))
          }}
        />
        <Input
          label="New password"
          type={showPassword ? 'text' : 'password'}
          autoComplete="new-password"
          maxLength={128}
          value={password}
          error={errors.password}
          onChange={(e) => {
            setPassword(e.target.value)
            setErrors((p) => ({ ...p, password: '' }))
          }}
        />
        <PasswordChecklist password={password} />
        <Input
          label="Confirm new password"
          type={showPassword ? 'text' : 'password'}
          autoComplete="new-password"
          maxLength={128}
          value={confirm}
          error={errors.confirm}
          onChange={(e) => {
            setConfirm(e.target.value)
            setErrors((p) => ({ ...p, confirm: '' }))
          }}
        />
        <label className="flex cursor-pointer items-center gap-2 text-sm text-muted">
          <input type="checkbox" checked={showPassword} onChange={(e) => setShowPassword(e.target.checked)} className="h-4 w-4 accent-brand-500" />
          Show passwords
        </label>

        <FormError message={reset.error?.message || sendCode.error?.message} />
        <Button type="submit" className="w-full cursor-pointer" loading={reset.isPending}>
          Change password
        </Button>
      </form>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3 text-sm">
        <button
          type="button"
          onClick={resendCode}
          disabled={wait > 0 || sendCode.isPending}
          className="cursor-pointer font-semibold text-accent hover:underline disabled:cursor-not-allowed disabled:text-muted disabled:no-underline"
        >
          {wait > 0 ? `Send a new code in ${wait}s` : 'Send a new code'}
        </button>
        <button
          type="button"
          onClick={() => {
            setStep('email')
            setOtp('')
            setErrors({})
            reset.reset()
          }}
          className="cursor-pointer text-muted hover:text-fg hover:underline"
        >
          Use a different email
        </button>
      </div>
    </>
  )
}
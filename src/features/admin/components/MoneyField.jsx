import { useState } from 'react'
import { moneyExact } from '../utils/adminFormat'
import { ABtn } from './ui'

// Digits and one dot, two decimals at most
export const cleanAmount = (v) => {
  const t = String(v).replace(/[^\d.]/g, '')
  const [a, ...rest] = t.split('.')
  return rest.length ? `${a}.${rest.join('').slice(0, 2)}` : a
}

// '' or '.' is "nothing typed"
export const toAmount = (v) => {
  const n = Number(v)
  return v !== '' && v !== '.' && Number.isFinite(n) ? n : NaN
}

const inputCls =
  'w-full rounded-xl border border-line bg-surface py-2.5 pl-7 pr-3 text-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/30 disabled:opacity-50 aria-[invalid=true]:border-red-500'

// A text box for naira amounts, with the ₦ sign inside
export function MoneyInput({ id, label, value, onChange, disabled, placeholder, invalid, autoFocus }) {
  return (
    <div className="relative min-w-0 flex-1">
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <span aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted">
        ₦
      </span>
      <input
        id={id}
        inputMode="decimal"
        autoComplete="off"
        autoFocus={autoFocus}
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(cleanAmount(e.target.value))}
        placeholder={placeholder}
        aria-invalid={invalid ? true : undefined}
        className={inputCls}
      />
    </div>
  )
}

// Type an amount, press the button, confirm. Used for every staff payment and every disbursement,
// so they all behave the same way.
//   question(amountText) -> the sentence shown on the confirm step
//   onConfirm(amount, reset) -> start the save; call reset() when it worked
export function AmountEntry({ id, label, placeholder, disabled, button = 'Mark paid', confirmLabel = 'Confirm paid', question, pending, onConfirm }) {
  const [amount, setAmount] = useState('')
  const [confirm, setConfirm] = useState(false)
  const [error, setError] = useState('')

  const reset = () => {
    setConfirm(false)
    setAmount('')
  }

  function ask() {
    const n = toAmount(amount)
    if (!Number.isFinite(n) || n <= 0) {
      setError('Enter the amount that was paid')
      return
    }
    setError('')
    setConfirm(true)
  }

  if (confirm) {
    return (
      <div className="rounded-xl border border-brand-500/40 bg-brand-500/10 p-3">
        <p className="text-sm">{question(moneyExact(toAmount(amount)))}</p>
        <div className="mt-3 flex gap-2">
          <ABtn className="flex-1" onClick={() => setConfirm(false)} disabled={pending}>
            Cancel
          </ABtn>
          <ABtn tone="success" icon="check" className="flex-1" loading={pending} onClick={() => onConfirm(toAmount(amount), reset)}>
            {confirmLabel}
          </ABtn>
        </div>
      </div>
    )
  }

  return (
    <div>
      <div className="flex gap-2">
        <MoneyInput
          id={id}
          label={label}
          value={amount}
          disabled={disabled}
          placeholder={placeholder}
          invalid={Boolean(error)}
          onChange={(v) => {
            setAmount(v)
            setError('')
          }}
        />
        <ABtn tone="primary" disabled={disabled} onClick={ask}>
          {button}
        </ABtn>
      </div>
      {error && (
        <p role="alert" className="mt-1 text-sm text-red-600 dark:text-red-400">
          {error}
        </p>
      )}
    </div>
  )
}
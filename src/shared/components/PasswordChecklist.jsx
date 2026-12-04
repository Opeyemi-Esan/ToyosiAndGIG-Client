import { checkPassword } from '../utils/passwordPolicy'
import { CheckIcon } from './Icons'

// Lists the password rules. Each one turns green with a tick as soon as the password meets it.
export default function PasswordChecklist({ password = '', className = '' }) {
  const rules = checkPassword(password)
  const metCount = rules.filter((r) => r.met).length

  return (
    <div className={className}>
      <p className="text-xs font-medium text-muted">Your password must have:</p>
      <ul className="mt-1.5 space-y-1">
        {rules.map((r) => (
          <li
            key={r.id}
            className={`flex items-center gap-2 text-sm transition-colors duration-200 ${r.met ? 'font-medium text-emerald-600 dark:text-emerald-400' : 'text-muted'}`}
          >
            <span
              aria-hidden="true"
              className={`grid h-4 w-4 shrink-0 place-items-center rounded-full border transition-colors duration-200 ${
                r.met ? 'border-emerald-500 bg-emerald-500 text-white' : 'border-line'
              }`}
            >
              {r.met && <CheckIcon className="h-3 w-3" strokeWidth={3} />}
            </span>
            <span>
              {r.label}
              <span className="sr-only">{r.met ? ' (done)' : ' (not yet)'}</span>
            </span>
          </li>
        ))}
      </ul>
      <p className="sr-only" role="status">
        {metCount} of {rules.length} password rules met
      </p>
    </div>
  )
}
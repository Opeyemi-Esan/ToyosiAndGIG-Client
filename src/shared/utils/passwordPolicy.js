export const PASSWORD_RULES = [
  { id: 'length', label: 'At least 8 characters', test: (p) => p.length >= 8 },
  { id: 'upper', label: 'At least 1 uppercase letter (A-Z)', test: (p) => /\p{Lu}/u.test(p) },
  { id: 'lower', label: 'At least 1 lowercase letter (a-z)', test: (p) => /\p{Ll}/u.test(p) },
  { id: 'digit', label: 'At least 1 number (0-9)', test: (p) => /[0-9]/.test(p) },
  { id: 'special', label: 'At least 1 special character (! @ # $ % ...)', test: (p) => /[^\p{L}\p{Nd}]/u.test(p) },
]

export const checkPassword = (password = '') => PASSWORD_RULES.map((rule) => ({ ...rule, met: rule.test(password) }))
export const meetsPasswordPolicy = (password = '') => PASSWORD_RULES.every((rule) => rule.test(password))
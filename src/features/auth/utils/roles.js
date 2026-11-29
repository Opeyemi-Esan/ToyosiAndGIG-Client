// Role helpers. UX only: the backend authorises every request by role.
const STAFF_ROLES = ['Member', 'Manager', 'Owner']

export const isStaffUser = (user) =>
  Boolean(user) && (user.accountType === 'Employee' || (user.roles ?? []).some((r) => STAFF_ROLES.includes(r)))

export const hasRole = (user, ...roles) => (user?.roles ?? []).some((r) => roles.includes(r))
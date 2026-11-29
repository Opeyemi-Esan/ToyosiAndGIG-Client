import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { isStaffUser } from '../utils/roles'

// Keeps the two dashboards apart. Render it inside <ProtectedRoute />, so the user is already signed in.
//   allow="customer": employees are sent to /admin
//   allow="staff":    customers are sent to /dashboard
export default function RoleRoute({ allow }) {
  const { user } = useAuth()
  const staff = isStaffUser(user)

  if (allow === 'staff' && !staff) return <Navigate to="/dashboard" replace />
  if (allow === 'customer' && staff) return <Navigate to="/admin" replace />
  return <Outlet />
}
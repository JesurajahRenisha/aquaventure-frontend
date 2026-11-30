import { Navigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { HOME_BY_ROLE } from '../utils/roles'


/** Redirects to /login if not authenticated, or to the user's own portal if their role isn't allowed. */
function ProtectedRoute({ role, children }) {
  const { user } = useAuth()

  if (!user) {
    return <Navigate to="/login" replace />
  }

  const allowed = Array.isArray(role) ? role : role ? [role] : null
  if (allowed && !allowed.includes(user.role)) {
    return <Navigate to={HOME_BY_ROLE[user.role] ?? '/login'} replace />
  }

  return children
}

export default ProtectedRoute

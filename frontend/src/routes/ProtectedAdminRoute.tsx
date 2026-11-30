import { Navigate, Outlet, useLocation } from 'react-router'
import { useAdminAuth } from '../auth/useAdminAuth'

function ProtectedAdminRoute() {
  const { isAuthenticated } = useAdminAuth()
  const location = useLocation()

  if (!isAuthenticated) {
    return <Navigate to="/admin/login" replace state={{ from: location }} />
  }

  return <Outlet />
}

export default ProtectedAdminRoute

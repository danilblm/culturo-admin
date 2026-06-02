import { Navigate, Outlet } from 'react-router-dom'
import { useAuthStore } from '@/store/authStore'

export default function ProtectedRoute() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)
  const user = useAuthStore((s) => s.user)

  if (!isAuthenticated || !user) {
    return <Navigate to="/login" replace />
  }

  if (user.userType !== 'admin') {
    return <Navigate to="/unauthorized" replace />
  }

  return <Outlet />
}

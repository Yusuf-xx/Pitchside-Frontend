import { Navigate, useLocation } from 'react-router-dom'
import { getAccessToken, getRefreshToken } from '@/shared/auth/token-storage'

type ProtectedProps = {
  children: React.ReactNode
}

export function Protected({ children }: ProtectedProps) {
  const location = useLocation()
  if (!getAccessToken() && !getRefreshToken()) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />
  }
  return <>{children}</>
}

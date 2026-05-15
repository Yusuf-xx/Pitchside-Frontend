import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'

/**
 * Redirects to login when the API layer signals an expired session (after refresh fails).
 */
export function SessionExpiredBridge() {
  const navigate = useNavigate()

  useEffect(() => {
    const onExpire = () => {
      const from = window.location.pathname.startsWith('/login') ? '/' : window.location.pathname
      navigate('/login', { replace: true, state: { from, sessionExpired: true } })
    }
    window.addEventListener('pitchside:session-expired', onExpire)
    return () => window.removeEventListener('pitchside:session-expired', onExpire)
  }, [navigate])

  return null
}

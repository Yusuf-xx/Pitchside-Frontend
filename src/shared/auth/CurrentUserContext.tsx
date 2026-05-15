import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { apiGet } from '@/shared/api/http'
import { getAccessToken } from '@/shared/auth/token-storage'
import type { UserProfile } from '@/shared/types/pitchside'

type CurrentUserContextValue = {
  user: UserProfile | null
  loading: boolean
  error: unknown | null
  setUser: (u: UserProfile | null) => void
  refresh: () => Promise<void>
}

const CurrentUserContext = createContext<CurrentUserContextValue | null>(null)

export function CurrentUserProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null)
  const [loading, setLoading] = useState(() => Boolean(getAccessToken()))
  const [error, setError] = useState<unknown | null>(null)

  const refresh = useCallback(async () => {
    if (!getAccessToken()) {
      setUser(null)
      setLoading(false)
      setError(null)
      return
    }
    setLoading(true)
    try {
      const u = await apiGet<UserProfile>('/api/v1/users/me')
      setUser(u)
      setError(null)
    } catch (e) {
      setUser(null)
      setError(e)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void refresh()
  }, [refresh])

  const value = useMemo(
    () => ({ user, loading, error, setUser, refresh }),
    [user, loading, error, refresh],
  )

  return <CurrentUserContext.Provider value={value}>{children}</CurrentUserContext.Provider>
}

export function useCurrentUser(): CurrentUserContextValue {
  const ctx = useContext(CurrentUserContext)
  if (!ctx) {
    throw new Error('useCurrentUser must be used within CurrentUserProvider')
  }
  return ctx
}

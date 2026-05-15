import { useEffect, useState } from 'react'
import { apiGet } from '@/shared/api/http'
import { getAccessToken } from '@/shared/auth/token-storage'
import type { NotificationItem } from '@/shared/types/pitchside'

export function useUnreadNotifications(): number {
  const [unread, setUnread] = useState(0)

  useEffect(() => {
    if (!getAccessToken()) {
      setUnread(0)
      return
    }
    let cancelled = false
    apiGet<NotificationItem[]>('/api/v1/notifications')
      .then((items) => {
        if (!cancelled) setUnread(items.filter((n) => !n.read).length)
      })
      .catch(() => {
        if (!cancelled) setUnread(0)
      })
    return () => {
      cancelled = true
    }
  }, [])

  return unread
}

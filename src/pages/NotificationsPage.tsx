import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { PageBody, PageHeader } from '@/components/layout/PageHeader'
import { EmptyState } from '@/components/ui/SurfaceCard'
import { PitchButton } from '@/components/ui/PitchButton'
import { apiGet, apiPatch } from '@/shared/api/http'
import { toFriendlyApiMessage } from '@/shared/lib/api-errors'
import type { NotificationItem } from '@/shared/types/pitchside'

function formatTime(iso: string): string {
  try {
    return new Date(iso).toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  } catch {
    return iso
  }
}

export function NotificationsPage() {
  const navigate = useNavigate()
  const [items, setItems] = useState<NotificationItem[]>([])
  const [err, setErr] = useState<string | null>(null)

  const load = useCallback(() => {
    setErr(null)
    return apiGet<NotificationItem[]>('/api/v1/notifications')
      .then(setItems)
      .catch((e: unknown) => {
        setErr(toFriendlyApiMessage(e, 'Failed to load'))
      })
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  const markRead = async (id: string) => {
    try {
      const updated = await apiPatch<NotificationItem, Record<string, never>>(
        `/api/v1/notifications/${encodeURIComponent(id)}/read`,
        {},
      )
      setItems((prev) => prev.map((n) => (n.id === id ? updated : n)))
    } catch {
      /* ignore */
    }
  }

  const openAction = async (n: NotificationItem) => {
    if (!n.read) await markRead(n.id)
    if (n.actionPath?.startsWith('/')) {
      navigate(n.actionPath)
    }
  }

  const unread = items.filter((n) => !n.read).length

  return (
    <>
      <PageHeader title="Notifications" backTo="/" />
      <PageBody>
        {unread > 0 ? (
          <p className="font-stat text-xs font-bold tracking-wider text-gold">{unread} UNREAD</p>
        ) : null}
        {err ? <p className="text-sm text-sport-red">{err}</p> : null}
        <ul className="space-y-3">
          {items.map((n) => (
            <li
              key={n.id}
              className={`rounded-3xl p-4 ring-1 ${
                n.read
                  ? 'bg-white ring-[color:var(--border)]'
                  : 'bg-sky-tint ring-royal/30'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <p className="font-stat text-[10px] font-bold tracking-widest text-charcoal/45">{n.type}</p>
                  <p className="mt-0.5 font-semibold text-ink">{n.title}</p>
                  <p className="mt-1 text-sm leading-relaxed text-charcoal/65">{n.body}</p>
                  <p className="mt-2 font-stat text-[10px] tracking-wide text-charcoal/40">{formatTime(n.createdAt)}</p>
                </div>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                {n.actionPath ? (
                  <PitchButton type="button" variant="royal" onClick={() => void openAction(n)}>
                    Open
                  </PitchButton>
                ) : null}
                {!n.read ? (
                  <PitchButton type="button" variant="outline" onClick={() => void markRead(n.id)}>
                    Mark read
                  </PitchButton>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
        {items.length === 0 && !err ? (
          <EmptyState title="All caught up" body="You have no notifications right now." />
        ) : null}
      </PageBody>
    </>
  )
}

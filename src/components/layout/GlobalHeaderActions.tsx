import { Link } from 'react-router-dom'
import { Bell } from 'lucide-react'
import { useCurrentUser } from '@/shared/auth/CurrentUserContext'
import { getAccessToken } from '@/shared/auth/token-storage'
import { useUnreadNotifications } from '@/shared/hooks/useUnreadNotifications'
import { cn } from '@/shared/lib/cn'

function initials(name: string): string {
  const p = name.trim().split(/\s+/).filter(Boolean)
  if (p.length >= 2) return `${p[0][0]}${p[1][0]}`.toUpperCase()
  return (p[0]?.[0] ?? 'P').toUpperCase()
}

/** Notifications (all breakpoints) + profile avatar (mobile only; desktop uses sidebar). */
export function GlobalHeaderActions() {
  const authed = Boolean(getAccessToken())
  const { user } = useCurrentUser()
  const unreadNotifications = useUnreadNotifications()

  if (!authed) return null

  const displayName = user?.displayName ?? 'Player'

  const bellClass = cn(
    'pointer-events-auto relative grid h-10 w-10 place-items-center rounded-full shadow-sm backdrop-blur',
    'bg-ink/90 ring-1 ring-white/15',
    'max-lg:absolute max-lg:right-[4.75rem] max-lg:top-7 max-lg:z-40',
    'lg:fixed lg:right-8 lg:top-6 lg:z-50 lg:bg-white lg:shadow-md lg:ring-[color:var(--border)]',
  )

  return (
    <>
      <Link to="/notifications" className={bellClass} aria-label="Notifications">
        <Bell className="h-5 w-5 text-white lg:text-ink" />
        {unreadNotifications > 0 ? (
          <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-gold live-dot" />
        ) : null}
      </Link>

      <div className="pointer-events-none absolute right-5 top-7 z-40 lg:hidden">
        <Link
          to="/profile"
          className="pointer-events-auto grid h-10 w-10 place-items-center rounded-full bg-gold-gradient font-display text-ink shadow-sm ring-2 ring-white/80"
          aria-label="Profile"
        >
          {initials(displayName)}
        </Link>
      </div>
    </>
  )
}

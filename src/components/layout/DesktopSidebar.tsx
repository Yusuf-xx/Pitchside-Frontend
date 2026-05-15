import { NavLink, useLocation } from 'react-router-dom'
import { BookOpen, Home, IdCard, MapPin, Settings, Trophy, Users } from 'lucide-react'
import { cn } from '@/shared/lib/cn'
import { useCurrentUser } from '@/shared/auth/CurrentUserContext'
import { getAccessToken } from '@/shared/auth/token-storage'

const primaryNav = [
  { to: '/', icon: Home, label: 'Home', end: true as const },
  { to: '/games', icon: MapPin, label: 'Find games' },
  { to: '/card', icon: IdCard, label: 'My card' },
  { to: '/tournaments', icon: Trophy, label: 'Tournaments' },
  { to: '/book', icon: BookOpen, label: 'Book turf' },
] as const

const secondaryNav = [
  { to: '/squads', icon: Users, label: 'Squads' },
  { to: '/leaderboards', icon: Trophy, label: 'Leaderboards' },
  { to: '/settings/privacy', icon: Settings, label: 'Settings' },
] as const

function isActive(pathname: string, to: string, end?: boolean): boolean {
  if (end) return pathname === '/'
  return pathname === to || pathname.startsWith(`${to}/`)
}

function initials(name: string): string {
  const p = name.trim().split(/\s+/).filter(Boolean)
  if (p.length >= 2) return `${p[0][0]}${p[1][0]}`.toUpperCase()
  return (p[0]?.[0] ?? 'P').toUpperCase()
}

function SidebarLink({
  to,
  icon: Icon,
  label,
  end,
  active,
}: {
  to: string
  icon: typeof Home
  label: string
  end?: boolean
  active: boolean
}) {
  return (
    <NavLink
      to={to}
      end={end}
      className={cn(
        'flex items-center gap-3 rounded-xl px-3 py-2.5 font-stat text-sm font-bold tracking-wide transition-colors',
        active
          ? 'bg-white/15 text-gold ring-1 ring-white/20'
          : 'text-white/90 hover:bg-white/10 hover:text-white',
      )}
    >
      <Icon className={cn('h-[1.15rem] w-[1.15rem] shrink-0', active ? 'text-gold' : 'text-white/80')} strokeWidth={2.2} />
      {label}
    </NavLink>
  )
}

export function DesktopSidebar() {
  const { pathname } = useLocation()
  const authed = Boolean(getAccessToken())
  const { user } = useCurrentUser()
  const displayName = user?.displayName ?? 'Player'

  return (
    <aside
      className="desktop-sidebar hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-40 lg:flex lg:h-dvh lg:w-[260px] lg:flex-col lg:border-r lg:border-white/10 lg:text-white"
      aria-label="Main navigation"
    >
      <div className="relative flex h-full min-h-0 flex-col">
        <div className="pointer-events-none absolute inset-0 bg-pitch-grid opacity-20" />
        <div className="relative flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto px-5 pb-4 pt-8">
          <div className="flex items-center gap-3">
            <div className="grid h-10 w-10 place-items-center rounded-xl bg-gold-gradient font-display text-xl text-ink shadow">
              P
            </div>
            <div>
              <div className="font-display text-xl leading-none tracking-wider text-white">PITCHSIDE</div>
              <div className="font-stat text-[10px] tracking-widest text-white/55">BUILD YOUR IDENTITY</div>
            </div>
          </div>

          <nav className="flex flex-col gap-1">
            {primaryNav.map((item) => (
              <SidebarLink
                key={item.to}
                to={item.to}
                icon={item.icon}
                label={item.label}
                end={'end' in item ? item.end : undefined}
                active={isActive(pathname, item.to, 'end' in item ? item.end : undefined)}
              />
            ))}
          </nav>

          {authed ? (
            <nav className="flex flex-col gap-1 border-t border-white/10 pt-5">
              <p className="mb-1 px-3 font-stat text-[10px] font-bold tracking-[0.25em] text-white/40">MORE</p>
              {secondaryNav.map((item) => (
                <SidebarLink
                  key={item.to}
                  to={item.to}
                  icon={item.icon}
                  label={item.label}
                  active={isActive(pathname, item.to)}
                />
              ))}
            </nav>
          ) : null}
        </div>

        {authed ? (
          <div className="relative shrink-0 border-t border-white/10 px-5 py-5">
            <NavLink
              to="/profile"
              className="flex min-w-0 w-full items-center gap-3 rounded-xl bg-white/10 px-3 py-2 ring-1 ring-white/15 transition hover:bg-white/15"
            >
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-gold-gradient font-display text-ink">
                {initials(displayName)}
              </span>
              <span className="min-w-0 truncate font-stat text-xs font-bold tracking-wide text-white">
                {displayName.toUpperCase()}
              </span>
            </NavLink>
          </div>
        ) : (
          <div className="relative shrink-0 border-t border-white/10 px-5 py-5">
            <NavLink
              to="/login"
              className="flex items-center justify-center rounded-xl bg-gold-gradient px-4 py-2.5 font-stat text-sm font-bold tracking-wider text-ink"
            >
              LOG IN
            </NavLink>
          </div>
        )}
      </div>
    </aside>
  )
}

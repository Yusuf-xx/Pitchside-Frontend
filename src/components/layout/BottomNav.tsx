import { NavLink, useLocation } from 'react-router-dom'
import { motion } from 'framer-motion'
import { BookOpen, Home, IdCard, MapPin, Trophy } from 'lucide-react'
import { cn } from '@/shared/lib/cn'

const edgeTabs = [
  { to: '/', icon: Home, label: 'Home', end: true as const },
  { to: '/games', icon: MapPin, label: 'Find' },
  { to: '/tournaments', icon: Trophy, label: 'Cups' },
  { to: '/book', icon: BookOpen, label: 'Book' },
] as const

function isTabActive(pathname: string, to: string, end?: boolean): boolean {
  if (end) return pathname === '/'
  return pathname === to || pathname.startsWith(`${to}/`)
}

function NavTab({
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
    <NavLink to={to} end={end} className="flex flex-col items-center gap-0.5 py-2">
      <motion.div
        className={cn(
          'grid h-9 w-9 place-items-center rounded-xl transition-colors duration-200',
          active ? 'bg-royal/35 ring-1 ring-royal/45' : 'bg-transparent',
        )}
        whileTap={{ scale: 0.92 }}
      >
        <Icon
          className={cn('h-[1.15rem] w-[1.15rem]', active ? 'text-gold' : 'text-white/50')}
          strokeWidth={2.2}
        />
      </motion.div>
      <span
        className={cn(
          'font-stat text-[10px] tracking-widest',
          active ? 'font-bold text-gold' : 'text-white/50',
        )}
      >
        {label.toUpperCase()}
      </span>
    </NavLink>
  )
}

function CenterCardTab({ active }: { active: boolean }) {
  return (
    <div className="relative -mt-5 flex flex-col items-center">
      <motion.div
        whileHover={{ scale: 1.07, y: -3, rotate: [0, -6, 6, 0] }}
        whileTap={{ scale: 0.94, y: 0 }}
        transition={{ type: 'spring', stiffness: 380, damping: 18 }}
      >
        <NavLink
          to="/card"
          aria-label="My card"
          className={cn(
            'relative grid h-12 w-12 place-items-center overflow-hidden rounded-2xl',
            'bg-gold-gradient text-ink shadow-[0_12px_28px_-8px_rgba(255,200,61,0.75)]',
            'ring-2 ring-white/25',
            active && 'glow-gold nav-fab-glow',
          )}
        >
          <span
            className={cn(
              'pointer-events-none absolute inset-0 bg-pitch-grid opacity-25',
              active && 'opacity-40',
            )}
            aria-hidden
          />
          {active ? (
            <span className="pointer-events-none absolute inset-0 holo opacity-35 mix-blend-overlay" aria-hidden />
          ) : null}
          <IdCard className="relative h-6 w-6" strokeWidth={2.35} />
        </NavLink>
      </motion.div>
      <span
        className={cn(
          'mt-1.5 font-stat text-[10px] tracking-widest',
          active ? 'font-bold text-gold' : 'text-white/50',
        )}
      >
        CARD
      </span>
    </div>
  )
}

export function BottomNav() {
  const { pathname } = useLocation()
  const cardActive = isTabActive(pathname, '/card')

  return (
    <nav
      className="pointer-events-none fixed bottom-0 left-0 right-0 z-50 flex justify-center px-3 pb-3 md:pb-4 lg:hidden"
      aria-label="Main navigation"
    >
      <div className="pointer-events-auto w-full max-w-md">
        <div className="relative rounded-3xl bg-ink text-white shadow-[0_24px_50px_-20px_rgba(11,26,69,0.65)] ring-1 ring-white/5">
          <div className="grid grid-cols-5 items-end px-0.5 pb-2 pt-1">
            <NavTab
              to={edgeTabs[0].to}
              icon={edgeTabs[0].icon}
              label={edgeTabs[0].label}
              end={edgeTabs[0].end}
              active={isTabActive(pathname, edgeTabs[0].to, edgeTabs[0].end)}
            />
            <NavTab
              to={edgeTabs[1].to}
              icon={edgeTabs[1].icon}
              label={edgeTabs[1].label}
              active={isTabActive(pathname, edgeTabs[1].to)}
            />
            <CenterCardTab active={cardActive} />
            <NavTab
              to={edgeTabs[2].to}
              icon={edgeTabs[2].icon}
              label={edgeTabs[2].label}
              active={isTabActive(pathname, edgeTabs[2].to)}
            />
            <NavTab
              to={edgeTabs[3].to}
              icon={edgeTabs[3].icon}
              label={edgeTabs[3].label}
              active={isTabActive(pathname, edgeTabs[3].to)}
            />
          </div>
        </div>
      </div>
    </nav>
  )
}

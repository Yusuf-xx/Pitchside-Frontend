import { motion } from 'framer-motion'
import type { PlayerCard } from '@/shared/types/pitchside'
import { cardDisplayBadges } from '@/shared/lib/card-badges'
import { modeEmoji } from '@/shared/context/GameModeContext'
import { cn } from '@/shared/lib/cn'

const tierRing: Record<string, string> = {
  STANDARD: 'ring-white/20',
  RISING_STAR: 'ring-[color:var(--sky-tint)]/60',
  CONSISTENT: 'ring-[color:var(--royal)]/70',
  ELITE: 'ring-[color:var(--gold)]/80',
  LEGEND: 'ring-[color:var(--gold)]',
}

function cardInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase()
  return name.slice(0, 2).toUpperCase()
}

function rarityLabel(rarity: string): string {
  return rarity.replace(/_/g, ' ')
}

type FutPlayerCardProps = {
  card: PlayerCard
  size?: 'sm' | 'md' | 'lg'
  className?: string
  /** Slightly stronger ring on hero card */
  glow?: boolean
}

export function FutPlayerCard({ card, size = 'md', className, glow = false }: FutPlayerCardProps) {
  const isElite = card.rarity === 'ELITE' || card.rarity === 'LEGEND'
  const ring = tierRing[card.rarity] ?? tierRing.STANDARD
  const dims = { sm: 'w-44 h-64', md: 'w-64 h-96', lg: 'w-80 h-[30rem]' }[size]
  const initials = cardInitials(card.displayName)
  const footerBadges = cardDisplayBadges(card)

  return (
    <motion.div
      layout
      className={cn('relative mx-auto card-float', dims, className)}
      initial={{ opacity: 0, y: 16, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ type: 'spring', stiffness: 260, damping: 22 }}
    >
      <div
        className={cn(
          'relative h-full w-full overflow-hidden rounded-[24px] bg-deep-gradient ring-2',
          ring,
          glow && (isElite ? 'ring-gold' : 'ring-royal/70'),
        )}
      >
        <div className="absolute inset-0 bg-pitch-grid opacity-40" aria-hidden />
        {isElite ? (
          <div className="pointer-events-none absolute inset-0 holo opacity-50 mix-blend-overlay" aria-hidden />
        ) : null}

        <div className="relative flex items-start justify-between p-4">
          <div className="flex flex-col items-center">
            <div
              className={cn(
                'font-display leading-none',
                size === 'lg' ? 'text-6xl' : size === 'md' ? 'text-5xl' : 'text-3xl',
                isElite ? 'text-gold' : 'text-white',
              )}
            >
              {card.ovr}
            </div>
            <div className="mt-1 font-stat text-xs tracking-widest text-white/75">OVR</div>
            <div className="mt-2 rounded-md bg-white/15 px-2 py-0.5 font-stat text-xs font-bold tracking-wider text-white backdrop-blur ring-1 ring-white/20">
              {card.position.replace(/_/g, ' ')}
            </div>
          </div>

          <div className="relative">
            <div
              className={cn(
                'flex items-center justify-center rounded-full font-display text-white bg-royal-gradient ring-2 ring-white/30',
                size === 'lg' ? 'h-32 w-32 text-5xl' : size === 'md' ? 'h-24 w-24 text-4xl' : 'h-16 w-16 text-2xl',
              )}
            >
              {initials}
            </div>
            {isElite ? (
              <div className="absolute -bottom-1 -right-1 rounded-full bg-gold-gradient px-2 py-0.5 font-stat text-[10px] font-bold text-[color:var(--charcoal)]">
                {rarityLabel(card.rarity).toUpperCase()}
              </div>
            ) : null}
          </div>
        </div>

        <div className="relative px-4">
          <div
            className={cn(
              'font-display tracking-wide text-white truncate',
              size === 'lg' ? 'text-2xl' : size === 'md' ? 'text-xl' : 'text-base',
            )}
          >
            {card.displayName.toUpperCase()}
          </div>
          <div className="font-stat text-xs text-white/70 tracking-wider">
            {card.city.toUpperCase()} · {modeEmoji(card.mode)}
          </div>
        </div>

        <div className="relative mt-3 grid grid-cols-2 gap-x-5 gap-y-1.5 px-4">
          {card.stats.map((s) => (
            <div key={s.key} className="flex items-center gap-2">
              <div className="font-stat text-[11px] font-bold tracking-wider text-white/70 w-8">{s.key}</div>
              <div
                className={cn(
                  'font-stat text-sm font-bold tabular-nums',
                  s.value >= 80 ? 'text-gold' : 'text-white',
                )}
              >
                {s.value}
              </div>
              <div className="flex-1 h-1 rounded-full bg-white/15 overflow-hidden">
                <div
                  className={cn('h-full rounded-full', s.value >= 80 ? 'bg-gold' : 'bg-white/80')}
                  style={{ width: `${Math.min(100, s.value)}%` }}
                />
              </div>
            </div>
          ))}
        </div>

        {size !== 'sm' ? (
          <div className="absolute bottom-3 left-0 right-0 px-4">
            <div className="flex items-center justify-between">
              <div className="font-stat text-[10px] tracking-widest text-white/60">
                REP · {card.reputationTier.replace(/_/g, ' ').toUpperCase()}
              </div>
              <div className="font-stat text-[10px] tracking-widest text-white/60">
                {rarityLabel(card.rarity).toUpperCase()}
              </div>
            </div>
            {footerBadges.length > 0 ? (
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {footerBadges.map((label) => (
                  <span
                    key={label}
                    className="rounded-md bg-white/15 px-1.5 py-0.5 font-stat text-[10px] font-bold tracking-wider text-white backdrop-blur ring-1 ring-white/15"
                  >
                    {label}
                  </span>
                ))}
              </div>
            ) : null}
          </div>
        ) : null}
      </div>
    </motion.div>
  )
}

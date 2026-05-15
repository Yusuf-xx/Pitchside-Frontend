import { Link } from 'react-router-dom'
import { ArrowRight, Clock, MapPin, Users } from 'lucide-react'
import { TeamCrest } from '@/components/games/TeamCrest'
import { formatGameStart } from '@/shared/lib/datetime'
import { pickTeams } from '@/shared/lib/pick-teams'
import type { GameSummary } from '@/shared/types/pitchside'
import { cn } from '@/shared/lib/cn'

function relativeStartsIn(startsAt: string): string | null {
  const ms = Date.parse(startsAt) - Date.now()
  if (!Number.isFinite(ms) || ms < 0) return null
  const h = Math.floor(ms / 3_600_000)
  const m = Math.floor((ms % 3_600_000) / 60_000)
  if (h > 0) return `${h}h ${m}m`
  return `${m}m`
}

export function MatchCard({
  game,
  dark = true,
  className,
}: {
  game: GameSummary
  dark?: boolean
  className?: string
}) {
  const formatted = formatGameStart(game.startsAt)
  const parts = formatted.split(' · ')
  const dateLabel = parts[0] ?? formatted
  const timeLabel = parts.slice(1).join(' · ') || 'TBD'
  const [teamA, teamB] = pickTeams(game.id)
  const startsIn = relativeStartsIn(game.startsAt)

  return (
    <Link
      to={`/games/${game.id}`}
      className={cn(
        'relative block overflow-hidden rounded-3xl p-4 text-white ring-1 ring-[color:var(--border)]',
        dark ? 'bg-pitch-gradient' : 'bg-royal-gradient',
        className,
      )}
    >
      <div className="pointer-events-none absolute inset-0 bg-pitch-grid opacity-30" />
      <div className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-white/10 blur-2xl" />

      <div className="relative flex items-center justify-between">
        <span className="rounded-full bg-white/15 px-2.5 py-0.5 font-stat text-[10px] font-bold tracking-widest text-white/90 backdrop-blur ring-1 ring-white/20">
          {(game.formatLabel ?? game.gameMode).toUpperCase()} · {game.skillLevel.toUpperCase()}
        </span>
        <span className="font-stat text-[11px] font-bold tracking-wider text-white/80">
          {game.priceInrPerPlayer === 0 ? 'FREE SLOT' : `₹${game.priceInrPerPlayer}/PLAYER`}
        </span>
      </div>

      <div className="relative mt-4 flex items-center justify-between">
        <div className="flex w-20 flex-col items-center gap-1.5">
          <TeamCrest initials={teamA.initials} color="white" />
          <div className="max-w-[5rem] truncate font-display text-base leading-none tracking-wide">
            {teamA.name}
          </div>
          <div className="font-stat text-[10px] tracking-wider text-white/60">{teamA.sub}</div>
        </div>

        <div className="flex flex-col items-center text-center">
          <div className="rounded-full bg-ink/40 px-3 py-1 font-stat text-[10px] font-bold tracking-widest text-white/85 backdrop-blur">
            {dateLabel.toUpperCase()}
          </div>
          <div className="mt-1.5 rounded-full bg-white px-4 py-1.5 font-display text-lg leading-none tracking-wide text-ink shadow">
            {timeLabel}
          </div>
          <div className="mt-1.5 font-stat text-[10px] tracking-widest text-white/70">VS</div>
        </div>

        <div className="flex w-20 flex-col items-center gap-1.5">
          <TeamCrest initials={teamB.initials} color="gold" />
          <div className="max-w-[5rem] truncate font-display text-base leading-none tracking-wide">
            {teamB.name}
          </div>
          <div className="font-stat text-[10px] tracking-wider text-white/60">{teamB.sub}</div>
        </div>
      </div>

      <div className="relative mt-4 flex items-center justify-between border-t border-white/15 pt-3">
        <div className="flex items-center gap-3 font-stat text-[11px] text-white/85">
          <span className="flex items-center gap-1">
            <MapPin className="h-3 w-3" />
            {game.venueName}
          </span>
          <span className="flex items-center gap-1">
            <Users className="h-3 w-3" />
            {game.spotsLeft} LEFT
          </span>
          {startsIn ? (
            <span className="flex items-center gap-1">
              <Clock className="h-3 w-3" />
              {startsIn}
            </span>
          ) : null}
        </div>
        <span className="flex items-center gap-1 rounded-full bg-white px-3 py-1 font-stat text-[11px] font-bold tracking-wider text-ink">
          JOIN <ArrowRight className="h-3 w-3" />
        </span>
      </div>

      {game.urgentNeedPlayers ? (
        <span className="absolute right-3 top-3 rounded-full bg-sport-red px-2 py-0.5 font-stat text-[10px] font-bold tracking-wider text-white live-dot">
          LIVE
        </span>
      ) : null}
    </Link>
  )
}

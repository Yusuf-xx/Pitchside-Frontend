import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { FutPlayerCard } from '@/features/player-card/FutPlayerCard'
import { apiGet } from '@/shared/api/http'
import type { GameMode, LeaderboardRow, PlayerCard } from '@/shared/types/pitchside'

export function CityTopCardsCarousel({
  city,
  mode,
  excludeUserId,
}: {
  city: string
  mode: GameMode
  excludeUserId?: string
}) {
  const [cards, setCards] = useState<PlayerCard[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    ;(async () => {
      try {
        const rows = await apiGet<LeaderboardRow[]>('/api/v1/leaderboards/city', {
          city,
          mode,
        })
        const others = rows.filter((r) => r.userId !== excludeUserId).slice(0, 6)
        const loaded = await Promise.all(
          others.map((r) =>
            apiGet<PlayerCard>(`/api/v1/player-cards/${encodeURIComponent(r.userId)}`, { mode }),
          ),
        )
        if (!cancelled) setCards(loaded)
      } catch {
        if (!cancelled) setCards([])
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [city, mode, excludeUserId])

  return (
    <section className="mt-6">
      <div className="flex items-end justify-between px-5">
        <h2 className="font-display text-xl tracking-wider text-ink">CITY TOP CARDS</h2>
        <Link
          to={`/leaderboards?city=${encodeURIComponent(city)}&gameMode=${mode}&scope=city`}
          className="flex items-center gap-1 font-stat text-xs font-bold tracking-wider text-royal"
        >
          {city.toUpperCase()} <ArrowRight className="h-3 w-3" />
        </Link>
      </div>
      {loading ? (
        <p className="mt-3 px-5 text-sm text-charcoal/55">Loading city cards...</p>
      ) : cards.length === 0 ? (
        <p className="mt-3 px-5 text-sm text-charcoal/55">No other player cards in this city yet.</p>
      ) : (
        <div className="mt-3 flex gap-3 overflow-x-auto px-5 pb-3 scrollbar-none">
          {cards.map((c) => (
            <Link key={c.userId} to={`/u/${encodeURIComponent(c.userId)}`} className="shrink-0">
              <FutPlayerCard card={c} size="sm" />
            </Link>
          ))}
        </div>
      )}
    </section>
  )
}

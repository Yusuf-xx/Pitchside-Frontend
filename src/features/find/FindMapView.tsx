import { MapPin } from 'lucide-react'
import type { GameSummary } from '@/shared/types/pitchside'

export function FindMapView({ games }: { games: GameSummary[] }) {
  return (
    <div className="relative h-[360px] overflow-hidden rounded-3xl bg-sky-tint ring-1 ring-[color:var(--border)] lg:h-[480px]">
      <div
        className="absolute inset-0"
        style={{
          backgroundImage:
            'linear-gradient(rgba(26,86,219,0.08) 1px, transparent 1px), linear-gradient(90deg, rgba(26,86,219,0.08) 1px, transparent 1px)',
          backgroundSize: '30px 30px',
        }}
      />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_60%,rgba(26,86,219,0.15),transparent_60%)]" />
      {games.map((g, i) => (
        <div
          key={g.id}
          className="absolute flex flex-col items-center"
          style={{ left: `${15 + (i % 4) * 22}%`, top: `${28 + (i % 2) * 30}%` }}
        >
          <div className="relative">
            <div className="absolute inset-0 rounded-full bg-ink/30 blur-md" />
            <div className="relative grid h-10 w-10 place-items-center rounded-full bg-ink text-gold shadow-lg ring-2 ring-white">
              <MapPin className="h-5 w-5" />
            </div>
          </div>
          <span className="mt-1 rounded-md bg-white px-1.5 py-0.5 font-stat text-[10px] font-bold tracking-wider text-ink shadow">
            {g.priceInrPerPlayer === 0 ? 'FREE' : `₹${g.priceInrPerPlayer}`}
          </span>
        </div>
      ))}
      <div className="absolute bottom-3 left-3 right-3 rounded-2xl bg-white p-3 shadow-lg ring-1 ring-[color:var(--border)]">
        <div className="font-display text-sm text-ink">{games.length} GAMES NEAR YOU</div>
        <div className="font-stat text-[11px] font-bold tracking-wider text-royal">TAP A PIN TO VIEW DETAILS</div>
      </div>
    </div>
  )
}

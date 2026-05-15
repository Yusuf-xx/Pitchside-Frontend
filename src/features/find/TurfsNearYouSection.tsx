import { Link } from 'react-router-dom'
import { MapPin, Star } from 'lucide-react'
import { SectionHeader } from '@/components/ui/SectionHeader'
import type { TurfSummary } from '@/shared/types/pitchside'

export function TurfsNearYouSection({ turfs, mapLink = '/book' }: { turfs: TurfSummary[]; mapLink?: string }) {
  return (
    <section className="mt-7">
      <SectionHeader
        title="Turfs near you"
        action={
          <Link to={mapLink} className="font-stat text-xs font-bold tracking-wider text-royal">
            SEE MAP
          </Link>
        }
      />
      <div className="mt-3 space-y-2 px-5">
        {turfs.length === 0 ? (
          <p className="text-sm text-charcoal/55">No partner turfs in this city yet.</p>
        ) : (
          turfs.map((t) => (
            <Link
              key={t.id}
              to={`/book/turf/${t.id}`}
              className="flex items-center gap-3 rounded-2xl bg-white p-3 ring-1 ring-[color:var(--border)]"
            >
              <div
                className="relative h-16 w-20 shrink-0 overflow-hidden rounded-xl bg-sky-tint"
                style={{
                  backgroundImage:
                    'linear-gradient(rgba(26,86,219,0.10) 1px, transparent 1px), linear-gradient(90deg, rgba(26,86,219,0.10) 1px, transparent 1px)',
                  backgroundSize: '16px 16px',
                }}
              >
                <div className="absolute inset-0 grid place-items-center">
                  <div className="grid h-7 w-7 place-items-center rounded-full bg-ink text-gold">
                    <MapPin className="h-3.5 w-3.5" />
                  </div>
                </div>
              </div>
              <div className="min-w-0 flex-1">
                <div className="font-stat text-[10px] font-bold tracking-widest text-charcoal/55">
                  {t.area.toUpperCase()} · ARTIFICIAL GRASS
                </div>
                <div className="truncate font-display text-base tracking-wide text-ink">{t.name.toUpperCase()}</div>
                <div className="mt-0.5 flex items-center gap-2 font-stat text-[11px] text-charcoal/60">
                  <span className="flex items-center gap-0.5 text-ink">
                    <Star className="h-3 w-3 fill-gold text-gold" />
                    {t.rating.toFixed(1)} ({t.reviewCount})
                  </span>
                  <span>₹{t.priceInrPerHour.toLocaleString('en-IN')}/hr</span>
                </div>
              </div>
              <span className="rounded-full bg-ink px-3 py-1.5 font-stat text-[10px] font-bold tracking-wider text-gold">
                BOOK
              </span>
            </Link>
          ))
        )}
      </div>
    </section>
  )
}

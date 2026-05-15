import { Award, Zap } from 'lucide-react'

export function AchievementsSection({ badges }: { badges: string[] }) {
  if (badges.length === 0) {
    return (
      <section className="mt-6 px-5">
        <h2 className="font-display text-xl tracking-wider text-ink">ACHIEVEMENTS</h2>
        <p className="mt-3 text-sm text-charcoal/55">Play matches and earn badges to fill this grid.</p>
      </section>
    )
  }

  return (
    <section className="mt-6 px-5">
      <h2 className="font-display text-xl tracking-wider text-ink">ACHIEVEMENTS</h2>
      <div className="mt-3 grid grid-cols-3 gap-2">
        {badges.map((b, i) => (
          <div
            key={b}
            className="rounded-2xl bg-white p-3 text-center ring-1 ring-[color:var(--border)]"
          >
            <div
              className={
                'mx-auto grid h-10 w-10 place-items-center rounded-full ' +
                (i % 3 === 0
                  ? 'bg-gold-gradient text-ink'
                  : i % 3 === 1
                    ? 'bg-ink text-gold'
                    : 'bg-royal-gradient text-white')
              }
            >
              {i % 2 === 0 ? <Award className="h-5 w-5" /> : <Zap className="h-5 w-5" />}
            </div>
            <div className="mt-1 font-stat text-[11px] font-bold tracking-wider text-ink">
              {b.replace(/_/g, ' ').toUpperCase()}
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}

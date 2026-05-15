import { useEffect, useState } from 'react'
import { apiGet } from '@/shared/api/http'
import type { PlayerCard, TrainingStatus } from '@/shared/types/pitchside'

type ProgressRow = {
  label: string
  value: number
  max: number
  unit: string
  accent: 'royal' | 'gold' | 'confirm'
}

function ProgressTile({ label, value, max, unit, accent }: ProgressRow) {
  const pct = max > 0 ? Math.min(100, (value / max) * 100) : 0
  const color =
    accent === 'gold' ? 'bg-gold-gradient' : accent === 'confirm' ? 'bg-confirm' : 'bg-royal-gradient'
  return (
    <div className="rounded-2xl bg-white p-3 ring-1 ring-[color:var(--border)]">
      <div className="flex items-center justify-between">
        <div className="font-stat text-[11px] font-bold tracking-widest text-charcoal/60">{label.toUpperCase()}</div>
        <div className="font-stat text-[10px] text-charcoal/55">
          {value}/{max} {unit}
        </div>
      </div>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-sky-tint">
        <div className={`h-full rounded-full ${color}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  )
}

export function ProgressionSection({
  card,
  reliabilityPct,
}: {
  card: PlayerCard | null
  reliabilityPct?: number | null
}) {
  const [training, setTraining] = useState<TrainingStatus | null>(null)

  useEffect(() => {
    let cancelled = false
    apiGet<TrainingStatus>('/api/v1/training/me')
      .then((t) => {
        if (!cancelled) setTraining(t)
      })
      .catch(() => {
        if (!cancelled) setTraining(null)
      })
    return () => {
      cancelled = true
    }
  }, [])

  const sho = card?.stats.find((s) => s.key === 'SHO')?.value ?? 0
  const rows: ProgressRow[] = [
    {
      label: 'Training',
      value: training?.weeklyMinutes ?? 0,
      max: training?.weeklyGoalMinutes ?? 300,
      unit: 'min/wk',
      accent: 'royal',
    },
    {
      label: 'Attendance',
      value: reliabilityPct ?? 0,
      max: 100,
      unit: '%',
      accent: 'gold',
    },
    {
      label: 'Shooting',
      value: sho,
      max: 99,
      unit: 'OVR stat',
      accent: 'royal',
    },
    {
      label: 'Fair play',
      value: reliabilityPct ?? card?.reliabilityPct ?? 0,
      max: 100,
      unit: 'rating',
      accent: 'confirm',
    },
  ]

  return (
    <section className="mt-6 px-5">
      <div className="flex items-end justify-between">
        <h2 className="font-display text-xl tracking-wider text-ink">PROGRESSION</h2>
        <span className="font-stat text-xs font-bold tracking-wider text-royal">THIS WEEK</span>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2">
        {rows.map((r) => (
          <ProgressTile key={r.label} {...r} />
        ))}
      </div>
    </section>
  )
}

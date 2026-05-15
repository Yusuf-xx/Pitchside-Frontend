import { cn } from '@/shared/lib/cn'

export function ProgressBar({
  value,
  max = 100,
  tone = 'royal',
  className,
}: {
  value: number
  max?: number
  tone?: 'royal' | 'gold' | 'confirm'
  className?: string
}) {
  const pct = Math.min(100, Math.max(0, (value / max) * 100))
  const fill =
    tone === 'gold' ? 'bg-gold-gradient' : tone === 'confirm' ? 'bg-confirm' : 'bg-royal-gradient'

  return (
    <div className={cn('h-2 overflow-hidden rounded-full bg-sky-tint', className)}>
      <div className={cn('h-full rounded-full transition-all', fill)} style={{ width: `${pct}%` }} />
    </div>
  )
}

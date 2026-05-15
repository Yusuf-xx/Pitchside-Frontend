import type { ReactNode } from 'react'
import { cn } from '@/shared/lib/cn'

export function MiniStat({
  value,
  label,
  tone,
  icon,
}: {
  value: string
  label: string
  tone: 'royal' | 'gold' | 'white'
  icon?: ReactNode
}) {
  const bg =
    tone === 'royal'
      ? 'bg-royal-gradient text-white'
      : tone === 'gold'
        ? 'bg-gold-gradient text-ink'
        : 'bg-white text-ink ring-1 ring-[color:var(--border)]'

  return (
    <div className={cn('rounded-2xl p-3 shadow-sm', bg)}>
      <div className="flex items-center gap-1 font-stat text-[10px] font-bold tracking-widest opacity-80">
        {icon}
        {label.toUpperCase()}
      </div>
      <div className="mt-1 font-display text-2xl leading-none">{value}</div>
    </div>
  )
}

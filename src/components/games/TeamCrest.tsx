import { cn } from '@/shared/lib/cn'

export function TeamCrest({
  initials,
  color = 'white',
  className,
}: {
  initials: string
  color?: 'white' | 'gold' | 'royal'
  className?: string
}) {
  const bg =
    color === 'gold'
      ? 'bg-gold-gradient text-ink'
      : color === 'royal'
        ? 'bg-royal-gradient text-white'
        : 'bg-white/20 text-white ring-1 ring-white/25'

  return (
    <div className={cn('grid h-12 w-12 place-items-center rounded-full font-display text-sm shadow', bg, className)}>
      {initials.slice(0, 3).toUpperCase()}
    </div>
  )
}

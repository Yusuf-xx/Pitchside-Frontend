import { cn } from '@/shared/lib/cn'

export function FilterChip({
  active,
  children,
  onClick,
  className,
}: {
  active?: boolean
  children: React.ReactNode
  onClick?: () => void
  className?: string
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'shrink-0 rounded-full px-3.5 py-1.5 font-stat text-xs font-bold tracking-wider transition',
        active
          ? 'bg-ink text-gold ring-1 ring-ink'
          : 'bg-white text-deep ring-1 ring-[color:var(--border)]',
        className,
      )}
    >
      {children}
    </button>
  )
}

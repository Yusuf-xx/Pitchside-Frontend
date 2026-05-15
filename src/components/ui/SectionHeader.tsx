import type { ReactNode } from 'react'
import { cn } from '@/shared/lib/cn'

export function SectionHeader({
  title,
  action,
  inset,
  className,
}: {
  title: string
  action?: ReactNode
  inset?: boolean
  className?: string
}) {
  return (
    <div
      className={cn(
        'mb-3 flex items-end justify-between',
        inset ? 'px-5 lg:px-0' : 'px-5 lg:mx-auto lg:max-w-6xl lg:px-8',
        className,
      )}
    >
      <h2 className="min-w-0 font-display text-xl tracking-wider text-ink">{title.toUpperCase()}</h2>
      {action}
    </div>
  )
}

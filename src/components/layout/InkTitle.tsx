import type { ReactNode } from 'react'
import { cn } from '@/shared/lib/cn'

export function InkTitle({
  eyebrow,
  title,
  subtitle,
  centered = false,
  size = 'md',
  className,
}: {
  eyebrow?: string
  title: string
  subtitle?: ReactNode
  centered?: boolean
  size?: 'md' | 'lg'
  className?: string
}) {
  return (
    <div className={cn('flex flex-col gap-1', centered && 'text-center', className)}>
      {eyebrow ? (
        <p className="font-stat text-[11px] tracking-[0.3em] text-white/60">{eyebrow}</p>
      ) : null}
      <h1
        className={cn(
          'font-display tracking-wide',
          size === 'lg' ? 'text-3xl' : 'text-2xl',
          eyebrow && 'mt-0.5',
        )}
      >
        {title}
      </h1>
      {subtitle ? (
        <p className="mt-0.5 font-stat text-xs font-bold tracking-wider text-white/70">{subtitle}</p>
      ) : null}
    </div>
  )
}

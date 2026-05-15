import type { ReactNode } from 'react'
import { cn } from '@/shared/lib/cn'

export function SurfaceCard({
  children,
  className,
  padding = 'md',
}: {
  children: ReactNode
  className?: string
  padding?: 'none' | 'sm' | 'md' | 'lg'
}) {
  const pad = padding === 'none' ? '' : padding === 'sm' ? 'p-3' : padding === 'lg' ? 'p-5' : 'p-4'
  return (
    <div
      className={cn(
        'rounded-3xl bg-white ring-1 ring-[color:var(--border)]',
        pad,
        className,
      )}
    >
      {children}
    </div>
  )
}

export function EmptyState({ title, body }: { title: string; body?: string }) {
  return (
    <SurfaceCard padding="lg" className="py-8 text-center">
      <p className="font-display text-lg tracking-wide text-ink">{title.toUpperCase()}</p>
      {body ? <p className="mt-3 text-sm leading-relaxed text-charcoal/60">{body}</p> : null}
    </SurfaceCard>
  )
}

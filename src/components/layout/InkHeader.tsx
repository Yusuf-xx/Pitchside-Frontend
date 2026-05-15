import type { ReactNode } from 'react'
import { cn } from '@/shared/lib/cn'

export function InkHeader({
  children,
  className,
  pb = 'pb-24',
}: {
  children: ReactNode
  className?: string
  pb?: string
}) {
  return (
    <header
      className={cn(
        'relative overflow-hidden bg-ink-gradient px-5 pt-7 text-white rounded-b-[36px] lg:rounded-b-[28px]',
        pb,
        className,
      )}
    >
      <div className="pointer-events-none absolute inset-0 rounded-b-[36px] bg-pitch-grid opacity-25" />
      <div className="relative">{children}</div>
    </header>
  )
}

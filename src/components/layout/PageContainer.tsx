import type { ReactNode } from 'react'
import { cn } from '@/shared/lib/cn'

/** Constrains page content on desktop while leaving mobile layout unchanged. */
export function PageContainer({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn('w-full lg:mx-auto lg:max-w-6xl lg:px-8', className)}>{children}</div>
}

/** Two-column grid for dashboard sections on desktop. */
export function PageGrid({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn('flex flex-col gap-6 lg:grid lg:grid-cols-2 lg:items-start lg:gap-8', className)}>
      {children}
    </div>
  )
}

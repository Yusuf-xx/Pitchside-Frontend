import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { cn } from '@/shared/lib/cn'

const iconButtonClass =
  'grid h-10 w-10 shrink-0 place-items-center rounded-full bg-white/10 ring-1 ring-white/15 backdrop-blur transition hover:bg-white/15'

export function InkIconLink({
  to,
  ariaLabel,
  children,
  className,
}: {
  to: string
  ariaLabel: string
  children: ReactNode
  className?: string
}) {
  return (
    <Link to={to} className={cn(iconButtonClass, className)} aria-label={ariaLabel}>
      {children}
    </Link>
  )
}

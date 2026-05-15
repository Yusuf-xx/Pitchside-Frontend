import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { SurfaceCard } from '@/components/ui/SurfaceCard'

export function AuthPageLayout({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string
  subtitle?: string
  children: ReactNode
  footer?: ReactNode
}) {
  return (
    <div className="min-h-full bg-off-white text-charcoal lg:bg-surface-2">
      <div className="mx-auto flex min-h-full w-full max-w-md flex-col px-5 py-10 lg:max-w-lg lg:py-16">
        <div className="mb-8 text-center">
          <Link to="/" className="font-display text-3xl tracking-wide text-ink">
            PITCHSIDE
          </Link>
          <p className="mt-2 font-stat text-[11px] font-bold tracking-[0.3em] text-charcoal/55">
            {title.toUpperCase()}
          </p>
          {subtitle ? <p className="mt-1 text-sm text-charcoal/60">{subtitle}</p> : null}
        </div>
        <SurfaceCard padding="lg">{children}</SurfaceCard>
        {footer ? <div className="mt-6">{footer}</div> : null}
      </div>
    </div>
  )
}

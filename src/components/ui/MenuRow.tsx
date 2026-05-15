import { ChevronRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { cn } from '@/shared/lib/cn'

export function MenuRow({
  to,
  onClick,
  icon,
  label,
  sub,
  className,
}: {
  to?: string
  onClick?: () => void
  icon: React.ReactNode
  label: string
  sub?: string
  className?: string
}) {
  const inner = (
    <>
      <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-ink-gradient text-gold ring-1 ring-white/10">
        {icon}
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-ink">{label}</p>
        {sub ? <p className="font-stat text-[11px] tracking-wide text-charcoal/55">{sub}</p> : null}
      </div>
      <ChevronRight className="h-4 w-4 shrink-0 text-charcoal/35" />
    </>
  )

  const rowClass = cn(
    'flex w-full items-center gap-3 rounded-2xl bg-white p-3 text-left',
    'ring-1 ring-[color:var(--border)] transition hover:ring-royal/25',
    className,
  )

  if (to) {
    return (
      <Link to={to} className={rowClass}>
        {inner}
      </Link>
    )
  }

  return (
    <button type="button" onClick={onClick} className={rowClass}>
      {inner}
    </button>
  )
}

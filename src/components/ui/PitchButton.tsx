import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { cn } from '@/shared/lib/cn'

type Variant =
  | 'ink'
  | 'gold'
  | 'white'
  | 'outline'
  | 'ghost'
  | 'royal'
  | 'wrapped-outline'
  | 'wrapped-royal'
  | 'wrapped-confirm'

const variants: Record<Variant, string> = {
  ink: 'rounded-full bg-ink px-4 py-2.5 font-stat text-sm font-bold tracking-wider text-gold hover:bg-deep',
  gold: 'rounded-xl bg-gold px-3 py-2 font-stat text-xs font-bold tracking-wider text-ink shadow hover:brightness-105',
  white: 'rounded-full bg-white px-3 py-1.5 font-stat text-xs font-bold tracking-wider text-ink hover:bg-gold',
  outline:
    'rounded-full border border-[color:var(--border)] bg-white px-4 py-2.5 font-stat text-sm font-bold tracking-wider text-ink hover:bg-surface-2',
  ghost: 'rounded-full px-3 py-1.5 font-stat text-xs font-bold tracking-wider text-royal hover:text-deep',
  royal: 'rounded-full bg-royal-gradient px-4 py-2.5 font-stat text-sm font-bold tracking-wider text-white',
  'wrapped-outline':
    'rounded-xl border border-white/15 bg-transparent px-4 py-2.5 font-stat text-sm font-bold tracking-wider text-white/90 hover:bg-white/5',
  'wrapped-royal':
    'rounded-xl bg-royal-gradient px-4 py-2.5 font-stat text-sm font-bold tracking-wider text-white shadow',
  'wrapped-confirm':
    'rounded-xl bg-confirm px-4 py-2.5 font-stat text-sm font-bold tracking-wider text-white',
}

export function PitchButton({
  variant = 'ink',
  className,
  children,
  fullWidth,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant
  fullWidth?: boolean
  children: ReactNode
}) {
  return (
    <button
      type="button"
      className={cn(
        variants[variant],
        fullWidth && 'w-full',
        'disabled:opacity-50 disabled:pointer-events-none transition',
        className,
      )}
      {...props}
    >
      {children}
    </button>
  )
}

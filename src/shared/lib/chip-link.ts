import { cn } from '@/shared/lib/cn'

export function chipLinkClass(active: boolean, className?: string) {
  return cn(
    'inline-flex shrink-0 items-center rounded-full px-3.5 py-2 font-stat text-xs font-bold tracking-wider transition',
    active ? 'bg-ink text-gold ring-1 ring-ink' : 'bg-white text-deep ring-1 ring-[color:var(--border)]',
    className,
  )
}

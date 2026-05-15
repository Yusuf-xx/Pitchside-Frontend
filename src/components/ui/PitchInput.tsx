import type { InputHTMLAttributes } from 'react'
import { cn } from '@/shared/lib/cn'

export function PitchInput({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={cn(
        'w-full rounded-2xl border border-[color:var(--input)] bg-white px-4 py-3',
        'text-sm text-charcoal placeholder:text-charcoal/45 outline-none',
        'focus:ring-2 focus:ring-royal/30',
        className,
      )}
      {...props}
    />
  )
}

export function PitchLabel({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <span className={cn('font-stat text-xs font-bold tracking-wider text-charcoal/85', className)}>
      {children}
    </span>
  )
}

export function PitchTextarea({
  className,
  ...props
}: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      className={cn(
        'w-full rounded-2xl border border-[color:var(--input)] bg-white px-4 py-3',
        'text-sm text-charcoal placeholder:text-charcoal/45 outline-none',
        'focus:ring-2 focus:ring-royal/30 min-h-[100px]',
        className,
      )}
      {...props}
    />
  )
}

export function PitchSelect({
  className,
  children,
  ...props
}: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      className={cn(
        'w-full rounded-2xl border border-[color:var(--input)] bg-white px-4 py-3',
        'text-sm text-charcoal outline-none focus:ring-2 focus:ring-royal/30',
        className,
      )}
      {...props}
    >
      {children}
    </select>
  )
}

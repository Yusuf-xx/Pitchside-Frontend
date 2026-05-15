import { useContext } from 'react'
import { GameModeContext, modeEmoji, modeLabel } from '@/shared/context/GameModeContext'
import { GAME_MODES, type GameMode } from '@/shared/types/pitchside'
import { cn } from '@/shared/lib/cn'

export function ModeToggle({
  className,
  variant = 'light',
  value,
  onChange,
  disabled,
}: {
  className?: string
  variant?: 'light' | 'dark'
  value?: GameMode
  onChange?: (mode: GameMode) => void
  disabled?: boolean
}) {
  const ctx = useContext(GameModeContext)
  const mode = value ?? ctx?.mode ?? 'FOOTBALL'
  const setMode = onChange ?? ctx?.setMode

  const wrap =
    variant === 'dark'
      ? 'bg-white/10 ring-white/15 backdrop-blur'
      : 'bg-white ring-[color:var(--border)] shadow-sm'
  const inactive =
    variant === 'dark' ? 'text-white/65 hover:text-white' : 'text-charcoal/60 hover:text-royal'

  return (
    <div className={cn('relative inline-flex rounded-full p-1 ring-1', wrap, className)}>
      {GAME_MODES.map((m) => {
        const active = mode === m
        return (
          <button
            key={m}
            type="button"
            disabled={disabled}
            onClick={() => setMode?.(m)}
            className={cn(
              'relative rounded-full px-3.5 py-1.5 font-stat text-xs font-bold tracking-wider transition-all',
              active ? 'bg-gold text-ink shadow' : inactive,
              disabled && 'opacity-60',
            )}
          >
            <span className="mr-1">{modeEmoji(m)}</span>
            {modeLabel(m).toUpperCase()}
          </button>
        )
      })}
    </div>
  )
}

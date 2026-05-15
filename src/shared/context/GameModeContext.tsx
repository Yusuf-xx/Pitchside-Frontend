import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import type { GameMode } from '@/shared/types/pitchside'
import { GAME_MODES } from '@/shared/types/pitchside'

const STORAGE_KEY = 'pitchside_selected_mode'

type GameModeContextValue = {
  mode: GameMode
  setMode: (mode: GameMode) => void
}

export const GameModeContext = createContext<GameModeContextValue | null>(null)

function readStoredMode(): GameMode {
  try {
    const v = localStorage.getItem(STORAGE_KEY)
    if (v && GAME_MODES.includes(v as GameMode)) return v as GameMode
  } catch {
    /* ignore */
  }
  return 'FOOTBALL'
}

export function GameModeProvider({
  children,
  initialMode,
}: {
  children: ReactNode
  initialMode?: GameMode
}) {
  const [mode, setModeState] = useState<GameMode>(() => initialMode ?? readStoredMode())

  useEffect(() => {
    if (initialMode) setModeState(initialMode)
  }, [initialMode])

  const setMode = useCallback((next: GameMode) => {
    setModeState(next)
    try {
      localStorage.setItem(STORAGE_KEY, next)
    } catch {
      /* ignore */
    }
  }, [])

  const value = useMemo(() => ({ mode, setMode }), [mode, setMode])

  return <GameModeContext.Provider value={value}>{children}</GameModeContext.Provider>
}

export function useGameMode() {
  const ctx = useContext(GameModeContext)
  if (!ctx) throw new Error('useGameMode must be used within GameModeProvider')
  return ctx
}

export function modeEmoji(mode: GameMode): string {
  if (mode === 'FOOTBALL') return '⚽'
  if (mode === 'FUTSAL') return '🥅'
  return '🏏'
}

export function modeLabel(mode: GameMode): string {
  if (mode === 'FOOTBALL') return 'Football'
  if (mode === 'FUTSAL') return 'Futsal'
  return 'Cricket'
}

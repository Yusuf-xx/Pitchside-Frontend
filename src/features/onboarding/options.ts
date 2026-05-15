import type { GameMode } from '@/shared/types/pitchside'

export const AGE_GROUPS = ['UNDER_15', 'UNDER_18', 'UNDER_23', 'OPEN', 'VETERANS'] as const

export const POSITIONS: Record<GameMode, string[]> = {
  FOOTBALL: ['GK', 'CB', 'LB', 'RB', 'CDM', 'CM', 'CAM', 'LW', 'RW', 'ST'],
  FUTSAL: ['GK', 'DEFENDER', 'PIVOT', 'WINGER'],
  CRICKET: ['BATSMAN', 'BOWLER', 'ALL_ROUNDER', 'WICKET_KEEPER'],
}

export const SKILL_LEVELS = ['BEGINNER', 'INTERMEDIATE', 'ADVANCED', 'ELITE'] as const

export const FOOT_OPTIONS = ['LEFT', 'RIGHT', 'BOTH'] as const

export function formatOptionsForModes(modes: GameMode[]): string[] {
  const set = new Set<string>()
  for (const m of modes) {
    if (m === 'FOOTBALL') {
      ;['7v7', '11v11'].forEach((x) => set.add(x))
    }
    if (m === 'FUTSAL') {
      ;['4v4', '5v5'].forEach((x) => set.add(x))
    }
    if (m === 'CRICKET') {
      ;['Box Cricket 6v6', 'Box Cricket 8v8', 'Tape Ball 6v6', 'Tennis Ball 10-over'].forEach((x) => set.add(x))
    }
  }
  return [...set]
}

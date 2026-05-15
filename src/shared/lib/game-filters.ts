import type { GameSummary } from '@/shared/types/pitchside'

export type FindTimeFilter = 'all' | 'tonight' | 'tomorrow' | 'weekend'
export type FindSkillFilter = 'all' | 'beginner' | 'intermediate' | 'advanced'

function startOfDay(d: Date): Date {
  const x = new Date(d)
  x.setHours(0, 0, 0, 0)
  return x
}

function isSameDay(a: Date, b: Date): boolean {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate()
}

function isWeekend(d: Date): boolean {
  const day = d.getDay()
  return day === 0 || day === 6
}

export function filterGames(
  games: GameSummary[],
  opts: {
    search: string
    time: FindTimeFilter
    skill: FindSkillFilter
  },
): GameSummary[] {
  const q = opts.search.trim().toLowerCase()
  const now = new Date()
  const today = startOfDay(now)
  const tomorrow = new Date(today)
  tomorrow.setDate(tomorrow.getDate() + 1)

  return games.filter((g) => {
    if (q) {
      const hay = `${g.title} ${g.venueName} ${g.city}`.toLowerCase()
      if (!hay.includes(q)) return false
    }
    const start = new Date(g.startsAt)
    if (opts.time === 'tonight' && !isSameDay(start, today)) return false
    if (opts.time === 'tomorrow' && !isSameDay(start, tomorrow)) return false
    if (opts.time === 'weekend' && !isWeekend(start)) return false
    if (opts.skill !== 'all' && g.skillLevel.toLowerCase() !== opts.skill) return false
    return true
  })
}

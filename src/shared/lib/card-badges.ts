import type { PlayerCard } from '@/shared/types/pitchside'

const HIDDEN_BADGE_KEYS = new Set(['ONBOARDED'])

export function formatBadgeKey(key: string): string {
  if (key.endsWith('_FOOT')) {
    const foot = key.replace(/_FOOT$/, '').replace(/_/g, ' ')
    return `${foot} FOOT`
  }
  return key.replace(/_/g, ' ')
}

/** Chips shown on the player card footer (skill, foot, achievements). */
export function cardDisplayBadges(card: PlayerCard): string[] {
  const fromDb = card.badges.filter((b) => !HIDDEN_BADGE_KEYS.has(b)).map(formatBadgeKey)
  if (fromDb.length > 0) return fromDb.slice(0, 6)

  const fallback: string[] = []
  if (card.skillLevel) fallback.push(formatBadgeKey(card.skillLevel))
  if (card.preferredFoot && card.mode !== 'CRICKET') {
    fallback.push(`${card.preferredFoot.replace(/_/g, ' ')} FOOT`)
  }
  return fallback.slice(0, 6)
}

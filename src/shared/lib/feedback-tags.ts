/** Mirrors backend `POSITIVE_FEEDBACK_TAG_KEYS` — keep in sync with `games/feedback-tag-keys.ts`. */
export const FEEDBACK_POSITIVE_UI: { key: string; label: string }[] = [
  { key: 'GREAT_ENERGY', label: '⚡ Energy' },
  { key: 'CLINICAL_FINISHER', label: '🎯 Finisher' },
  { key: 'SOLID_DEFENDER', label: '🛡️ Defender' },
  { key: 'SAFE_HANDS_GK', label: '👐 GK' },
  { key: 'ALWAYS_RUNNING', label: '🏃 Runs' },
  { key: 'TEAM_PLAYER', label: '🤝 Team' },
  { key: 'ALWAYS_ON_TIME', label: '⏰ On time' },
]

/** Mirrors backend `NEGATIVE_FEEDBACK_TAG_KEYS` — private to recipient; aggregated. */
export const FEEDBACK_NEGATIVE_UI: { key: string; label: string }[] = [
  { key: 'BALL_HOG', label: '⚽ Ball hog' },
  { key: 'LATE_ARRIVAL', label: '⏱ Late' },
  { key: 'UNSPORTING_ATTITUDE', label: '🚫 Unsporting' },
  { key: 'LOW_EFFORT', label: '📉 Low effort' },
]

export function humanizeFeedbackTagKey(key: string): string {
  return key.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
}

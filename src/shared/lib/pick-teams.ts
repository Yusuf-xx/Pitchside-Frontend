/** Deterministic faux team labels for match cards (reference-style VS layout). */
export type MatchTeamSide = {
  name: string
  initials: string
  sub: string
}

const POOL: MatchTeamSide[] = [
  { name: 'Bandra', initials: 'BND', sub: 'Section 1' },
  { name: 'Andheri', initials: 'AND', sub: 'Round 6' },
  { name: 'Koramangala', initials: 'KRM', sub: 'Section 2' },
  { name: 'HSR', initials: 'HSR', sub: 'Round 4' },
  { name: 'Hauz Khas', initials: 'HZK', sub: 'Section 3' },
  { name: 'Saket', initials: 'SKT', sub: 'Round 2' },
  { name: 'Powai', initials: 'PWI', sub: 'Section 4' },
  { name: 'Indiranagar', initials: 'IND', sub: 'Round 5' },
]

export function pickTeams(seed: string): [MatchTeamSide, MatchTeamSide] {
  const a = seed.charCodeAt(seed.length - 1) % POOL.length
  const b = (a + 3) % POOL.length
  return [POOL[a], POOL[b]]
}

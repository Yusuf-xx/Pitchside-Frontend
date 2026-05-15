import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { List, Map, Search, SlidersHorizontal } from 'lucide-react'
import { MatchCard } from '@/components/games/MatchCard'
import { FindMapView } from '@/features/find/FindMapView'
import { TurfsNearYouSection } from '@/features/find/TurfsNearYouSection'
import { InkHeader } from '@/components/layout/InkHeader'
import { PageBody } from '@/components/layout/PageHeader'
import { EmptyState, SurfaceCard } from '@/components/ui/SurfaceCard'
import { FilterChip } from '@/components/ui/FilterChip'
import { ModeToggle } from '@/components/ui/ModeToggle'
import { PitchButton } from '@/components/ui/PitchButton'
import { PitchInput } from '@/components/ui/PitchInput'
import { apiGet } from '@/shared/api/http'
import { useCurrentUser } from '@/shared/auth/CurrentUserContext'
import { chipLinkClass } from '@/shared/lib/chip-link'
import { toFriendlyApiMessage } from '@/shared/lib/api-errors'
import { filterGames, type FindSkillFilter, type FindTimeFilter } from '@/shared/lib/game-filters'
import { getAccessToken } from '@/shared/auth/token-storage'
import { cn } from '@/shared/lib/cn'
import type { GameMode, GameSummary, TurfSummary } from '@/shared/types/pitchside'
import { GAME_MODES } from '@/shared/types/pitchside'

const GUEST_CITY_KEY = 'pitchside_guest_city'

function isGameMode(v: string | null): v is GameMode {
  return v === 'FOOTBALL' || v === 'FUTSAL' || v === 'CRICKET'
}

const TIME_CHIPS: { key: FindTimeFilter; label: string }[] = [
  { key: 'tonight', label: 'Tonight' },
  { key: 'tomorrow', label: 'Tomorrow' },
  { key: 'weekend', label: 'Weekend' },
]

const SKILL_CHIPS: { key: FindSkillFilter; label: string }[] = [
  { key: 'beginner', label: 'Beginner' },
  { key: 'intermediate', label: 'Intermediate' },
  { key: 'advanced', label: 'Advanced' },
]

export function GamesPage() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const authed = Boolean(getAccessToken())
  const { user, loading: profileLoading } = useCurrentUser()
  const paramCity = params.get('city')?.trim() ?? ''
  const paramMode = params.get('gameMode')
  const gameMode: GameMode = isGameMode(paramMode) ? paramMode : 'FOOTBALL'
  const filterNeed = params.get('filter') === 'need'
  const womenOnly = params.get('womenOnly') === '1'
  const footballVenueSubFormat = params.get('footballVenueSubFormat')?.trim() || undefined

  const [guestCity, setGuestCity] = useState(() => {
    try {
      return localStorage.getItem(GUEST_CITY_KEY) ?? ''
    } catch {
      return ''
    }
  })
  const [cityInput, setCityInput] = useState(paramCity || guestCity)
  const [search, setSearch] = useState('')
  const [view, setView] = useState<'list' | 'map'>('list')
  const [timeFilter, setTimeFilter] = useState<FindTimeFilter>('all')
  const [skillFilter, setSkillFilter] = useState<FindSkillFilter>('all')

  const resolvedCity =
    paramCity ||
    (authed && !profileLoading && user?.city && user.city !== 'TBD' ? user.city : '') ||
    guestCity.trim()

  const [games, setGames] = useState<GameSummary[]>([])
  const [turfs, setTurfs] = useState<TurfSummary[]>([])
  const [gamesLoading, setGamesLoading] = useState(false)
  const [err, setErr] = useState<string | null>(null)

  const waitingProfileCity = authed && profileLoading && !paramCity && !guestCity.trim()

  useEffect(() => {
    if (!resolvedCity) {
      setGames([])
      setTurfs([])
      setGamesLoading(false)
      return
    }
    let cancelled = false
    setErr(null)
    setGamesLoading(true)
    const path = filterNeed ? '/api/v1/games/alerts/need-players' : '/api/v1/games'
    Promise.all([
      apiGet<GameSummary[]>(path, {
        city: resolvedCity,
        gameMode,
        ...(womenOnly ? { womenOnly: 'true' } : {}),
        ...(footballVenueSubFormat ? { footballVenueSubFormat } : {}),
      }),
      apiGet<TurfSummary[]>('/api/v1/turfs', { city: resolvedCity, gameMode }),
    ])
      .then(([g, t]) => {
        if (!cancelled) {
          setGames(g)
          setTurfs(t)
        }
      })
      .catch((e: unknown) => {
        if (!cancelled) setErr(toFriendlyApiMessage(e, 'Failed to load games'))
      })
      .finally(() => {
        if (!cancelled) setGamesLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [resolvedCity, gameMode, filterNeed, womenOnly, footballVenueSubFormat])

  const filteredGames = useMemo(
    () => filterGames(games, { search, time: timeFilter, skill: skillFilter }),
    [games, search, timeFilter, skillFilter],
  )

  const persistCity = () => {
    const v = cityInput.trim()
    if (!v) return
    try {
      localStorage.setItem(GUEST_CITY_KEY, v)
    } catch {
      /* ignore */
    }
    setGuestCity(v)
  }

  const buildQs = (overrides: {
    gameMode?: GameMode
    filterNeed?: boolean
    womenOnly?: boolean
    footballVenueSubFormat?: string | null
  } = {}) => {
    const q = new URLSearchParams()
    q.set('city', resolvedCity || cityInput.trim())
    q.set('gameMode', overrides.gameMode ?? gameMode)
    const need = overrides.filterNeed !== undefined ? overrides.filterNeed : filterNeed
    if (need) q.set('filter', 'need')
    const wo = overrides.womenOnly !== undefined ? overrides.womenOnly : womenOnly
    if (wo) q.set('womenOnly', '1')
    const fmt =
      overrides.footballVenueSubFormat !== undefined
        ? overrides.footballVenueSubFormat
        : footballVenueSubFormat
    if (fmt) q.set('footballVenueSubFormat', fmt)
    return `?${q.toString()}`
  }

  const onModeChange = (m: GameMode) => {
    navigate(`/games${buildQs({ gameMode: m })}`)
  }

  useEffect(() => {
    if (paramCity) setCityInput(paramCity)
  }, [paramCity])

  return (
    <>
      <InkHeader pb="pb-12">
        <h1 className="font-display text-2xl tracking-wide text-white">FIND A GAME</h1>

        <div className="mt-5 flex items-center gap-2 rounded-2xl bg-white px-4 py-3 shadow-lg ring-1 ring-white/30">
          <Search className="h-4 w-4 shrink-0 text-charcoal/50" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Pin code or location"
            className="min-w-0 flex-1 bg-transparent text-sm text-charcoal placeholder:text-charcoal/45 outline-none"
          />
          <button
            type="button"
            className="rounded-lg bg-sky-tint p-1.5 ring-1 ring-[color:var(--border)]"
            aria-label="Filters"
            onClick={() => setSkillFilter((s) => (s === 'all' ? 'intermediate' : 'all'))}
          >
            <SlidersHorizontal className="h-3.5 w-3.5 text-deep" />
          </button>
        </div>

        <div className="mt-5 flex justify-center">
          <ModeToggle variant="dark" value={gameMode} onChange={onModeChange} />
        </div>
      </InkHeader>

      <PageBody>
        {waitingProfileCity ? (
          <SurfaceCard>
            <p className="text-sm text-charcoal/60">Loading your profile…</p>
          </SurfaceCard>
        ) : !resolvedCity ? (
          <SurfaceCard>
            <p className="text-sm text-charcoal/60">Enter a city to list upcoming games.</p>
            <div className="mt-3 flex gap-2">
              <PitchInput
                value={cityInput}
                onChange={(e) => setCityInput(e.target.value)}
                placeholder="e.g. Bengaluru"
                className="min-w-0 flex-1"
              />
              <PitchButton type="button" variant="royal" onClick={persistCity}>
                Apply
              </PitchButton>
            </div>
          </SurfaceCard>
        ) : (
          <p className="font-stat text-xs font-bold tracking-wider text-charcoal/55">
            {resolvedCity}
            {authed ? null : (
              <>
                {' '}
                ·{' '}
                <button
                  type="button"
                  className="text-royal underline"
                  onClick={() => {
                    try {
                      localStorage.removeItem(GUEST_CITY_KEY)
                    } catch {
                      /* ignore */
                    }
                    setGuestCity('')
                    setCityInput('')
                  }}
                >
                  Change
                </button>
              </>
            )}
          </p>
        )}

        {resolvedCity ? (
          <div className="flex flex-col gap-5">
            <div className="flex flex-wrap gap-2.5">
              {GAME_MODES.map((m) => (
                <Link key={m} to={`/games${buildQs({ gameMode: m })}`} className={chipLinkClass(gameMode === m)}>
                  {m}
                </Link>
              ))}
              <Link to={`/games${buildQs({ womenOnly: false })}`} className={chipLinkClass(!womenOnly)}>
                ALL FORMATS
              </Link>
              <Link to={`/games${buildQs({ womenOnly: true })}`} className={chipLinkClass(womenOnly)}>
                WOMEN ONLY
              </Link>
            </div>

            <div className="flex flex-wrap gap-2.5">
              {gameMode === 'FOOTBALL' ? (
                <Link
                  to={`/games${buildQs({
                    footballVenueSubFormat: footballVenueSubFormat === 'CAGE' ? null : 'CAGE',
                  })}`}
                  className={chipLinkClass(footballVenueSubFormat === 'CAGE')}
                >
                  CAGE
                </Link>
              ) : null}
              <Link to="/squads" className={chipLinkClass(false, 'text-confirm')}>
                SQUADS
              </Link>
              <Link
                to={`/games${buildQs({ filterNeed: !filterNeed })}`}
                className={chipLinkClass(filterNeed)}
              >
                NEED PLAYERS
              </Link>
            </div>

            <div className="flex items-center gap-2">
              <div className="flex rounded-full bg-white p-1 shadow-sm ring-1 ring-[color:var(--border)]">
                <button
                  type="button"
                  onClick={() => setView('list')}
                  className={cn(
                    'flex items-center gap-1 rounded-full px-3 py-1.5 font-stat text-xs font-bold tracking-wider',
                    view === 'list' ? 'bg-ink text-gold' : 'text-charcoal/60',
                  )}
                >
                  <List className="h-3.5 w-3.5" /> LIST
                </button>
                <button
                  type="button"
                  onClick={() => setView('map')}
                  className={cn(
                    'flex items-center gap-1 rounded-full px-3 py-1.5 font-stat text-xs font-bold tracking-wider',
                    view === 'map' ? 'bg-ink text-gold' : 'text-charcoal/60',
                  )}
                >
                  <Map className="h-3.5 w-3.5" /> MAP
                </button>
              </div>
              <div className="ml-auto font-stat text-[11px] font-bold tracking-wider text-charcoal/55">
                {filteredGames.length} OPENINGS · {turfs.length} TURFS
              </div>
            </div>

            <div className="flex gap-2.5 overflow-x-auto pb-1 scrollbar-none">
              {TIME_CHIPS.map((c) => (
                <FilterChip
                  key={c.key}
                  active={timeFilter === c.key}
                  onClick={() => setTimeFilter((t) => (t === c.key ? 'all' : c.key))}
                >
                  {c.label}
                </FilterChip>
              ))}
              {SKILL_CHIPS.map((c) => (
                <FilterChip
                  key={c.key}
                  active={skillFilter === c.key}
                  onClick={() => setSkillFilter((s) => (s === c.key ? 'all' : c.key))}
                >
                  {c.label}
                </FilterChip>
              ))}
            </div>

            <p className="text-xs text-charcoal/55">
              <Link
                to={`/leaderboards?city=${encodeURIComponent(resolvedCity)}&gameMode=${gameMode}&scope=city`}
                className="font-semibold text-royal hover:underline"
              >
                View rankings
              </Link>
              <span className="text-charcoal/40"> · same city & mode</span>
            </p>
          </div>
        ) : null}

        {err ? <p className="text-sm text-sport-red">{err}</p> : null}

        {gamesLoading ? (
          <ul className="space-y-3">
            {[0, 1, 2].map((i) => (
              <li key={i} className="h-40 animate-pulse rounded-3xl bg-sky-tint" />
            ))}
          </ul>
        ) : view === 'map' && resolvedCity ? (
          <FindMapView games={filteredGames} />
        ) : (
          <ul className="space-y-3 lg:grid lg:grid-cols-2 lg:gap-4 lg:space-y-0">
            {filteredGames.map((g) => (
              <li key={g.id}>
                <MatchCard game={g} />
              </li>
            ))}
          </ul>
        )}

        {resolvedCity && !gamesLoading && filteredGames.length === 0 && !err ? (
          <EmptyState title="No games" body="No games match these filters." />
        ) : null}

        {resolvedCity && !gamesLoading ? (
          <TurfsNearYouSection turfs={turfs} mapLink={`/book?city=${encodeURIComponent(resolvedCity)}&gameMode=${gameMode}`} />
        ) : null}
      </PageBody>
    </>
  )
}

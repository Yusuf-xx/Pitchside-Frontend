import { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { InkHeader } from '@/components/layout/InkHeader'
import { InkTitle } from '@/components/layout/InkTitle'
import { PageBody } from '@/components/layout/PageHeader'
import { EmptyState, SurfaceCard } from '@/components/ui/SurfaceCard'
import { ModeToggle } from '@/components/ui/ModeToggle'
import { PitchButton } from '@/components/ui/PitchButton'
import { PitchInput } from '@/components/ui/PitchInput'
import { apiGet } from '@/shared/api/http'
import { useCurrentUser } from '@/shared/auth/CurrentUserContext'
import { chipLinkClass } from '@/shared/lib/chip-link'
import { toFriendlyApiMessage } from '@/shared/lib/api-errors'
import { getAccessToken } from '@/shared/auth/token-storage'
import type { GameMode, LeaderboardRow } from '@/shared/types/pitchside'
import { GAME_MODES } from '@/shared/types/pitchside'

const GUEST_CITY_KEY = 'pitchside_guest_city'

function isGameMode(v: string | null): v is GameMode {
  return v === 'FOOTBALL' || v === 'FUTSAL' || v === 'CRICKET'
}

export function LeaderboardsPage() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const authed = Boolean(getAccessToken())
  const { user, loading: profileLoading } = useCurrentUser()
  const paramCity = params.get('city')?.trim() ?? ''
  const paramMode = params.get('gameMode')
  const scope = params.get('scope') === 'national' ? 'national' : 'city'
  const gameMode: GameMode = isGameMode(paramMode) ? paramMode : 'FOOTBALL'

  const [guestCity, setGuestCity] = useState(() => {
    try {
      return localStorage.getItem(GUEST_CITY_KEY) ?? ''
    } catch {
      return ''
    }
  })
  const [cityInput, setCityInput] = useState(paramCity || guestCity)

  const resolvedCity =
    paramCity ||
    (authed && !profileLoading && user?.city && user.city !== 'TBD' ? user.city : '') ||
    guestCity.trim()

  const [rows, setRows] = useState<LeaderboardRow[]>([])
  const [err, setErr] = useState<string | null>(null)

  useEffect(() => {
    if (scope === 'national') {
      let cancelled = false
      setErr(null)
      apiGet<LeaderboardRow[]>('/api/v1/leaderboards/national', { mode: gameMode })
        .then((r) => {
          if (!cancelled) setRows(r)
        })
        .catch((e: unknown) => {
          if (!cancelled) setErr(toFriendlyApiMessage(e, 'Failed to load'))
        })
      return () => {
        cancelled = true
      }
    }
    if (!resolvedCity) {
      setRows([])
      return
    }
    let cancelled = false
    setErr(null)
    apiGet<LeaderboardRow[]>('/api/v1/leaderboards/city', { city: resolvedCity, mode: gameMode })
      .then((r) => {
        if (!cancelled) setRows(r)
      })
      .catch((e: unknown) => {
        if (!cancelled) setErr(toFriendlyApiMessage(e, 'Failed to load'))
      })
    return () => {
      cancelled = true
    }
  }, [scope, resolvedCity, gameMode])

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

  const hrefMode = (m: GameMode) => {
    const q = new URLSearchParams()
    q.set('gameMode', m)
    q.set('scope', scope)
    if (scope === 'city') q.set('city', resolvedCity || cityInput.trim())
    return `/leaderboards?${q.toString()}`
  }

  const hrefScope = (s: 'city' | 'national') => {
    const q = new URLSearchParams()
    q.set('gameMode', gameMode)
    q.set('scope', s)
    if (s === 'city') q.set('city', resolvedCity || cityInput.trim())
    return `/leaderboards?${q.toString()}`
  }

  return (
    <>
      <InkHeader pb="pb-7">
        <InkTitle eyebrow="RANK" title="LEADERBOARDS" />
        <div className="mt-4 flex justify-center">
          <ModeToggle
            variant="dark"
            value={gameMode}
            onChange={(m) => navigate(hrefMode(m))}
          />
        </div>
      </InkHeader>

      <PageBody>
        <div className="mb-4 flex gap-2">
          <Link to={hrefScope('city')} className={chipLinkClass(scope === 'city', 'flex-1 justify-center py-2')}>
            CITY
          </Link>
          <Link
            to={hrefScope('national')}
            className={chipLinkClass(scope === 'national', 'flex-1 justify-center py-2')}
          >
            NATIONAL
          </Link>
        </div>

        {scope === 'city' && !resolvedCity ? (
          <SurfaceCard className="mb-4">
            <p className="text-sm text-charcoal/60">Enter a city for the city leaderboard.</p>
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
        ) : scope === 'city' ? (
          <p className="mb-3 font-stat text-xs font-bold tracking-wider text-charcoal/55">
            {resolvedCity}
            {!authed ? (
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
            ) : null}
          </p>
        ) : null}

        <div className="mb-4 flex flex-wrap gap-2">
          {GAME_MODES.map((m) => (
            <Link key={m} to={hrefMode(m)} className={chipLinkClass(gameMode === m)}>
              {m === 'FOOTBALL' ? 'FOOTBALL' : m === 'FUTSAL' ? 'FUTSAL' : 'CRICKET'}
            </Link>
          ))}
        </div>

        {err ? <p className="mb-3 text-sm text-sport-red">{err}</p> : null}

        <SurfaceCard padding="none" className="overflow-x-auto">
          <table className="w-full min-w-[280px] text-left text-sm">
            <thead>
              <tr className="border-b border-[color:var(--border)] font-stat text-xs font-bold tracking-wider text-charcoal/50">
                <th className="px-3 py-2">#</th>
                <th className="px-3 py-2">Player</th>
                <th className="hidden w-24 px-3 py-2 sm:table-cell">History</th>
                <th className="px-3 py-2">City</th>
                <th className="px-3 py-2 text-right">OVR</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={`${r.userId}-${r.rank}`} className="border-b border-[color:var(--border)] text-charcoal">
                  <td className="px-3 py-2 font-medium text-charcoal/50">{r.rank}</td>
                  <td className="px-3 py-2 font-medium text-ink">
                    <Link to={`/u/${encodeURIComponent(r.userId)}`} className="block hover:text-royal">
                      {r.displayName}
                    </Link>
                    <Link
                      to={`/u/${encodeURIComponent(r.userId)}/matches`}
                      className="mt-0.5 inline-block text-[10px] font-semibold text-royal underline sm:hidden"
                    >
                      Matches
                    </Link>
                  </td>
                  <td className="hidden px-3 py-2 sm:table-cell">
                    <Link
                      to={`/u/${encodeURIComponent(r.userId)}/matches`}
                      className="text-[11px] font-semibold text-royal underline"
                    >
                      View
                    </Link>
                  </td>
                  <td className="px-3 py-2 text-charcoal/60">{r.city}</td>
                  <td className="px-3 py-2 text-right font-semibold text-royal">{r.ovr}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </SurfaceCard>

        {rows.length === 0 && !err && (scope === 'national' || resolvedCity) ? (
          <div className="mt-4">
            <EmptyState
              title="No rankings yet"
              body="Finish onboarding to appear on the board when you have a card in this slice."
            />
          </div>
        ) : null}

        <p className="mt-6 text-center text-[10px] leading-relaxed text-charcoal/45">
          Rankings use live card OVR per mode. Seasons, decay, and tie-break rules can be layered on later.
        </p>
      </PageBody>
    </>
  )
}

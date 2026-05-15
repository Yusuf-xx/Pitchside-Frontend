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
import { formatGameStart } from '@/shared/lib/datetime'
import type { GameMode, TournamentSummary } from '@/shared/types/pitchside'
import { GAME_MODES } from '@/shared/types/pitchside'

const GUEST_CITY_KEY = 'pitchside_guest_city'

function isGameMode(v: string | null): v is GameMode {
  return v === 'FOOTBALL' || v === 'FUTSAL' || v === 'CRICKET'
}

export function TournamentsPage() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const authed = Boolean(getAccessToken())
  const { user, loading: profileLoading } = useCurrentUser()
  const paramCity = params.get('city')?.trim() ?? ''
  const paramMode = params.get('gameMode')
  const gameMode: GameMode = isGameMode(paramMode) ? paramMode : 'FOOTBALL'
  const womenOnly = params.get('womenOnly') === '1'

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

  const [rows, setRows] = useState<TournamentSummary[]>([])
  const [err, setErr] = useState<string | null>(null)

  useEffect(() => {
    if (!resolvedCity) {
      setRows([])
      return
    }
    let cancelled = false
    setErr(null)
    apiGet<TournamentSummary[]>('/api/v1/tournaments', {
        city: resolvedCity,
        gameMode,
        ...(womenOnly ? { womenOnly: 'true' } : {}),
      })
      .then((list) => {
        if (!cancelled) setRows(list)
      })
      .catch((e: unknown) => {
        if (!cancelled) setErr(toFriendlyApiMessage(e, 'Failed to load'))
      })
    return () => {
      cancelled = true
    }
  }, [resolvedCity, gameMode, womenOnly])

  const buildQs = (m: GameMode, wo: boolean) => {
    const q = new URLSearchParams()
    q.set('city', resolvedCity || cityInput.trim())
    q.set('gameMode', m)
    if (wo) q.set('womenOnly', '1')
    return `?${q.toString()}`
  }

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

  return (
    <>
      <InkHeader pb="pb-12">
        <InkTitle eyebrow="CUPS" title="TOURNAMENTS" />
        <div className="mt-5 flex justify-center">
          <ModeToggle
            variant="dark"
            value={gameMode}
            onChange={(m) => navigate(`/tournaments${buildQs(m, womenOnly)}`)}
          />
        </div>
      </InkHeader>

      <PageBody>
        <div className="flex flex-wrap items-center justify-between gap-2">
          {getAccessToken() ? (
            <Link to="/tournaments/mine" className="text-xs font-semibold text-royal underline">
              My registrations
            </Link>
          ) : (
            <span className="text-xs text-charcoal/50">Log in to register a squad</span>
          )}
        </div>

        {!resolvedCity ? (
          <SurfaceCard>
            <p className="text-sm text-charcoal/60">Enter a city to browse upcoming cups.</p>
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
                  Change city
                </button>
              </>
            ) : null}
          </p>
        )}

        {resolvedCity ? (
          <div className="flex flex-wrap gap-2.5">
            {GAME_MODES.map((m) => (
              <Link
                key={m}
                to={`/tournaments${buildQs(m, womenOnly)}`}
                className={chipLinkClass(gameMode === m)}
              >
                {m === 'FOOTBALL' ? 'FOOTBALL' : m === 'FUTSAL' ? 'FUTSAL' : 'CRICKET'}
              </Link>
            ))}
            <Link to={`/tournaments${buildQs(gameMode, false)}`} className={chipLinkClass(!womenOnly)}>
              ALL FORMATS
            </Link>
            <Link to={`/tournaments${buildQs(gameMode, true)}`} className={chipLinkClass(womenOnly)}>
              WOMEN ONLY
            </Link>
          </div>
        ) : null}

        {err ? <p className="text-sm text-sport-red">{err}</p> : null}

        <ul className="space-y-3 lg:grid lg:grid-cols-2 lg:gap-4 lg:space-y-0">
          {rows.map((t) => (
            <li key={t.id}>
              <Link
                to={`/tournaments/${encodeURIComponent(t.id)}`}
                className="block rounded-3xl bg-white p-4 ring-1 ring-[color:var(--border)] shadow-sm transition hover:ring-royal/30"
              >
                <p className="font-stat text-[11px] font-bold tracking-widest text-royal">{t.gameMode}</p>
                <p className="mt-0.5 font-semibold text-ink">{t.name}</p>
                <p className="mt-1 text-xs text-charcoal/60">
                  {formatGameStart(t.startsAt)} · ₹{t.entryFeeInr} entry · {t.teamsRegistered}/{t.teamsCap}{' '}
                  teams · {t.format}
                  {t.genderFormat === 'WOMEN_ONLY' ? (
                    <span className="ml-2 rounded-full bg-violet-100 px-2 py-0.5 text-[10px] font-bold text-violet-700">
                      Women only
                    </span>
                  ) : null}
                </p>
              </Link>
            </li>
          ))}
        </ul>

        {resolvedCity && rows.length === 0 && !err ? (
          <EmptyState title="No tournaments" body="No tournaments in this city for this mode yet." />
        ) : null}
      </PageBody>
    </>
  )
}

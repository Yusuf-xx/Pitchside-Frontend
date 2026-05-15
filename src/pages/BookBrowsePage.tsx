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
import type { GameMode, TurfSummary } from '@/shared/types/pitchside'
import { GAME_MODES } from '@/shared/types/pitchside'

const GUEST_CITY_KEY = 'pitchside_guest_city'

function isGameMode(v: string | null): v is GameMode {
  return v === 'FOOTBALL' || v === 'FUTSAL' || v === 'CRICKET'
}

export function BookBrowsePage() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const authed = Boolean(getAccessToken())
  const { user, loading: profileLoading } = useCurrentUser()
  const paramCity = params.get('city')?.trim() ?? ''
  const paramMode = params.get('gameMode')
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

  const [turfs, setTurfs] = useState<TurfSummary[]>([])
  const [err, setErr] = useState<string | null>(null)

  useEffect(() => {
    if (!resolvedCity) {
      setTurfs([])
      return
    }
    let cancelled = false
    setErr(null)
    apiGet<TurfSummary[]>('/api/v1/turfs', { city: resolvedCity, gameMode })
      .then((rows) => {
        if (!cancelled) setTurfs(rows)
      })
      .catch((e: unknown) => {
        if (!cancelled) setErr(toFriendlyApiMessage(e, 'Failed to load turfs'))
      })
    return () => {
      cancelled = true
    }
  }, [resolvedCity, gameMode])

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

  const modeHref = (m: GameMode) =>
    `/book?city=${encodeURIComponent(resolvedCity || cityInput.trim())}&gameMode=${m}`

  return (
    <>
      <InkHeader pb="pb-12">
        <InkTitle eyebrow="BOOK" title="BOOK A TURF" />
        <div className="mt-5 flex justify-center">
          <ModeToggle variant="dark" value={gameMode} onChange={(m) => navigate(modeHref(m))} />
        </div>
      </InkHeader>

      <PageBody>
        <div className="flex flex-wrap items-center justify-between gap-2">
          {getAccessToken() ? (
            <Link to="/book/mine" className="text-xs font-semibold text-royal underline">
              My bookings
            </Link>
          ) : (
            <span className="text-xs text-charcoal/50">Log in to manage bookings</span>
          )}
        </div>

        {!resolvedCity ? (
          <SurfaceCard>
            <p className="text-sm text-charcoal/60">Enter a city to see partner turfs.</p>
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
              <Link key={m} to={modeHref(m)} className={chipLinkClass(gameMode === m)}>
                {m === 'FOOTBALL' ? 'FOOTBALL' : m === 'FUTSAL' ? 'FUTSAL' : 'CRICKET'}
              </Link>
            ))}
          </div>
        ) : null}

        {err ? <p className="text-sm text-sport-red">{err}</p> : null}

        <ul className="space-y-3 lg:grid lg:grid-cols-2 lg:gap-4 lg:space-y-0">
          {turfs.map((t) => (
            <li key={t.id}>
              <Link
                to={`/book/turf/${encodeURIComponent(t.id)}`}
                className="block rounded-3xl bg-white p-4 ring-1 ring-[color:var(--border)] shadow-sm transition hover:ring-royal/30"
              >
                <p className="font-semibold text-ink">{t.name}</p>
                <p className="mt-1 text-xs text-charcoal/60">
                  {t.area} · ₹{t.priceInrPerHour}/hr · {t.modes.join(', ')}
                </p>
                <p className="mt-1 text-xs text-charcoal/45">{t.availabilityNote}</p>
              </Link>
            </li>
          ))}
        </ul>

        {resolvedCity && turfs.length === 0 && !err ? (
          <EmptyState title="No turfs" body="No turfs in this city for this mode yet." />
        ) : null}

        <p className="mt-8 text-center text-xs text-charcoal/45">
          Run a venue?{' '}
          <Link to="/partners/turf?source=BOOK_PAGE" className="font-semibold text-royal underline">
            Partner with Pitchside
          </Link>
        </p>
      </PageBody>
    </>
  )
}

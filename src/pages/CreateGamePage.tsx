import { type FormEvent, useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { PageBody, PageHeader } from '@/components/layout/PageHeader'
import { PitchButton } from '@/components/ui/PitchButton'
import { PitchInput, PitchLabel, PitchSelect } from '@/components/ui/PitchInput'
import { SurfaceCard } from '@/components/ui/SurfaceCard'
import { apiPost } from '@/shared/api/http'
import { useCurrentUser } from '@/shared/auth/CurrentUserContext'
import { toFriendlyApiMessage } from '@/shared/lib/api-errors'
import type { GameMode, GameSummary } from '@/shared/types/pitchside'
import { GAME_MODES } from '@/shared/types/pitchside'

function localDatetimeDefault(): string {
  const d = new Date()
  d.setHours(d.getHours() + 3, 0, 0, 0)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

export function CreateGamePage() {
  const navigate = useNavigate()
  const { user, loading: profileLoading } = useCurrentUser()
  const [gameMode, setGameMode] = useState<GameMode>('FOOTBALL')
  const [title, setTitle] = useState('')
  const [venueName, setVenueName] = useState('')
  const [city, setCity] = useState('')
  const [startsAt, setStartsAt] = useState(localDatetimeDefault)
  const [maxPlayers, setMaxPlayers] = useState(10)
  const [minPlayersToConfirm, setMinPlayersToConfirm] = useState(10)
  const [confirmDeadlineAt, setConfirmDeadlineAt] = useState('')
  const [genderFormat, setGenderFormat] = useState<'OPEN' | 'WOMEN_ONLY' | 'MIXED'>('OPEN')
  const [mixedMinWomenOnField, setMixedMinWomenOnField] = useState(2)
  const [footballVenueSubFormat, setFootballVenueSubFormat] = useState<string>('')
  const [skillLevel, setSkillLevel] = useState('INTERMEDIATE')
  const [priceInrPerPlayer, setPriceInrPerPlayer] = useState(150)
  const [submitErr, setSubmitErr] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (!user) return
    setGameMode(user.primaryMode)
    if (user.city && user.city !== 'TBD') setCity(user.city)
  }, [user])

  if (profileLoading && !user) {
    return (
      <>
        <PageHeader title="Create a game" backTo="/games" />
        <PageBody>
          <p className="text-sm text-charcoal/60">Loading…</p>
        </PageBody>
      </>
    )
  }

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setSubmitErr(null)
    setLoading(true)
    try {
      const iso = new Date(startsAt).toISOString()
      const created = await apiPost<GameSummary, Record<string, unknown>>('/api/v1/games', {
        gameMode,
        title: title.trim(),
        venueName: venueName.trim(),
        city: city.trim(),
        startsAt: iso,
        maxPlayers,
        minPlayersToConfirm: Math.min(Math.max(2, minPlayersToConfirm), maxPlayers),
        ...(confirmDeadlineAt.trim()
          ? { confirmDeadlineAt: new Date(confirmDeadlineAt).toISOString() }
          : {}),
        genderFormat,
        ...(genderFormat === 'MIXED' ? { mixedMinWomenOnField } : {}),
        ...(gameMode === 'FOOTBALL' && footballVenueSubFormat
          ? { footballVenueSubFormat }
          : {}),
        skillLevel: skillLevel.trim(),
        priceInrPerPlayer,
        isPublic: true,
      })
      navigate(`/games/${created.id}`, { replace: true })
    } catch (err: unknown) {
      setSubmitErr(toFriendlyApiMessage(err, 'Could not create game'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      <PageHeader title="Create a game" backTo="/games" />
      <PageBody>
        {!user?.onboardingCompleted ? (
          <SurfaceCard className="mb-4 border-amber-500/35 bg-amber-500/[0.07]">
            <p className="text-sm text-charcoal/80">
              Finish{' '}
              <Link to="/onboarding" className="font-semibold text-royal underline">
                onboarding
              </Link>{' '}
              so your profile is ready for hosting.
            </p>
          </SurfaceCard>
        ) : null}

        <SurfaceCard>
          <form onSubmit={(e) => void onSubmit(e)} className="space-y-4">
            <div>
              <PitchLabel>Mode</PitchLabel>
              <PitchSelect
                value={gameMode}
                onChange={(e) => setGameMode(e.target.value as GameMode)}
                className="mt-1"
              >
                {GAME_MODES.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </PitchSelect>
            </div>
            <div>
              <PitchLabel>Title</PitchLabel>
              <PitchInput
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Sunday 5v5 — Koramangala"
                className="mt-1"
              />
            </div>
            <div>
              <PitchLabel>Venue</PitchLabel>
              <PitchInput
                required
                value={venueName}
                onChange={(e) => setVenueName(e.target.value)}
                className="mt-1"
              />
            </div>
            <div>
              <PitchLabel>City</PitchLabel>
              <PitchInput
                required
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="mt-1"
              />
            </div>
            <div>
              <PitchLabel>Starts</PitchLabel>
              <PitchInput
                type="datetime-local"
                required
                value={startsAt}
                onChange={(e) => setStartsAt(e.target.value)}
                className="mt-1"
              />
            </div>
            <div>
              <PitchLabel>Max players</PitchLabel>
              <PitchInput
                type="number"
                min={2}
                required
                value={maxPlayers}
                onChange={(e) => {
                  const v = Number(e.target.value)
                  setMaxPlayers(v)
                  setMinPlayersToConfirm((m) => Math.min(m, v))
                }}
                className="mt-1"
              />
            </div>
            <div>
              <PitchLabel>Confirm when N players join (min threshold)</PitchLabel>
              <PitchInput
                type="number"
                min={2}
                max={maxPlayers}
                required
                value={minPlayersToConfirm}
                onChange={(e) => setMinPlayersToConfirm(Number(e.target.value))}
                className="mt-1"
              />
            </div>
            <div>
              <PitchLabel>Confirm deadline (optional, local time)</PitchLabel>
              <PitchInput
                type="datetime-local"
                value={confirmDeadlineAt}
                onChange={(e) => setConfirmDeadlineAt(e.target.value)}
                className="mt-1"
              />
            </div>
            <div>
              <PitchLabel>Gender format</PitchLabel>
              <PitchSelect
                value={genderFormat}
                onChange={(e) => setGenderFormat(e.target.value as typeof genderFormat)}
                className="mt-1"
              >
                <option value="OPEN">Open</option>
                <option value="WOMEN_ONLY">Women only</option>
                <option value="MIXED">Mixed</option>
              </PitchSelect>
            </div>
            {genderFormat === 'MIXED' ? (
              <div>
                <PitchLabel>Women per side (min)</PitchLabel>
                <PitchInput
                  type="number"
                  min={1}
                  max={5}
                  value={mixedMinWomenOnField}
                  onChange={(e) => setMixedMinWomenOnField(Number(e.target.value))}
                  className="mt-1"
                />
              </div>
            ) : null}
            {gameMode === 'FOOTBALL' ? (
              <div>
                <PitchLabel>Venue sub-format</PitchLabel>
                <PitchSelect
                  value={footballVenueSubFormat}
                  onChange={(e) => setFootballVenueSubFormat(e.target.value)}
                  className="mt-1"
                >
                  <option value="">—</option>
                  <option value="CAGE">Cage</option>
                  <option value="ROOFTOP">Rooftop</option>
                  <option value="BEACH">Beach</option>
                  <option value="STREET_GULLY">Street / gully</option>
                  <option value="BOX">Box</option>
                </PitchSelect>
              </div>
            ) : null}
            <div>
              <PitchLabel>Skill level</PitchLabel>
              <PitchInput
                required
                value={skillLevel}
                onChange={(e) => setSkillLevel(e.target.value)}
                placeholder="BEGINNER | CASUAL | INTERMEDIATE | …"
                className="mt-1"
              />
            </div>
            <div>
              <PitchLabel>₹ / player</PitchLabel>
              <PitchInput
                type="number"
                min={0}
                required
                value={priceInrPerPlayer}
                onChange={(e) => setPriceInrPerPlayer(Number(e.target.value))}
                className="mt-1"
              />
            </div>

            {submitErr ? <p className="text-sm text-sport-red">{submitErr}</p> : null}

            <PitchButton type="submit" variant="royal" fullWidth disabled={loading}>
              {loading ? 'Creating…' : 'Publish game'}
            </PitchButton>
          </form>
        </SurfaceCard>
      </PageBody>
    </>
  )
}

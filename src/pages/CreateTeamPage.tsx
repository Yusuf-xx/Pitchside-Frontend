import { type FormEvent, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { PageBody, PageHeader } from '@/components/layout/PageHeader'
import { PitchButton } from '@/components/ui/PitchButton'
import { PitchInput, PitchLabel, PitchSelect } from '@/components/ui/PitchInput'
import { SurfaceCard } from '@/components/ui/SurfaceCard'
import { apiPost } from '@/shared/api/http'
import { useCurrentUser } from '@/shared/auth/CurrentUserContext'
import { toFriendlyApiMessage } from '@/shared/lib/api-errors'
import type { GameMode, TeamDetail } from '@/shared/types/pitchside'
import { GAME_MODES } from '@/shared/types/pitchside'

export function CreateTeamPage() {
  const navigate = useNavigate()
  const { user, loading: profileLoading } = useCurrentUser()
  const [name, setName] = useState('')
  const [city, setCity] = useState('')
  const [gameMode, setGameMode] = useState<GameMode>('FOOTBALL')
  const [kitColorHex, setKitColorHex] = useState('#1A56DB')
  const [err, setErr] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (!user) return
    setGameMode(user.primaryMode)
    if (user.city && user.city !== 'TBD') setCity(user.city)
  }, [user])

  if (profileLoading && !user) {
    return (
      <>
        <PageHeader title="Create squad" backTo="/teams" />
        <PageBody>
          <p className="text-sm text-charcoal/60">Loading…</p>
        </PageBody>
      </>
    )
  }

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setErr(null)
    setLoading(true)
    try {
      const body: Record<string, unknown> = {
        name: name.trim(),
        city: city.trim(),
        gameMode,
      }
      if (kitColorHex.trim()) body.kitColorHex = kitColorHex.trim()
      const created = await apiPost<TeamDetail, Record<string, unknown>>('/api/v1/teams', body)
      navigate(`/teams/${encodeURIComponent(created.id)}`, { replace: true })
    } catch (e: unknown) {
      setErr(toFriendlyApiMessage(e, 'Could not create squad'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      <PageHeader title="Create squad" backTo="/teams" />
      <PageBody>
        <SurfaceCard>
          <form onSubmit={(e) => void onSubmit(e)} className="space-y-4">
            <div>
              <PitchLabel>Squad name</PitchLabel>
              <PitchInput
                required
                minLength={2}
                maxLength={60}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. South End FC"
                className="mt-1"
              />
            </div>
            <div>
              <PitchLabel>City</PitchLabel>
              <PitchInput
                required
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="e.g. Bengaluru"
                className="mt-1"
              />
            </div>
            <div>
              <PitchLabel>Primary mode</PitchLabel>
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
              <PitchLabel>Kit accent (#RRGGBB)</PitchLabel>
              <PitchInput
                value={kitColorHex}
                onChange={(e) => setKitColorHex(e.target.value)}
                pattern="^#[0-9A-Fa-f]{6}$"
                className="mt-1"
              />
            </div>
            {err ? <p className="text-sm text-sport-red">{err}</p> : null}
            <PitchButton type="submit" variant="royal" fullWidth disabled={loading}>
              {loading ? 'Creating…' : 'Create squad'}
            </PitchButton>
          </form>
        </SurfaceCard>
      </PageBody>
    </>
  )
}

import { type FormEvent, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { InkHeader } from '@/components/layout/InkHeader'
import { InkTitle } from '@/components/layout/InkTitle'
import { PageBody } from '@/components/layout/PageHeader'
import { PitchButton } from '@/components/ui/PitchButton'
import { PitchInput } from '@/components/ui/PitchInput'
import { EmptyState, SurfaceCard } from '@/components/ui/SurfaceCard'
import { apiGet, apiPost } from '@/shared/api/http'
import { toFriendlyApiMessage } from '@/shared/lib/api-errors'
import { getAccessToken } from '@/shared/auth/token-storage'

import type { SquadSummary } from '@/shared/types/pitchside'

export function SquadsPage() {
  const authed = Boolean(getAccessToken())
  const [rows, setRows] = useState<SquadSummary[]>([])
  const [err, setErr] = useState<string | null>(null)
  const [name, setName] = useState('')
  const [city, setCity] = useState('')
  const [busy, setBusy] = useState(false)

  const load = () => {
    if (!authed) return
    setErr(null)
    return apiGet<SquadSummary[]>('/api/v1/squads/mine')
      .then(setRows)
      .catch((e: unknown) => setErr(toFriendlyApiMessage(e, 'Could not load squads')))
  }

  useEffect(() => {
    void load()
  }, [authed])

  const onCreate = async (e: FormEvent) => {
    e.preventDefault()
    if (!authed) return
    setBusy(true)
    setErr(null)
    try {
      const created = await apiPost<SquadSummary, { name: string; city: string }>('/api/v1/squads', {
        name: name.trim(),
        city: city.trim(),
      })
      setName('')
      setCity('')
      setRows((prev) => [created, ...prev])
    } catch (e: unknown) {
      setErr(toFriendlyApiMessage(e, 'Create failed'))
    } finally {
      setBusy(false)
    }
  }

  if (!authed) {
    return (
      <>
        <InkHeader pb="pb-7">
          <InkTitle eyebrow="MATCHDAY" title="SQUADS" />
        </InkHeader>
        <PageBody>
          <SurfaceCard>
            <p className="text-sm text-charcoal/70">
              <Link className="font-semibold text-royal underline" to="/login">
                Sign in
              </Link>{' '}
              to manage casual squads for game invites.
            </p>
          </SurfaceCard>
        </PageBody>
      </>
    )
  }

  return (
    <>
      <InkHeader pb="pb-7">
        <InkTitle eyebrow="MATCHDAY" title="SQUADS" />
      </InkHeader>

      <PageBody>
        <p className="mb-4 text-xs font-stat font-bold tracking-wider text-charcoal/55">
          Casual friend groups — not tournament teams. Save a phone under Privacy settings so captains can find you by
          number.
        </p>

        <SurfaceCard className="mb-6">
          <h2 className="font-display text-lg tracking-wide text-ink">Create squad</h2>
          <form onSubmit={(e) => void onCreate(e)} className="mt-4 space-y-3">
            <PitchInput
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Squad name"
            />
            <PitchInput required value={city} onChange={(e) => setCity(e.target.value)} placeholder="City" />
            {err ? <p className="text-xs text-sport-red">{err}</p> : null}
            <PitchButton type="submit" variant="royal" fullWidth disabled={busy}>
              {busy ? 'Creating…' : 'Create'}
            </PitchButton>
          </form>
        </SurfaceCard>

        <ul className="space-y-3">
          {rows.map((s) => (
            <li key={s.id}>
              <Link to={`/squads/${encodeURIComponent(s.id)}`}>
                <SurfaceCard className="transition hover:ring-2 hover:ring-royal/30">
                  <p className="font-stat text-[11px] font-bold tracking-widest text-charcoal/50">SQUAD</p>
                  <p className="mt-1 font-medium text-charcoal">{s.name}</p>
                  <p className="mt-1 font-stat text-xs font-bold tracking-wider text-charcoal/55">
                    {s.city} · {s.memberCount} members
                  </p>
                </SurfaceCard>
              </Link>
            </li>
          ))}
        </ul>
        {rows.length === 0 && !err ? (
          <div className="mt-4">
            <EmptyState title="No squads yet" />
          </div>
        ) : null}
      </PageBody>
    </>
  )
}

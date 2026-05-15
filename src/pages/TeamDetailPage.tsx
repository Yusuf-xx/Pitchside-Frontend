import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { PageBody, PageHeader } from '@/components/layout/PageHeader'
import { PitchButton } from '@/components/ui/PitchButton'
import { SurfaceCard } from '@/components/ui/SurfaceCard'
import { SectionHeader } from '@/components/ui/SectionHeader'
import { apiGet, apiPost } from '@/shared/api/http'
import { useCurrentUser } from '@/shared/auth/CurrentUserContext'
import { toFriendlyApiMessage } from '@/shared/lib/api-errors'
import { getAccessToken } from '@/shared/auth/token-storage'
import type { TeamDetail } from '@/shared/types/pitchside'

export function TeamDetailPage() {
  const { id } = useParams<{ id: string }>()
  const [team, setTeam] = useState<TeamDetail | null>(null)
  const [err, setErr] = useState<string | null>(null)
  const [joinErr, setJoinErr] = useState<string | null>(null)
  const [joining, setJoining] = useState(false)
  const authed = Boolean(getAccessToken())
  const { user } = useCurrentUser()
  const myUserId = authed ? user?.userId ?? null : null

  const loadTeam = useCallback(() => {
    if (!id) return Promise.resolve()
    setErr(null)
    return apiGet<TeamDetail>(`/api/v1/teams/${encodeURIComponent(id)}`)
      .then(setTeam)
      .catch((e: unknown) => {
        setTeam(null)
        setErr(toFriendlyApiMessage(e, 'Not found'))
      })
  }, [id])

  useEffect(() => {
    void loadTeam()
  }, [loadTeam])

  const onJoin = async () => {
    if (!id) return
    setJoinErr(null)
    setJoining(true)
    try {
      const updated = await apiPost<TeamDetail, Record<string, unknown>>(
        `/api/v1/teams/${encodeURIComponent(id)}/join`,
        {},
      )
      setTeam(updated)
    } catch (e: unknown) {
      setJoinErr(toFriendlyApiMessage(e, 'Could not join'))
    } finally {
      setJoining(false)
    }
  }

  const isMember =
    authed && myUserId != null && team != null && team.members.some((m) => m.userId === myUserId)

  if (!id) {
    return (
      <>
        <PageHeader title="Squad" backTo="/teams" />
        <PageBody>
          <p className="text-sm text-charcoal/70">Missing squad id.</p>
        </PageBody>
      </>
    )
  }

  return (
    <>
      <PageHeader title={team?.name ?? 'Squad'} backTo="/teams" />
      <PageBody>
        {err ? <p className="mb-3 text-sm text-sport-red">{err}</p> : null}
        {team ? (
          <SurfaceCard>
            <article>
              <p className="font-stat text-[11px] font-bold tracking-widest text-charcoal/55">{team.gameMode}</p>
              <h1 className="mt-1 font-display text-xl tracking-wide text-ink">{team.name}</h1>
              <p className="mt-2 text-sm text-charcoal/70">{team.city}</p>
              {team.kitColorHex ? (
                <p className="mt-2 flex items-center gap-2 text-xs text-charcoal/60">
                  Kit accent
                  <span
                    className="inline-block h-5 w-5 rounded border border-[color:var(--border)]"
                    style={{ backgroundColor: team.kitColorHex }}
                    title={team.kitColorHex}
                  />
                  {team.kitColorHex}
                </p>
              ) : null}
              <p className="mt-3 text-sm text-charcoal/80">
                Squad OVR <span className="font-semibold text-ink">{team.teamOvr}</span> · {team.memberCount}{' '}
                players
                {team.isCaptain ? (
                  <span className="ml-2 text-xs font-semibold text-gold"> · You are captain</span>
                ) : null}
              </p>
              <p className="mt-1 text-xs text-charcoal/55">
                Record W {team.wins} · L {team.losses} · D {team.draws} (updated when match results sync)
              </p>

              <SectionHeader title="Roster" inset className="mt-6" />

              <ul className="mt-2 space-y-2">
                {team.members.map((m) => (
                  <li
                    key={m.userId}
                    className="flex items-center justify-between rounded-2xl border border-[color:var(--border)] bg-sky-tint/40 px-3 py-2 text-sm"
                  >
                    <span className="font-medium text-charcoal">{m.displayName}</span>
                    <span className="text-xs text-charcoal/55">
                      {m.role}
                      {m.ovr != null ? ` · OVR ${m.ovr}` : ''}
                    </span>
                  </li>
                ))}
              </ul>

              {authed && !isMember ? (
                <div className="mt-6 border-t border-[color:var(--border)] pt-4">
                  <PitchButton
                    type="button"
                    variant="royal"
                    fullWidth
                    disabled={joining}
                    onClick={() => void onJoin()}
                  >
                    {joining ? 'Joining…' : 'Join this squad'}
                  </PitchButton>
                  {joinErr ? <p className="mt-2 text-sm text-sport-red">{joinErr}</p> : null}
                </div>
              ) : null}
              {!authed ? (
                <p className="mt-6 text-sm text-charcoal/65">
                  <Link to="/login" className="font-semibold text-royal underline">
                    Log in
                  </Link>{' '}
                  to join this roster.
                </p>
              ) : null}
            </article>
          </SurfaceCard>
        ) : !err ? (
          <p className="text-sm text-charcoal/60">Loading…</p>
        ) : null}
      </PageBody>
    </>
  )
}

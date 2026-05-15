import { type FormEvent, useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { PageBody, PageHeader } from '@/components/layout/PageHeader'
import { PitchButton } from '@/components/ui/PitchButton'
import { PitchInput, PitchLabel } from '@/components/ui/PitchInput'
import { SurfaceCard } from '@/components/ui/SurfaceCard'
import { SectionHeader } from '@/components/ui/SectionHeader'
import { apiGet, apiPost } from '@/shared/api/http'
import { useCurrentUser } from '@/shared/auth/CurrentUserContext'
import { toFriendlyApiMessage } from '@/shared/lib/api-errors'
import { formatGameStart } from '@/shared/lib/datetime'
import { getAccessToken } from '@/shared/auth/token-storage'
import type { PlayerSearchResult, SquadSummary } from '@/shared/types/pitchside'

const MIN_INVITE = 5
const MAX_MEMBERS = 20

export function SquadDetailPage() {
  const { id } = useParams<{ id: string }>()
  const authed = Boolean(getAccessToken())
  const { user: me } = useCurrentUser()
  const [squad, setSquad] = useState<SquadSummary | null>(null)
  const [err, setErr] = useState<string | null>(null)
  const [loadSquad, setLoadSquad] = useState(true)

  const [q, setQ] = useState('')
  const [searching, setSearching] = useState(false)
  const [hits, setHits] = useState<PlayerSearchResult[]>([])
  const [phoneOnly, setPhoneOnly] = useState('')
  const [addBusy, setAddBusy] = useState(false)
  const [addErr, setAddErr] = useState<string | null>(null)
  const [addOk, setAddOk] = useState<string | null>(null)

  const reloadSquad = useCallback(() => {
    if (!id || !authed) return Promise.resolve()
    setLoadSquad(true)
    setErr(null)
    return apiGet<SquadSummary>(`/api/v1/squads/${encodeURIComponent(id)}`)
      .then(setSquad)
      .catch((e: unknown) => {
        setSquad(null)
        setErr(toFriendlyApiMessage(e, 'Not found'))
      })
      .finally(() => setLoadSquad(false))
  }, [id, authed])

  useEffect(() => {
    void reloadSquad()
  }, [reloadSquad])

  useEffect(() => {
    if (!authed || q.trim().length < 2) {
      setHits([])
      return
    }
    let cancelled = false
    const t = window.setTimeout(() => {
      setSearching(true)
      apiGet<PlayerSearchResult[]>('/api/v1/users/search', { q: q.trim() })
        .then((r) => {
          if (!cancelled) setHits(r)
        })
        .catch(() => {
          if (!cancelled) setHits([])
        })
        .finally(() => {
          if (!cancelled) setSearching(false)
        })
    }, 380)
    return () => {
      cancelled = true
      window.clearTimeout(t)
    }
  }, [q, authed])

  const isCaptain = Boolean(squad && me && squad.captainUserId === me.userId)
  const canInviteSquad = (squad?.memberCount ?? 0) >= MIN_INVITE

  const addByUserId = async (userId: string) => {
    if (!id || !isCaptain || addBusy) return
    setAddBusy(true)
    setAddErr(null)
    setAddOk(null)
    try {
      const updated = await apiPost<SquadSummary, { userId: string }>(
        `/api/v1/squads/${encodeURIComponent(id)}/members`,
        {
          userId,
        },
      )
      setSquad(updated)
      setQ('')
      setHits([])
      setAddOk('Player added to the squad.')
    } catch (e: unknown) {
      setAddErr(toFriendlyApiMessage(e, 'Could not add'))
    } finally {
      setAddBusy(false)
    }
  }

  const onAddByPhone = async (e: FormEvent) => {
    e.preventDefault()
    if (!id || !isCaptain || addBusy) return
    const p = phoneOnly.trim()
    if (!p.startsWith('+')) {
      setAddErr('Use full international format starting with + (e.g. +919876543210).')
      return
    }
    setAddBusy(true)
    setAddErr(null)
    setAddOk(null)
    try {
      const updated = await apiPost<SquadSummary, { invitedPhone: string }>(
        `/api/v1/squads/${encodeURIComponent(id)}/members`,
        { invitedPhone: p },
      )
      setSquad(updated)
      setPhoneOnly('')
      setAddOk('Player found by phone and added.')
    } catch (e: unknown) {
      setAddErr(toFriendlyApiMessage(e, 'Could not add by phone'))
    } finally {
      setAddBusy(false)
    }
  }

  return (
    <>
      <PageHeader title="Squad" backTo="/squads" />
      <PageBody>
        {err ? <p className="mb-3 text-sm text-sport-red">{err}</p> : null}
        {loadSquad && !squad ? <p className="text-sm text-charcoal/60">Loading…</p> : null}
        {squad ? (
          <div className="space-y-4">
            <SurfaceCard className="flex gap-3 bg-gradient-to-br from-sky-tint to-white">
              {squad.stats?.mostActiveMemberPhotoUrl ? (
                <img
                  src={squad.stats.mostActiveMemberPhotoUrl}
                  alt=""
                  className="h-20 w-20 shrink-0 rounded-xl object-cover ring-1 ring-[color:var(--border)]"
                />
              ) : (
                <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-xl bg-confirm/15 text-2xl text-confirm">
                  👥
                </div>
              )}
              <div className="min-w-0 flex-1">
                <p className="font-stat text-[11px] font-bold tracking-wider text-charcoal/50">Squad card</p>
                <h1 className="mt-1 font-display text-xl tracking-wide text-ink">{squad.name}</h1>
                <p className="mt-1 font-stat text-sm font-bold tracking-wider text-charcoal/65">
                  {squad.city} · {squad.memberCount}/{MAX_MEMBERS} members
                </p>
                {squad.stats ? (
                  <p className="mt-2 font-stat text-xs font-bold tracking-wider text-charcoal/55">
                    Games together: <span className="text-ink">{squad.stats.gamesTogether}</span>
                    {squad.stats.winRatePctApprox != null ? (
                      <>
                        {' '}
                        · Win rate (same-side): <span className="text-confirm">{squad.stats.winRatePctApprox}%</span>
                      </>
                    ) : null}
                    {squad.stats.mostActiveMemberDisplayName ? (
                      <>
                        {' '}
                        · MVP:{' '}
                        <span className="text-ink">
                          {squad.stats.mostActiveMemberDisplayName} ({squad.stats.mostActiveMemberGames})
                        </span>
                      </>
                    ) : null}
                  </p>
                ) : null}
              </div>
            </SurfaceCard>

            {!canInviteSquad ? (
              <SurfaceCard className="border-amber-500/35 bg-amber-500/[0.08]">
                <p className="text-xs text-amber-900/90">
                  Add players until you reach {MIN_INVITE} members — then you can use &quot;Invite squad&quot; from a game you
                  host.
                </p>
              </SurfaceCard>
            ) : (
              <SurfaceCard className="border-confirm/30 bg-confirm/5">
                <p className="text-xs text-charcoal/80">
                  This squad can be pinged from game details while the game is still filling up.
                </p>
              </SurfaceCard>
            )}

            {isCaptain ? (
              <SurfaceCard className="space-y-3">
                <SectionHeader title="Add members" inset />
                <p className="font-stat text-[11px] font-bold tracking-wider text-charcoal/55">
                  Search by display name or paste a user id. Friends can save an E.164 phone in Privacy so you can add them
                  by number.
                </p>
                <PitchInput
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder="Search players…"
                />
                {searching ? (
                  <p className="font-stat text-[11px] font-bold tracking-wider text-charcoal/45">Searching…</p>
                ) : null}
                {hits.length > 0 ? (
                  <ul className="max-h-48 space-y-1 overflow-y-auto rounded-2xl border border-[color:var(--border)] bg-sky-tint/40 p-2">
                    {hits.map((h) => (
                      <li key={h.userId} className="flex items-center justify-between gap-2 text-sm">
                        <div className="min-w-0">
                          <p className="truncate font-medium text-charcoal">{h.displayName}</p>
                          <p className="truncate font-stat text-[10px] font-bold tracking-wider text-charcoal/45">
                            {h.city} · {h.primaryMode}
                          </p>
                        </div>
                        <PitchButton
                          type="button"
                          variant="royal"
                          className="!px-2 !py-1 font-stat !text-[11px]"
                          disabled={addBusy || h.userId === me?.userId}
                          onClick={() => void addByUserId(h.userId)}
                        >
                          Add
                        </PitchButton>
                      </li>
                    ))}
                  </ul>
                ) : null}
                <form onSubmit={(e) => void onAddByPhone(e)} className="space-y-3 border-t border-[color:var(--border)] pt-3">
                  <div>
                    <PitchLabel>Or add by registered phone (E.164)</PitchLabel>
                    <PitchInput
                      value={phoneOnly}
                      onChange={(e) => setPhoneOnly(e.target.value)}
                      placeholder="+919876543210"
                      className="mt-2"
                    />
                  </div>
                  <PitchButton
                    type="submit"
                    variant="outline"
                    fullWidth
                    disabled={addBusy || phoneOnly.trim().length < 8}
                  >
                    {addBusy ? 'Adding…' : 'Add by phone'}
                  </PitchButton>
                </form>
                {addErr ? <p className="font-stat text-xs font-bold tracking-wider text-sport-red">{addErr}</p> : null}
                {addOk ? <p className="font-stat text-xs font-bold tracking-wider text-confirm">{addOk}</p> : null}
              </SurfaceCard>
            ) : null}

            <section>
              <SectionHeader title="Members" inset />
              <ul className="mt-3 space-y-2 text-sm">
                {squad.members.map((m) => (
                  <li
                    key={m.userId}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[color:var(--border)] bg-sky-tint/35 px-2 py-2"
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      <Link
                        to={`/u/${encodeURIComponent(m.userId)}`}
                        className="truncate font-medium text-royal underline-offset-2 hover:underline"
                      >
                        {m.displayName}
                      </Link>
                      {m.userId === squad.captainUserId ? (
                        <span className="font-stat text-[10px] font-bold uppercase tracking-wider text-gold">
                          Captain
                        </span>
                      ) : null}
                    </div>
                    {m.invitedPhone ? (
                      <span className="font-stat text-[10px] font-bold tracking-wider text-charcoal/40">via phone</span>
                    ) : null}
                  </li>
                ))}
              </ul>
            </section>

            {squad.upcomingGames && squad.upcomingGames.length > 0 ? (
              <section>
                <SectionHeader title="Upcoming" inset />
                <ul className="mt-3 space-y-2">
                  {squad.upcomingGames.map((g) => (
                    <li key={g.id}>
                      <Link to={`/games/${g.id}`}>
                        <SurfaceCard padding="sm" className="transition hover:ring-2 hover:ring-royal/25">
                          <span className="font-medium text-charcoal">{g.title}</span>
                          <span className="mt-1 block font-stat text-xs font-bold tracking-wider text-charcoal/55">
                            {g.venueName} · {formatGameStart(g.startsAt)} · {g.lifecycleState}
                          </span>
                        </SurfaceCard>
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}

            {squad.pastGamesTogether && squad.pastGamesTogether.length > 0 ? (
              <section>
                <SectionHeader title="Past together" inset />
                <ul className="mt-3 space-y-2">
                  {squad.pastGamesTogether.map((g) => (
                    <li key={g.id}>
                      <Link to={`/games/${g.id}`}>
                        <SurfaceCard padding="sm" className="transition hover:ring-2 hover:ring-royal/25">
                          <span className="text-sm font-medium text-charcoal/85">{g.title}</span>
                          <span className="mt-1 block font-stat text-xs font-bold tracking-wider text-charcoal/50">
                            {formatGameStart(g.startsAt)}
                          </span>
                        </SurfaceCard>
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}
          </div>
        ) : null}
      </PageBody>
    </>
  )
}

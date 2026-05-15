import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { HostBalancedTeamsEditor } from '@/features/games/HostBalancedTeamsEditor'
import { GameRecordPanel } from '@/features/games/game-record/GameRecordPanel'
import { PageBody, PageHeader } from '@/components/layout/PageHeader'
import { PitchButton } from '@/components/ui/PitchButton'
import { PitchSelect } from '@/components/ui/PitchInput'
import { ProgressBar } from '@/components/ui/ProgressBar'
import { SurfaceCard } from '@/components/ui/SurfaceCard'
import { apiGet, apiPatch, apiPost } from '@/shared/api/http'
import { toFriendlyApiMessage } from '@/shared/lib/api-errors'
import { getAccessToken } from '@/shared/auth/token-storage'
import { formatGameStart } from '@/shared/lib/datetime'
import type { GameSummary, SquadSummary } from '@/shared/types/pitchside'

function lifecycleBadge(state: string | undefined) {
  const s = state ?? 'OPEN'
  if (s === 'CONFIRMED')
    return { label: 'Game on', className: 'border-confirm/45 bg-confirm/15 text-ink' }
  if (s === 'CANCELLED')
    return { label: 'Cancelled', className: 'border-sport-red/45 bg-red-500/10 text-sport-red' }
  if (s === 'COMPLETED')
    return { label: 'Completed', className: 'border-[color:var(--border)] bg-sky-tint text-charcoal/70' }
  return { label: 'Open — filling', className: 'border-confirm/35 bg-confirm/12 text-charcoal' }
}

function formatCountdown(ms: number): string {
  if (ms <= 0) return 'Closed'
  const h = Math.floor(ms / 3600000)
  const m = Math.floor((ms % 3600000) / 60000)
  if (h > 72) {
    const d = Math.floor(ms / 86400000)
    return `${d}d ${h % 24}h`
  }
  if (h > 0) return `${h}h ${m}m`
  return `${Math.max(1, m)}m`
}

function ParticipantTile({
  userId,
  nameOf,
  participants,
}: {
  userId: string
  nameOf: (uid: string) => string
  participants: GameSummary['participants']
}) {
  const p = participants?.find((x) => x.userId === userId)
  const initials = (p?.displayName ?? nameOf(userId)).slice(0, 2).toUpperCase()
  return (
    <li className="flex items-center gap-2 rounded-2xl border border-[color:var(--border)] bg-sky-tint/45 px-2 py-2 text-sm text-charcoal/85">
      {p?.photoUrl ? (
        <img src={p.photoUrl} alt="" className="h-9 w-9 shrink-0 rounded-full object-cover" />
      ) : (
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-sky-tint font-stat text-[10px] font-bold text-charcoal/70">
          {initials}
        </span>
      )}
      <div className="min-w-0 flex-1">
        <p className="truncate font-medium">{p?.displayName ?? nameOf(userId)}</p>
        <p className="truncate font-stat text-[10px] font-bold tracking-wider text-charcoal/45">
          {p?.position ? `${p.position}` : '—'}
          {p?.ovr != null ? ` · OVR ${p.ovr}` : ''}
        </p>
      </div>
    </li>
  )
}

export function GameDetailPage() {
  const { id } = useParams<{ id: string }>()
  const [game, setGame] = useState<GameSummary | null>(null)
  const [squads, setSquads] = useState<SquadSummary[]>([])
  const [err, setErr] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [squadPick, setSquadPick] = useState('')
  const [statDraft, setStatDraft] = useState<Record<string, { g: string; a: string; w: string }>>({})

  const loadGame = useCallback(() => {
    if (!id) return Promise.resolve()
    setErr(null)
    return apiGet<GameSummary>(`/api/v1/games/${encodeURIComponent(id)}`).then(setGame)
  }, [id])

  useEffect(() => {
    if (!id) return
    let cancelled = false
    apiGet<GameSummary>(`/api/v1/games/${encodeURIComponent(id)}`)
      .then((g) => {
        if (!cancelled) setGame(g)
      })
      .catch((e: unknown) => {
        if (!cancelled) {
          setGame(null)
          setErr(toFriendlyApiMessage(e, 'Not found'))
        }
      })
    return () => {
      cancelled = true
    }
  }, [id])

  useEffect(() => {
    if (!getAccessToken()) return
    let cancelled = false
    apiGet<SquadSummary[]>('/api/v1/squads/mine')
      .then((r) => {
        if (!cancelled) setSquads(r)
      })
      .catch(() => {
        if (!cancelled) setSquads([])
      })
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    if (!game?.participants || !game.isHost) return
    setStatDraft((prev) => {
      const next = { ...prev }
      for (const p of game.participants!) {
        if (!next[p.userId]) next[p.userId] = { g: '', a: '', w: '' }
      }
      return next
    })
  }, [game?.id, game?.participants, game?.isHost])

  const authed = Boolean(getAccessToken())
  const startsAtMs = game ? Date.parse(game.startsAt) : NaN
  const isFuture = Number.isFinite(startsAtMs) && startsAtMs > Date.now()
  const lc = game?.lifecycleState
  const badge = lifecycleBadge(lc)
  const filled = game ? (game.spotsFilled ?? game.spotsTotal - game.spotsLeft) : 0
  const pct = game && game.spotsTotal > 0 ? Math.round((filled / game.spotsTotal) * 100) : 0

  const deadlineMs = game?.confirmDeadlineAt ? Date.parse(game.confirmDeadlineAt) : NaN
  const countdown =
    lc === 'OPEN' && Number.isFinite(deadlineMs) ? (
      <p className="mt-2 font-stat text-xs font-bold tracking-wider text-amber-800">
        Closes in <span className="font-semibold">{formatCountdown(deadlineMs - Date.now())}</span>
      </p>
    ) : null

  const womenOnly = game?.genderFormat === 'WOMEN_ONLY'
  const cardRing = womenOnly ? 'ring-2 ring-violet-400/35' : ''

  async function doJoinLeave(kind: 'join' | 'leave') {
    if (!id || busy) return
    setBusy(true)
    setErr(null)
    try {
      await apiPost<GameSummary>(`/api/v1/games/${encodeURIComponent(id)}/${kind}`, {})
      await loadGame()
    } catch (e: unknown) {
      setErr(toFriendlyApiMessage(e, 'Request failed'))
    } finally {
      setBusy(false)
    }
  }

  async function hostAction(path: string, body?: unknown) {
    if (!id || busy) return
    setBusy(true)
    setErr(null)
    try {
      if (path.endsWith('invite-squad')) {
        await apiPost<void>(`/api/v1/games/${encodeURIComponent(id)}/invite-squad`, body)
      } else if (path.includes('shuffle')) {
        const g = await apiPost<GameSummary>(`/api/v1/games/${encodeURIComponent(id)}/shuffle-teams`, {})
        setGame(g)
      } else if (path.includes('complete')) {
        const g = await apiPost<GameSummary>(`/api/v1/games/${encodeURIComponent(id)}/complete`, body)
        setGame(g)
      } else if (path.includes('attendance') && !path.includes('self')) {
        const g = await apiPatch<GameSummary>(`/api/v1/games/${encodeURIComponent(id)}/attendance`, body)
        setGame(g)
      }
      await loadGame()
    } catch (e: unknown) {
      setErr(toFriendlyApiMessage(e, 'Action failed'))
    } finally {
      setBusy(false)
    }
  }

  const showJoin =
    authed &&
    game &&
    isFuture &&
    game.spotsLeft > 0 &&
    !game.isParticipant &&
    !game.isHost &&
    lc !== 'CONFIRMED' &&
    lc !== 'CANCELLED' &&
    lc !== 'COMPLETED'

  const showLeave = authed && game && isFuture && game.isParticipant && !game.isHost && lc === 'OPEN'

  const hostTools = game?.isHost && lc === 'CONFIRMED'

  const attendanceChecklist = useMemo(() => {
    if (!game?.participants || !game.isHost || !game.hostUserId) return null
    return game.participants.filter((p) => p.userId !== game.hostUserId)
  }, [game])

  const nameOf = useCallback(
    (uid: string) => game?.participants?.find((p) => p.userId === uid)?.displayName ?? `${uid.slice(0, 8)}…`,
    [game],
  )

  const participantIdsForTeams = useMemo(() => {
    const fromParts = game?.participants?.map((p) => p.userId) ?? []
    if (fromParts.length > 0) return fromParts
    if (!game?.balancedTeams) return []
    return [...new Set([...game.balancedTeams.A, ...game.balancedTeams.B])]
  }, [game?.participants, game?.balancedTeams])

  const buildParticipantStats = useCallback(() => {
    if (!game?.participants) return []
    const rows: { userId: string; goals?: number; assists?: number; wickets?: number }[] = []
    for (const p of game.participants) {
      const d = statDraft[p.userId] ?? { g: '', a: '', w: '' }
      const goals = d.g.trim() === '' ? undefined : Number.parseInt(d.g, 10)
      const assists = d.a.trim() === '' ? undefined : Number.parseInt(d.a, 10)
      const wickets = d.w.trim() === '' ? undefined : Number.parseInt(d.w, 10)
      const has = goals !== undefined || assists !== undefined || wickets !== undefined
      if (!has) continue
      if (
        (goals !== undefined && Number.isNaN(goals)) ||
        (assists !== undefined && Number.isNaN(assists)) ||
        (wickets !== undefined && Number.isNaN(wickets))
      ) {
        continue
      }
      if (
        (goals !== undefined && (goals < 0 || goals > 99)) ||
        (assists !== undefined && (assists < 0 || assists > 99)) ||
        (wickets !== undefined && (wickets < 0 || wickets > 99))
      ) {
        continue
      }
      rows.push({
        userId: p.userId,
        ...(goals !== undefined ? { goals } : {}),
        ...(assists !== undefined ? { assists } : {}),
        ...(wickets !== undefined ? { wickets } : {}),
      })
    }
    return rows
  }, [game?.participants, statDraft])

  const canEditBalancedTeams =
    Boolean(game?.isHost && hostTools && game.balancedTeams && participantIdsForTeams.length >= 2)

  return (
    <>
      <PageHeader title="Game details" backTo="/games" />
      <PageBody>
        {err ? <p className="text-sm text-sport-red">{err}</p> : null}
        {game ? (
          <SurfaceCard className={cardRing} padding="lg">
          <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className={`rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase ${badge.className}`}>
              {badge.label}
            </span>
            {womenOnly ? (
              <span className="rounded-full border border-violet-400/50 bg-violet-500/15 px-2 py-0.5 text-[10px] font-bold uppercase text-violet-800">
                Women only 💜
              </span>
            ) : null}
            {game.hostVerified ? (
              <span className="rounded-full border border-emerald-400/40 bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-900">
                Verified host ✓
              </span>
            ) : null}
            {lc === 'CONFIRMED' ? (
              <span className="text-lg text-emerald-700" title="Locked">
                🔒
              </span>
            ) : null}
          </div>
          <p className="font-stat text-[11px] font-bold tracking-wider text-charcoal/55">{game.gameMode}</p>
          <h1 className="font-display text-xl tracking-wide text-ink">{game.title}</h1>
          <p className="text-sm text-charcoal/70">{game.venueName}</p>
          <p className="text-sm text-charcoal/60">
            {game.city} · {formatGameStart(game.startsAt)}
          </p>
          {game.beachRulesNote ? (
            <p className="mt-3 rounded-2xl border border-amber-500/35 bg-amber-500/[0.08] p-2 text-xs text-amber-950">
              {game.beachRulesNote}
            </p>
          ) : null}
          {game.mixedFormatRulesSummary ? (
            <details className="mt-3 rounded-2xl border border-[color:var(--border)] bg-sky-tint/50 p-2 text-xs text-charcoal/80">
              <summary className="cursor-pointer font-semibold text-ink">Mixed format rules</summary>
              <p className="mt-2 text-charcoal/70">{game.mixedFormatRulesSummary}</p>
            </details>
          ) : null}
          <div className="mt-4">
            <div className="flex justify-between font-stat text-xs font-bold tracking-wider text-charcoal/60">
              <span>
                {filled}/{game.spotsTotal} players
              </span>
              <span>{game.spotsLeft} spots left</span>
            </div>
            <ProgressBar value={pct} max={100} tone="confirm" className="mt-1" />
          </div>
          {countdown}
          {lc === 'CONFIRMED' && (game.isParticipant || game.isHost) ? (
            <div className="mt-4 rounded-2xl border border-confirm/40 bg-confirm/10 px-3 py-2 text-center text-sm font-semibold text-charcoal">
              Game confirmed — see your squad below
            </div>
          ) : null}
          <dl className="mt-4 space-y-2 text-sm text-charcoal/80">
            <div className="flex justify-between gap-3">
              <dt>Skill</dt>
              <dd className="font-medium text-ink">{game.skillLevel}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt>Price</dt>
              <dd className="font-medium text-ink">₹{game.priceInrPerPlayer} per player</dd>
            </div>
          </dl>
          {game.isHost ? (
            <p className="mt-4 font-stat text-xs font-bold tracking-wider text-emerald-800">You are hosting this game.</p>
          ) : null}
          {!game.isHost && game.isParticipant ? (
            <p className="mt-4 font-stat text-xs font-bold tracking-wider text-emerald-800">You are in this game.</p>
          ) : null}
          {game.urgentNeedPlayers ? (
            <p className="mt-4 rounded-2xl bg-amber-500/15 px-3 py-2 text-xs font-semibold text-amber-950">
              Host flagged this game as needing players.
            </p>
          ) : null}
          {showJoin ? (
            <PitchButton
              type="button"
              variant="royal"
              fullWidth
              disabled={busy}
              className="mt-4"
              onClick={() => void doJoinLeave('join')}
            >
              {busy ? 'Working…' : 'Join game'}
            </PitchButton>
          ) : null}
          {showLeave ? (
            <PitchButton
              type="button"
              variant="outline"
              fullWidth
              disabled={busy}
              className="mt-4"
              onClick={() => void doJoinLeave('leave')}
            >
              {busy ? 'Working…' : 'Leave game'}
            </PitchButton>
          ) : null}
          {!authed && isFuture && game.spotsLeft > 0 ? (
            <p className="mt-4 text-xs text-charcoal/65">
              <Link className="font-semibold text-royal underline" to="/login">
                Sign in
              </Link>{' '}
              to join this game.
            </p>
          ) : null}

          {game.isHost && game.attendanceQrToken && (lc === 'CONFIRMED' || lc === 'COMPLETED') ? (
            <SurfaceCard className="mt-6 bg-sky-tint/70">
              <p className="font-stat text-xs font-bold tracking-wider text-ink">Turf check-in token</p>
              <p className="mt-1 break-all font-mono text-[11px] text-emerald-800">{game.attendanceQrToken}</p>
              <p className="mt-2 font-stat text-[10px] font-bold tracking-wider text-charcoal/55">
                Players scan or paste in self check-in after kickoff.
              </p>
            </SurfaceCard>
          ) : null}

          {game.isHost && lc === 'OPEN' && squads.length > 0 ? (
            <SurfaceCard className="mt-6 space-y-2 bg-sky-tint/35">
              <p className="font-stat text-xs font-bold tracking-wider text-ink">Invite squad</p>
              <PitchSelect value={squadPick} onChange={(e) => setSquadPick(e.target.value)} className="text-sm">
                <option value="">Select squad…</option>
                {squads.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.memberCount})
                  </option>
                ))}
              </PitchSelect>
              <PitchButton
                type="button"
                variant="royal"
                fullWidth
                disabled={busy || !squadPick}
                className="!bg-violet-700 hover:brightness-105"
                onClick={() => void hostAction('invite-squad', { squadId: squadPick })}
              >
                Notify squad
              </PitchButton>
              {squadPick && (squads.find((s) => s.id === squadPick)?.memberCount ?? 0) < 5 ? (
                <p className="font-stat text-[11px] font-bold tracking-wider text-amber-800">
                  Squads need at least 5 members before you can ping everyone for a game.
                </p>
              ) : null}
            </SurfaceCard>
          ) : null}

          {hostTools ? (
            <section className="mt-6 space-y-2">
              <PitchButton
                type="button"
                variant="outline"
                fullWidth
                disabled={busy}
                onClick={() => void hostAction('shuffle')}
              >
                Shuffle teams
              </PitchButton>
              {!game.balancedTeams ? (
                <p className="text-xs text-charcoal/60">
                  Shuffle once to generate line-ups. You can fine-tune A/B sides afterwards.
                </p>
              ) : null}
              {!isFuture ? (
                <div className="space-y-2">
                  <details className="rounded-2xl border border-[color:var(--border)] bg-sky-tint/40 p-2">
                    <summary className="cursor-pointer font-stat text-xs font-bold tracking-wider text-ink">
                      Optional match stats (for match history)
                    </summary>
                    <p className="mt-2 font-stat text-[10px] font-bold tracking-wider text-charcoal/50">
                      Enter whole numbers 0–99. Leave blank to skip. Cricket: wickets only.
                    </p>
                    <ul className="mt-3 space-y-3">
                      {game.participants?.map((p) => (
                        <li key={p.userId} className="rounded-2xl border border-[color:var(--border)] bg-white p-2 text-xs">
                          <p className="font-medium text-charcoal">{p.displayName}</p>
                          <div className="mt-2 flex flex-wrap gap-2">
                            {game.gameMode === 'CRICKET' ? (
                              <label className="flex items-center gap-1 text-charcoal/70">
                                Wkts
                                <input
                                  type="number"
                                  min={0}
                                  max={99}
                                  className="ml-1 w-14 rounded-lg border border-[color:var(--border)] bg-white px-1 py-0.5 text-charcoal"
                                  value={statDraft[p.userId]?.w ?? ''}
                                  onChange={(e) =>
                                    setStatDraft((prev) => ({
                                      ...prev,
                                      [p.userId]: { ...(prev[p.userId] ?? { g: '', a: '', w: '' }), w: e.target.value },
                                    }))
                                  }
                                />
                              </label>
                            ) : (
                              <>
                                <label className="flex items-center gap-1 text-charcoal/70">
                                  Goals
                                  <input
                                    type="number"
                                    min={0}
                                    max={99}
                                    className="ml-1 w-14 rounded-lg border border-[color:var(--border)] bg-white px-1 py-0.5 text-charcoal"
                                    value={statDraft[p.userId]?.g ?? ''}
                                    onChange={(e) =>
                                      setStatDraft((prev) => ({
                                        ...prev,
                                        [p.userId]: { ...(prev[p.userId] ?? { g: '', a: '', w: '' }), g: e.target.value },
                                      }))
                                    }
                                  />
                                </label>
                                <label className="flex items-center gap-1 text-charcoal/70">
                                  Ast
                                  <input
                                    type="number"
                                    min={0}
                                    max={99}
                                    className="ml-1 w-14 rounded-lg border border-[color:var(--border)] bg-white px-1 py-0.5 text-charcoal"
                                    value={statDraft[p.userId]?.a ?? ''}
                                    onChange={(e) =>
                                      setStatDraft((prev) => ({
                                        ...prev,
                                        [p.userId]: { ...(prev[p.userId] ?? { g: '', a: '', w: '' }), a: e.target.value },
                                      }))
                                    }
                                  />
                                </label>
                              </>
                            )}
                          </div>
                        </li>
                      ))}
                    </ul>
                  </details>
                  <p className="text-xs text-charcoal/60">Mark final result after kickoff:</p>
                  <div className="flex gap-2">
                    {(['A', 'B', 'DRAW'] as const).map((w) => (
                      <PitchButton
                        key={w}
                        type="button"
                        variant="royal"
                        disabled={busy}
                        className="flex-1 !rounded-xl !bg-confirm !py-2 !font-stat !text-xs hover:brightness-105"
                        onClick={() =>
                          void hostAction('complete', {
                            winnerSide: w,
                            participantStats: buildParticipantStats(),
                          })
                        }
                      >
                        {w === 'DRAW' ? 'Draw' : `Team ${w}`}
                      </PitchButton>
                    ))}
                  </div>
                </div>
              ) : null}
              {attendanceChecklist && attendanceChecklist.length > 0 && !isFuture ? (
                <SurfaceCard className="mt-4">
                  <p className="font-stat text-xs font-bold tracking-wider text-ink">Mark attendance</p>
                  <ul className="mt-2 space-y-2">
                    {attendanceChecklist.map((p) => (
                      <li key={p.userId} className="flex items-center justify-between gap-2 text-sm">
                        <span className="text-charcoal/85">{p.displayName}</span>
                        <div className="flex gap-1">
                          <button
                            type="button"
                            className="rounded-lg bg-emerald-600/90 px-2 py-1 font-stat text-[10px] font-bold tracking-wider text-white"
                            onClick={() =>
                              void hostAction('attendance', {
                                entries: [{ userId: p.userId, attended: true }],
                              })
                            }
                          >
                            Here
                          </button>
                          <button
                            type="button"
                            className="rounded-lg bg-red-600/85 px-2 py-1 font-stat text-[10px] font-bold tracking-wider text-white"
                            onClick={() =>
                              void hostAction('attendance', {
                                entries: [{ userId: p.userId, attended: false }],
                              })
                            }
                          >
                            No-show
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                </SurfaceCard>
              ) : null}
            </section>
          ) : null}

          {canEditBalancedTeams && game.balancedTeams ? (
            <HostBalancedTeamsEditor
              gameId={game.id}
              participantIds={participantIdsForTeams}
              balancedTeams={game.balancedTeams}
              nameOf={nameOf}
              disabled={busy}
              onSaved={(g) => setGame(g)}
              onError={(msg) => setErr(msg)}
            />
          ) : null}
          {game.balancedTeams && (game.isHost || game.isParticipant) && !canEditBalancedTeams ? (
            <section className="mt-6 grid gap-4 md:grid-cols-2">
              <div>
                <p className="font-stat text-[11px] font-bold tracking-wider text-charcoal/50">TEAM A</p>
                <ul className="mt-2 space-y-2">
                  {game.balancedTeams.A.map((uid) => (
                    <ParticipantTile key={uid} userId={uid} nameOf={nameOf} participants={game.participants} />
                  ))}
                </ul>
              </div>
              <div>
                <p className="font-stat text-[11px] font-bold tracking-wider text-charcoal/50">TEAM B</p>
                <ul className="mt-2 space-y-2">
                  {game.balancedTeams.B.map((uid) => (
                    <ParticipantTile key={uid} userId={uid} nameOf={nameOf} participants={game.participants} />
                  ))}
                </ul>
              </div>
            </section>
          ) : null}
          </div>
        </SurfaceCard>
      ) : null}
      {game && id ? <GameRecordPanel gameId={id} /> : null}
      {game ? null : !err ? <p className="text-sm text-charcoal/60">Loading…</p> : null}
      </PageBody>
    </>
  )
}

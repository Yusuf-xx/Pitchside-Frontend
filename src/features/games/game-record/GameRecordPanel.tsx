import { useCallback, useEffect, useState } from 'react'
import { PitchButton } from '@/components/ui/PitchButton'
import { SurfaceCard } from '@/components/ui/SurfaceCard'
import { apiGet, apiPost } from '@/shared/api/http'
import { toFriendlyApiMessage } from '@/shared/lib/api-errors'
import { FEEDBACK_NEGATIVE_UI, FEEDBACK_POSITIVE_UI } from '@/shared/lib/feedback-tags'
import { getAccessToken } from '@/shared/auth/token-storage'
import type { GameRecordPhase, GameRecordResponse } from '@/shared/types/pitchside'

type Draft = {
  skill: number
  effort: number
  attitude: number
  communication: number
  noShow: boolean
}

function emptyDraft(): Draft {
  return { skill: 3, effort: 3, attitude: 3, communication: 3, noShow: false }
}

function draftsFromRecord(record: GameRecordResponse): Record<string, Draft> {
  const out: Record<string, Draft> = {}
  for (const p of record.peerSummaries) {
    const m = record.myRatings.find((r) => r.subjectUserId === p.userId)
    out[p.userId] = m
      ? {
          skill: m.skill,
          effort: m.effort,
          attitude: m.attitude,
          communication: m.communication,
          noShow: m.noShow,
        }
      : emptyDraft()
  }
  return out
}

type GameRecordPanelProps = {
  gameId: string
}

export function GameRecordPanel({ gameId }: GameRecordPanelProps) {
  const authed = Boolean(getAccessToken())
  const [record, setRecord] = useState<GameRecordResponse | null>(null)
  const [drafts, setDrafts] = useState<Record<string, Draft>>({})
  const [loadErr, setLoadErr] = useState<string | null>(null)
  const [submitErr, setSubmitErr] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const load = useCallback(() => {
    if (!authed) return Promise.resolve()
    setLoadErr(null)
    return apiGet<GameRecordResponse>(`/api/v1/game-records/${encodeURIComponent(gameId)}`)
      .then((r) => {
        setRecord(r)
        setDrafts(draftsFromRecord(r))
      })
      .catch((e: unknown) => {
        setRecord(null)
        setDrafts({})
        setLoadErr(toFriendlyApiMessage(e, 'Could not load record'))
      })
  }, [authed, gameId])

  useEffect(() => {
    void load()
  }, [load])

  if (!authed) {
    return (
      <SurfaceCard className="mt-6">
        <p className="text-sm text-charcoal/65">Log in to see post-match teammate ratings for games you joined.</p>
      </SurfaceCard>
    )
  }

  const sendFeedbackTag = async (toUserId: string, tagKey: string, isPositive: boolean) => {
    setSubmitErr(null)
    try {
      await apiPost<void>(`/api/v1/games/${encodeURIComponent(gameId)}/feedback-tags`, {
        toUserId,
        tagKey,
        isPositive,
      })
    } catch (e: unknown) {
      setSubmitErr(toFriendlyApiMessage(e, 'Tag not saved'))
    }
  }

  const updateDraft = (userId: string, patch: Partial<Draft>) => {
    setDrafts((prev) => ({
      ...prev,
      [userId]: { ...(prev[userId] ?? emptyDraft()), ...patch },
    }))
  }

  const submit = async () => {
    if (!record || record.phase !== 'RATING_OPEN') return
    if (record.peerSummaries.length === 0) return
    setBusy(true)
    setSubmitErr(null)
    try {
      const ratings = record.peerSummaries.map((p) => {
        const d = drafts[p.userId] ?? emptyDraft()
        return {
          subjectUserId: p.userId,
          skill: d.noShow ? 1 : d.skill,
          effort: d.noShow ? 1 : d.effort,
          attitude: d.noShow ? 1 : d.attitude,
          communication: d.noShow ? 1 : d.communication,
          noShow: d.noShow,
        }
      })
      const updated = await apiPost<GameRecordResponse, { ratings: typeof ratings }>(
        `/api/v1/game-records/${encodeURIComponent(gameId)}/ratings`,
        { ratings },
      )
      setRecord(updated)
      setDrafts(draftsFromRecord(updated))
    } catch (e: unknown) {
      setSubmitErr(toFriendlyApiMessage(e, 'Submit failed'))
    } finally {
      setBusy(false)
    }
  }

  const phaseLabel = (p: GameRecordPhase) => (p === 'UPCOMING' ? 'Before kickoff' : 'Ratings open')

  return (
    <SurfaceCard className="mt-6">
      <h2 className="font-stat text-[11px] font-bold tracking-widest text-charcoal/55">POST-MATCH</h2>
      <p className="mt-1 font-stat text-[10px] font-bold tracking-wider text-charcoal/45">
        {record ? phaseLabel(record.phase).toUpperCase() : '…'}
      </p>

      {loadErr ? <p className="mt-3 text-sm text-sport-red">{loadErr}</p> : null}
      {!record && !loadErr ? <p className="mt-3 text-sm text-charcoal/60">Loading…</p> : null}

      {record ? (
        <>
          <p className="mt-2 text-xs text-charcoal/60">
            {record.participants.length} player{record.participants.length === 1 ? '' : 's'} in this game.
          </p>

          {record.receivedSummary && record.receivedSummary.ratingCount > 0 ? (
            <div className="mt-4 rounded-2xl border border-royal/25 bg-sky-tint/60 p-3">
              <p className="font-stat text-[11px] font-bold tracking-widest text-royal">HOW TEAMMATES RATED YOU</p>
              <p className="mt-1 text-xs text-charcoal/75">
                Skill {record.receivedSummary.avgSkill ?? '—'} · Effort {record.receivedSummary.avgEffort ?? '—'} ·
                Attitude {record.receivedSummary.avgAttitude ?? '—'} · Comm{' '}
                {record.receivedSummary.avgCommunication ?? '—'}{' '}
                <span className="text-charcoal/45">({record.receivedSummary.ratingCount} ratings)</span>
              </p>
            </div>
          ) : null}

          {record.peerSummaries.length === 0 ? (
            <p className="mt-4 text-sm text-charcoal/55">No other players to rate yet.</p>
          ) : record.phase === 'UPCOMING' ? (
            <p className="mt-4 text-sm text-charcoal/60">
              Teammate ratings unlock after the scheduled kickoff.
            </p>
          ) : (
            <>
              <ul className="mt-4 space-y-3">
                {record.peerSummaries.map((p) => {
                  const d = drafts[p.userId] ?? emptyDraft()
                  return (
                    <li
                      key={p.userId}
                      className="rounded-2xl border border-[color:var(--border)] bg-surface-2/80 p-3"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <p className="font-semibold text-ink">{p.displayName}</p>
                          <p className="font-stat text-[10px] font-bold tracking-wider text-charcoal/45">
                            Team avg{' '}
                            {p.ratingCount > 0
                              ? `S ${p.avgSkill ?? '—'} · E ${p.avgEffort ?? '—'} · A ${p.avgAttitude ?? '—'} · C ${p.avgCommunication ?? '—'}`
                              : '— no data yet'}
                          </p>
                        </div>
                        {p.ratedByMe ? (
                          <span className="rounded-full bg-confirm/15 px-2 py-0.5 font-stat text-[10px] font-bold text-confirm">
                            SAVED
                          </span>
                        ) : null}
                      </div>
                      <label className="mt-3 flex items-center gap-2 text-xs text-charcoal/70">
                        <input
                          type="checkbox"
                          className="accent-royal"
                          checked={d.noShow}
                          onChange={(e) => updateDraft(p.userId, { noShow: e.target.checked })}
                        />
                        No-show / did not play
                      </label>
                      <div className="mt-3 grid grid-cols-2 gap-3 text-xs text-charcoal/70">
                        {(['skill', 'effort', 'attitude', 'communication'] as const).map((key) => (
                          <label key={key} className="block">
                            <span className="font-stat text-[10px] font-bold tracking-wider text-charcoal/45">
                              {key.toUpperCase()}
                            </span>
                            <input
                              type="range"
                              min={1}
                              max={5}
                              step={1}
                              disabled={d.noShow}
                              value={d[key]}
                              onChange={(e) =>
                                updateDraft(p.userId, { [key]: Number(e.target.value) } as Partial<Draft>)
                              }
                              className="mt-1 block w-full accent-royal disabled:opacity-40"
                            />
                            <span className="font-semibold text-ink">{d[key]}</span>
                          </label>
                        ))}
                      </div>
                      <div className="mt-3 flex flex-wrap gap-1">
                        {FEEDBACK_POSITIVE_UI.map((t) => (
                          <button
                            key={t.key}
                            type="button"
                            className="rounded-full border border-[color:var(--border)] bg-white px-2 py-0.5 text-[10px] text-charcoal/80 hover:border-royal/40"
                            onClick={() => void sendFeedbackTag(p.userId, t.key, true)}
                          >
                            {t.label}
                          </button>
                        ))}
                      </div>
                      <details className="mt-3 rounded-xl border border-amber-500/25 bg-amber-500/[0.08] p-2">
                        <summary className="cursor-pointer font-stat text-[10px] font-bold tracking-wider text-amber-900/90">
                          Private tags (optional)
                        </summary>
                        <p className="mt-2 text-[10px] leading-relaxed text-amber-900/75">
                          Never shown to other players by name. Use sparingly and only when it reflects the match.
                        </p>
                        <div className="mt-2 flex flex-wrap gap-1">
                          {FEEDBACK_NEGATIVE_UI.map((t) => (
                            <button
                              key={t.key}
                              type="button"
                              className="rounded-full border border-amber-500/30 bg-white px-2 py-0.5 text-[10px] text-amber-900/80"
                              onClick={() => void sendFeedbackTag(p.userId, t.key, false)}
                            >
                              {t.label}
                            </button>
                          ))}
                        </div>
                      </details>
                    </li>
                  )
                })}
              </ul>
              {submitErr ? <p className="mt-3 text-sm text-sport-red">{submitErr}</p> : null}
              <PitchButton
                type="button"
                variant="royal"
                fullWidth
                className="mt-4 !bg-confirm"
                disabled={busy}
                onClick={() => void submit()}
              >
                {busy ? 'Saving…' : 'Save ratings'}
              </PitchButton>
              <p className="mt-2 text-[10px] leading-relaxed text-charcoal/45">
                You can update ratings after kickoff. Averages hide who gave each score.
              </p>
            </>
          )}
        </>
      ) : null}
    </SurfaceCard>
  )
}

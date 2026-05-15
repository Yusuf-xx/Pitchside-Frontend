import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { MatchHistoryPanel } from '@/features/profile/MatchHistoryPanel'
import { PageBody, PageHeader } from '@/components/layout/PageHeader'
import { SurfaceCard } from '@/components/ui/SurfaceCard'
import { apiGet } from '@/shared/api/http'
import { useCurrentUser } from '@/shared/auth/CurrentUserContext'
import { toFriendlyApiMessage } from '@/shared/lib/api-errors'
import { getAccessToken } from '@/shared/auth/token-storage'
import { humanizeFeedbackTagKey } from '@/shared/lib/feedback-tags'
import { chipLinkClass } from '@/shared/lib/chip-link'
import { cn } from '@/shared/lib/cn'
import type { UserProfile } from '@/shared/types/pitchside'

export function PlayerProfilePage() {
  const { userId } = useParams<{ userId: string }>()
  const authed = Boolean(getAccessToken())
  const { user: me } = useCurrentUser()
  const meId = authed ? me?.userId ?? null : null
  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [err, setErr] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [tab, setTab] = useState<'overview' | 'matches'>('overview')

  useEffect(() => {
    if (!userId) {
      setProfile(null)
      setLoading(false)
      return
    }
    let cancelled = false
    setLoading(true)
    setErr(null)
    apiGet<UserProfile>(`/api/v1/users/${encodeURIComponent(userId)}`)
      .then((p) => {
        if (!cancelled) setProfile(p)
      })
      .catch((e: unknown) => {
        if (!cancelled) {
          setProfile(null)
          setErr(toFriendlyApiMessage(e, 'Profile not found'))
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [userId])

  useEffect(() => {
    setTab('overview')
  }, [userId])

  const isSelf = Boolean(userId && meId && userId === meId)

  return (
    <>
      <PageHeader title={profile?.displayName ?? 'Player'} backTo="/" />
      <PageBody>
        {err ? <p className="mb-4 text-sm text-sport-red">{err}</p> : null}
        {loading ? <p className="text-sm text-charcoal/60">Loading…</p> : null}

        {isSelf ? (
          <SurfaceCard className="mb-4 border-royal/25 bg-royal/5">
            <p className="text-sm text-charcoal/80">
              This is your public profile.{' '}
              <Link to="/card" className="font-semibold text-royal underline">
                My card
              </Link>{' '}
              ·{' '}
              <Link to="/settings/privacy" className="font-semibold text-royal underline">
                Privacy settings
              </Link>
            </p>
          </SurfaceCard>
        ) : null}

        {!loading && profile ? (
          <div className="space-y-4">
            <SurfaceCard padding="sm">
              <div className="flex gap-2">
              <button
                type="button"
                className={cn(chipLinkClass(tab === 'overview'), 'flex-1 justify-center')}
                onClick={() => setTab('overview')}
              >
                Overview
              </button>
              <button
                type="button"
                className={cn(chipLinkClass(tab === 'matches'), 'flex-1 justify-center')}
                onClick={() => setTab('matches')}
              >
                Match history
              </button>
            </div>
            </SurfaceCard>

            {tab === 'overview' ? (
              <SurfaceCard>
                <article className="space-y-6">
                  <header>
                    <h1 className="font-display text-2xl tracking-wide text-ink">{profile.displayName}</h1>
                    <p className="mt-1 text-sm text-charcoal/65">
                      {profile.city} · Primary {profile.primaryMode}
                    </p>
                    {profile.verifiedHost ? (
                      <span className="mt-2 inline-block rounded-full border border-confirm/40 bg-confirm/10 px-2 py-0.5 font-stat text-[10px] font-bold tracking-wider text-ink">
                        Verified host
                      </span>
                    ) : null}
                  </header>

                  {profile.reliabilityPct != null ? (
                    <section>
                      <p className="font-stat text-[11px] font-bold tracking-widest text-charcoal/50">Reliability</p>
                      <p className="mt-1 text-lg font-bold text-confirm">{profile.reliabilityPct}%</p>
                      {profile.profileAttendanceWarning ? (
                        <p className="mt-2 text-xs text-amber-800/90">Attendance caution on record.</p>
                      ) : null}
                    </section>
                  ) : null}

                  {profile.topPositiveTags && profile.topPositiveTags.length > 0 ? (
                    <section>
                      <p className="font-stat text-[11px] font-bold tracking-widest text-charcoal/50">
                        Shout-outs from teammates
                      </p>
                      <ul className="mt-2 space-y-2">
                        {profile.topPositiveTags.map((t) => (
                          <li key={t.tagKey} className="flex justify-between gap-3 text-sm text-charcoal/85">
                            <span>{humanizeFeedbackTagKey(t.tagKey)}</span>
                            <span className="font-semibold text-confirm">×{t.count}</span>
                          </li>
                        ))}
                      </ul>
                    </section>
                  ) : (
                    <p className="text-xs text-charcoal/45">No public teammate tags yet.</p>
                  )}

                  {profile.topRivals && profile.topRivals.length > 0 ? (
                    <section>
                      <p className="font-stat text-[11px] font-bold tracking-widest text-charcoal/50">Rivalries (3+ games)</p>
                      <ul className="mt-2 space-y-3">
                        {profile.topRivals.map((r) => (
                          <li
                            key={r.opponentUserId}
                            className="rounded-2xl border border-[color:var(--border)] bg-sky-tint/40 p-3 text-sm"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <Link
                                to={`/u/${encodeURIComponent(r.opponentUserId)}`}
                                className="font-medium text-royal underline-offset-2 hover:underline"
                              >
                                {r.opponentDisplayName}
                              </Link>
                              <Link
                                to={`/u/${encodeURIComponent(r.opponentUserId)}/matches`}
                                className="font-stat text-[10px] font-bold tracking-wider text-charcoal/50 underline hover:text-charcoal"
                              >
                                Their matches
                              </Link>
                            </div>
                            <p className="mt-2 font-stat text-xs font-bold tracking-wider text-charcoal/55">
                              W {r.myWins} · L {r.myLosses} · D {r.draws}
                            </p>
                          </li>
                        ))}
                      </ul>
                    </section>
                  ) : null}
                </article>
              </SurfaceCard>
            ) : (
              <SurfaceCard>
                <MatchHistoryPanel
                  subjectUserId={profile.userId}
                  subjectName={profile.displayName}
                  showRecapLink={isSelf}
                  embedded
                />
              </SurfaceCard>
            )}
          </div>
        ) : null}
      </PageBody>
    </>
  )
}

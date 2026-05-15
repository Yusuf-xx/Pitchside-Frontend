import { type FormEvent, useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AchievementsSection } from '@/features/card/AchievementsSection'
import { CityTopCardsCarousel } from '@/features/card/CityTopCardsCarousel'
import { LevelUpBanner } from '@/features/card/LevelUpBanner'
import { ProgressionSection } from '@/features/card/ProgressionSection'
import { FutPlayerCard } from '@/features/player-card/FutPlayerCard'
import { InkHeader } from '@/components/layout/InkHeader'
import { InkTitle } from '@/components/layout/InkTitle'
import { PageBody } from '@/components/layout/PageHeader'
import { PitchButton } from '@/components/ui/PitchButton'
import { FilterChip } from '@/components/ui/FilterChip'
import { PitchLabel, PitchTextarea } from '@/components/ui/PitchInput'
import { SurfaceCard } from '@/components/ui/SurfaceCard'
import { chipLinkClass } from '@/shared/lib/chip-link'
import { apiGet, apiPost } from '@/shared/api/http'
import { useCurrentUser } from '@/shared/auth/CurrentUserContext'
import { toFriendlyApiMessage } from '@/shared/lib/api-errors'
import { humanizeFeedbackTagKey } from '@/shared/lib/feedback-tags'
import type { GameMode, PlayerCard, UserProfile } from '@/shared/types/pitchside'

function isJoinRestricted(profile: UserProfile): boolean {
  if (!profile.joinRestrictedUntil) return false
  const t = Date.parse(profile.joinRestrictedUntil)
  return Number.isFinite(t) && t > Date.now()
}

export function MyCardPage() {
  const navigate = useNavigate()
  const { user: profile, loading: profileLoading, refresh } = useCurrentUser()
  const [mode, setMode] = useState<GameMode>('FOOTBALL')
  const [card, setCard] = useState<PlayerCard | null>(null)
  const [error, setError] = useState<string | null>(null)

  const [appealMessage, setAppealMessage] = useState('')
  const [appealBusy, setAppealBusy] = useState(false)
  const [appealErr, setAppealErr] = useState<string | null>(null)
  const [appealOk, setAppealOk] = useState<string | null>(null)

  const reloadProfile = () => refresh()

  useEffect(() => {
    if (profileLoading) return
    if (!profile) {
      setError('Failed to load profile')
      return
    }
    if (!profile.onboardingCompleted) {
      navigate('/onboarding', { replace: true })
      return
    }
    setMode(profile.primaryMode)
    setError(null)
  }, [profile, profileLoading, navigate])

  useEffect(() => {
    if (!profile?.onboardingCompleted) return
    let cancelled = false
    ;(async () => {
      try {
        const c = await apiGet<PlayerCard>(`/api/v1/player-cards/me?mode=${mode}`)
        if (!cancelled) {
          setCard(c)
          setError(null)
        }
      } catch (e) {
        if (!cancelled) setError(toFriendlyApiMessage(e, 'Card unavailable'))
      }
    })()
    return () => {
      cancelled = true
    }
  }, [profile, mode])

  const onAppeal = async (e: FormEvent) => {
    e.preventDefault()
    const msg = appealMessage.trim()
    if (msg.length < 10) {
      setAppealErr('Please write at least 10 characters.')
      return
    }
    setAppealBusy(true)
    setAppealErr(null)
    setAppealOk(null)
    try {
      await apiPost<void, { message: string }>('/api/v1/users/me/join-restriction-appeal', { message: msg })
      setAppealOk('Appeal submitted. Our team will review your message.')
      setAppealMessage('')
      await reloadProfile()
    } catch (e: unknown) {
      setAppealErr(toFriendlyApiMessage(e, 'Could not submit appeal'))
    } finally {
      setAppealBusy(false)
    }
  }

  if (profileLoading && !profile) {
    return (
      <>
        <InkHeader pb="pb-12">
          <InkTitle eyebrow="MY CARD" title="YOUR IDENTITY" centered size="lg" />
        </InkHeader>
        <PageBody>
          <SurfaceCard>
            <p className="text-sm text-charcoal/60">Loading…</p>
          </SurfaceCard>
        </PageBody>
      </>
    )
  }

  if (error && !card) {
    return (
      <>
        <InkHeader pb="pb-12">
          <InkTitle eyebrow="MY CARD" title="YOUR IDENTITY" centered size="lg" />
        </InkHeader>
        <PageBody>
          <SurfaceCard className="border-sport-red/30 bg-red-500/[0.04]">
            <p className="text-sm text-sport-red">{error}</p>
          </SurfaceCard>
        </PageBody>
      </>
    )
  }

  const restricted = profile ? isJoinRestricted(profile) : false

  return (
    <>
      <InkHeader pb="pb-12">
        <InkTitle eyebrow="MY CARD" title="YOUR IDENTITY" centered size="lg" />
      </InkHeader>

      <div className="lg:mx-auto lg:max-w-6xl lg:px-8 lg:pb-8">
        <div className="lg:grid lg:grid-cols-[minmax(0,380px)_1fr] lg:items-start lg:gap-10">
          <section className="-mt-6 flex justify-center px-5 pb-2 lg:sticky lg:top-8 lg:px-0">
            {card ? (
              <FutPlayerCard card={card} size="lg" />
            ) : (
              <SurfaceCard className="w-full max-w-sm">
                <p className="text-center text-sm text-charcoal/60">Loading card…</p>
              </SurfaceCard>
            )}
          </section>

          <div className="min-w-0">
            {card && profile ? (
              <LevelUpBanner userId={profile.userId} mode={mode} ovr={card.ovr} />
            ) : null}

            {card ? (
              <>
                <ProgressionSection card={card} reliabilityPct={profile?.reliabilityPct} />
                <AchievementsSection badges={card.badges} />
                {profile?.city && profile.city !== 'TBD' ? (
                  <CityTopCardsCarousel city={profile.city} mode={mode} excludeUserId={profile.userId} />
                ) : null}
              </>
            ) : null}

      <PageBody className="lg:px-0 lg:pt-4">
        {profile ? (
          <div className="flex flex-col gap-4">
            <div className="flex flex-wrap gap-2.5">
              <Link to="/training" className={chipLinkClass(false)}>
                WEEKLY TRAINING
              </Link>
              <Link to="/recap" className={chipLinkClass(false)}>
                YEAR RECAP
              </Link>
              <Link to="/matches" className={chipLinkClass(false)}>
                MATCH HISTORY
              </Link>
              <Link to="/settings/privacy" className={chipLinkClass(false)}>
                PRIVACY
              </Link>
            </div>
            <div className="flex flex-wrap gap-2">
              {profile.activeModes.map((m) => (
                <FilterChip key={m} active={mode === m} onClick={() => setMode(m)}>
                  {m === 'FOOTBALL' ? '⚽' : m === 'FUTSAL' ? '🥅' : '🏏'} {m}
                </FilterChip>
              ))}
            </div>
          </div>
        ) : null}

        {restricted && profile?.joinRestrictedUntil ? (
          <SurfaceCard className="border-sport-red/35 bg-red-500/[0.06]">
            <p className="text-sm font-semibold text-sport-red">Joining new games is temporarily restricted</p>
            <p className="mt-2 text-xs text-charcoal/75">
              Lifts after{' '}
              <time dateTime={profile.joinRestrictedUntil}>
                {new Date(profile.joinRestrictedUntil).toLocaleString(undefined, {
                  dateStyle: 'medium',
                  timeStyle: 'short',
                })}
              </time>
              . Improve attendance at confirmed games to rebuild trust.
            </p>
            <form onSubmit={(e) => void onAppeal(e)} className="mt-4 space-y-2 border-t border-[color:var(--border)] pt-4">
              <PitchLabel>Appeal (min. 10 characters)</PitchLabel>
              <PitchTextarea
                value={appealMessage}
                onChange={(e) => setAppealMessage(e.target.value)}
                rows={4}
                maxLength={2000}
                placeholder="Explain context (e.g. emergency, host cancelled, app bug)…"
                className="mt-1"
              />
              {appealErr ? <p className="text-xs text-sport-red">{appealErr}</p> : null}
              {appealOk ? <p className="text-xs text-confirm">{appealOk}</p> : null}
              <PitchButton
                type="submit"
                variant="royal"
                fullWidth
                disabled={appealBusy || appealMessage.trim().length < 10}
              >
                {appealBusy ? 'Submitting…' : 'Submit appeal'}
              </PitchButton>
            </form>
          </SurfaceCard>
        ) : null}

        {profile?.topPositiveTags && profile.topPositiveTags.length > 0 ? (
          <SurfaceCard className="border-confirm/30 bg-confirm/5">
            <p className="font-stat text-[11px] font-bold tracking-widest text-charcoal/55">Teammate shout-outs</p>
            <ul className="mt-2 space-y-1.5 text-sm text-charcoal/85">
              {profile.topPositiveTags.map((t) => (
                <li key={t.tagKey} className="flex justify-between gap-2">
                  <span>{humanizeFeedbackTagKey(t.tagKey)}</span>
                  <span className="font-semibold text-confirm">×{t.count}</span>
                </li>
              ))}
            </ul>
          </SurfaceCard>
        ) : null}

        {profile?.privateNegativeTags && profile.privateNegativeTags.length > 0 ? (
          <SurfaceCard>
            <p className="font-stat text-[11px] font-bold tracking-widest text-charcoal/55">Private teammate tags</p>
            <p className="mt-1 font-stat text-[10px] font-bold tracking-wider text-charcoal/45">
              Only you see these counts. They are never shown on your public profile.
            </p>
            <ul className="mt-3 space-y-1.5 text-sm text-charcoal/80">
              {profile.privateNegativeTags.map((t) => (
                <li key={t.tagKey} className="flex justify-between gap-2">
                  <span>{humanizeFeedbackTagKey(t.tagKey)}</span>
                  <span className="font-semibold text-amber-800/90">×{t.count}</span>
                </li>
              ))}
            </ul>
          </SurfaceCard>
        ) : null}

        {profile?.topRivals && profile.topRivals.length > 0 ? (
          <SurfaceCard>
            <p className="font-stat text-[11px] font-bold tracking-widest text-charcoal/55">Your rivalries</p>
            <ul className="mt-2 space-y-2">
              {profile.topRivals.map((r) => (
                <li key={r.opponentUserId} className="flex flex-wrap items-center justify-between gap-2 text-sm">
                  <Link
                    to={`/u/${encodeURIComponent(r.opponentUserId)}`}
                    className="font-medium text-royal underline-offset-2 hover:underline"
                  >
                    {r.opponentDisplayName}
                  </Link>
                  <span className="font-stat text-xs font-bold tracking-wider text-charcoal/50">
                    W{r.myWins} L{r.myLosses} D{r.draws}
                  </span>
                </li>
              ))}
            </ul>
          </SurfaceCard>
        ) : null}

        {profile?.reliabilityPct != null ? (
          <div className="font-stat text-xs font-bold tracking-wider text-charcoal/65">
            Reliability: <span className="text-confirm">{profile.reliabilityPct}%</span>
            {profile.profileAttendanceWarning ? (
              <span className="ml-2 rounded-full bg-gold/20 px-2 py-0.5 font-stat text-[10px] font-bold tracking-wider text-ink ring-1 ring-gold/50">
                Attendance caution
              </span>
            ) : null}
          </div>
        ) : null}

        {error && card ? (
          <p className="pb-4 text-center font-stat text-xs font-bold text-amber-800/90">{error}</p>
        ) : null}
      </PageBody>
          </div>
        </div>
      </div>
    </>
  )
}

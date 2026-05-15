import { type FormEvent, useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { PageBody, PageHeader } from '@/components/layout/PageHeader'
import { PitchButton } from '@/components/ui/PitchButton'
import { PitchInput } from '@/components/ui/PitchInput'
import { SurfaceCard } from '@/components/ui/SurfaceCard'
import { apiGet, apiPost } from '@/shared/api/http'
import { toFriendlyApiMessage } from '@/shared/lib/api-errors'
import { getAccessToken } from '@/shared/auth/token-storage'
import { formatGameStart } from '@/shared/lib/datetime'
import type { TournamentSummary } from '@/shared/types/pitchside'

export function TournamentDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const authed = Boolean(getAccessToken())
  const [t, setT] = useState<TournamentSummary | null>(null)
  const [standingsNote, setStandingsNote] = useState<string | null>(null)
  const [err, setErr] = useState<string | null>(null)
  const [teamName, setTeamName] = useState('')
  const [submitErr, setSubmitErr] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (!id) return
    let cancelled = false
    setErr(null)
    apiGet<TournamentSummary>(`/api/v1/tournaments/${encodeURIComponent(id)}`)
      .then((row) => {
        if (!cancelled) setT(row)
      })
      .catch((e: unknown) => {
        if (!cancelled) {
          setT(null)
          setErr(toFriendlyApiMessage(e, 'Not found'))
        }
      })
    return () => {
      cancelled = true
    }
  }, [id])

  useEffect(() => {
    if (!id) return
    let cancelled = false
    apiGet<{ note?: string }>(`/api/v1/tournaments/${encodeURIComponent(id)}/standings`)
      .then((s) => {
        if (!cancelled && typeof s?.note === 'string') setStandingsNote(s.note)
      })
      .catch(() => {
        if (!cancelled) setStandingsNote(null)
      })
    return () => {
      cancelled = true
    }
  }, [id])

  const onRegister = async (e: FormEvent) => {
    e.preventDefault()
    if (!id) return
    setSubmitErr(null)
    setLoading(true)
    try {
      await apiPost<TournamentSummary, { teamName?: string }>(
        `/api/v1/tournaments/${encodeURIComponent(id)}/registrations`,
        teamName.trim() ? { teamName: teamName.trim() } : {},
      )
      navigate('/tournaments/mine', { replace: false })
    } catch (err: unknown) {
      setSubmitErr(toFriendlyApiMessage(err, 'Could not register'))
    } finally {
      setLoading(false)
    }
  }

  if (!id) {
    return (
      <>
        <PageHeader title="Tournament" backTo="/tournaments" />
        <PageBody>
          <p className="text-sm text-charcoal/70">Missing tournament.</p>
        </PageBody>
      </>
    )
  }

  const full = t && t.teamsRegistered >= t.teamsCap

  return (
    <>
      <PageHeader title={t?.name ?? 'Tournament'} backTo="/tournaments" />
      <PageBody>
        {err ? <p className="mb-3 text-sm text-sport-red">{err}</p> : null}
        {t ? (
          <SurfaceCard>
            <article>
              <p className="font-stat text-[11px] font-bold tracking-widest text-charcoal/55">{t.gameMode}</p>
              <h1 className="mt-1 font-display text-xl tracking-wide text-ink">{t.name}</h1>
              <p className="mt-2 text-sm text-charcoal/70">
                {t.city} · {formatGameStart(t.startsAt)}
              </p>
              <dl className="mt-4 space-y-2 text-sm text-charcoal/80">
                <div className="flex justify-between gap-3">
                  <dt>Format</dt>
                  <dd className="font-medium text-ink">{t.format}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt>Gender</dt>
                  <dd className="font-medium text-ink">
                    {t.genderFormat === 'WOMEN_ONLY' ? (
                      <span className="rounded-full bg-violet-500/15 px-2 py-0.5 text-xs font-semibold text-violet-700 ring-1 ring-violet-400/40">
                        Women only
                      </span>
                    ) : t.genderFormat === 'MIXED' ? (
                      'Mixed'
                    ) : (
                      'Open'
                    )}
                  </dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt>Teams</dt>
                  <dd className="font-medium text-ink">
                    {t.teamsRegistered} / {t.teamsCap}
                  </dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt>Entry</dt>
                  <dd className="font-medium text-ink">₹{t.entryFeeInr}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt>Prize pool</dt>
                  <dd className="font-medium text-ink">₹{t.prizeInr}</dd>
                </div>
              </dl>
              {standingsNote ? <p className="mt-4 text-xs text-charcoal/55">{standingsNote}</p> : null}

              {authed ? (
                full ? (
                  <p className="mt-6 text-sm font-medium text-amber-800">This tournament is full.</p>
                ) : (
                  <form onSubmit={(e) => void onRegister(e)} className="mt-6 space-y-3 border-t border-[color:var(--border)] pt-4">
                    <p className="text-sm font-medium text-ink">Register your squad</p>
                    <PitchInput
                      value={teamName}
                      onChange={(e) => setTeamName(e.target.value)}
                      placeholder="Team / squad name (optional)"
                      maxLength={80}
                    />
                    {submitErr ? <p className="text-sm text-sport-red">{submitErr}</p> : null}
                    <PitchButton type="submit" variant="royal" fullWidth disabled={loading}>
                      {loading ? 'Submitting…' : 'Register'}
                    </PitchButton>
                  </form>
                )
              ) : (
                <p className="mt-6 text-sm text-charcoal/65">
                  <Link to="/login" className="font-semibold text-royal underline">
                    Log in
                  </Link>{' '}
                  to register.
                </p>
              )}
            </article>
          </SurfaceCard>
        ) : !err ? (
          <p className="text-sm text-charcoal/60">Loading…</p>
        ) : null}
      </PageBody>
    </>
  )
}

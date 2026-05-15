import { useCallback, useEffect, useState } from 'react'
import { PageBody, PageHeader } from '@/components/layout/PageHeader'
import { SurfaceCard } from '@/components/ui/SurfaceCard'
import { PitchButton } from '@/components/ui/PitchButton'
import { PitchInput } from '@/components/ui/PitchInput'
import { ProgressBar } from '@/components/ui/ProgressBar'
import { apiGet, apiPatch, apiPost } from '@/shared/api/http'
import { toFriendlyApiMessage } from '@/shared/lib/api-errors'
import type { TrainingStatus } from '@/shared/types/pitchside'

type GpsBody = { lat: number; lng: number; accuracyM?: number }

export function TrainingPage() {
  const [status, setStatus] = useState<TrainingStatus | null>(null)
  const [goalInput, setGoalInput] = useState('')
  const [err, setErr] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const load = useCallback(() => {
    setErr(null)
    return apiGet<TrainingStatus>('/api/v1/training/me')
      .then((s) => {
        setStatus(s)
        setGoalInput(String(s.weeklyGoalMinutes))
      })
      .catch((e: unknown) => {
        setErr(toFriendlyApiMessage(e, 'Failed to load'))
      })
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  const clockIn = async () => {
    setBusy(true)
    setErr(null)
    try {
      let body: GpsBody | Record<string, never> = {}
      try {
        const pos = await new Promise<GeolocationPosition>((resolve, reject) => {
          if (!navigator.geolocation) {
            reject(new Error('no geolocation'))
            return
          }
          navigator.geolocation.getCurrentPosition(resolve, reject, {
            enableHighAccuracy: true,
            timeout: 12_000,
            maximumAge: 60_000,
          })
        })
        body = {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          accuracyM: pos.coords.accuracy,
        }
      } catch {
        body = {}
      }
      const s = await apiPost<TrainingStatus, GpsBody | Record<string, never>>('/api/v1/training/clock-in', body)
      setStatus(s)
    } catch (e: unknown) {
      setErr(toFriendlyApiMessage(e, 'Clock-in failed'))
    } finally {
      setBusy(false)
    }
  }

  const clockOut = async () => {
    setBusy(true)
    setErr(null)
    try {
      const s = await apiPost<TrainingStatus, undefined>('/api/v1/training/clock-out', undefined)
      setStatus(s)
    } catch (e: unknown) {
      setErr(toFriendlyApiMessage(e, 'Clock-out failed'))
    } finally {
      setBusy(false)
    }
  }

  const saveGoal = async () => {
    const n = Number.parseInt(goalInput, 10)
    if (!Number.isFinite(n)) return
    setBusy(true)
    setErr(null)
    try {
      const s = await apiPatch<TrainingStatus, { weeklyGoalMinutes: number }>('/api/v1/training/me/goal', {
        weeklyGoalMinutes: n,
      })
      setStatus(s)
      setGoalInput(String(s.weeklyGoalMinutes))
    } catch (e: unknown) {
      setErr(toFriendlyApiMessage(e, 'Could not save goal'))
    } finally {
      setBusy(false)
    }
  }

  const pct =
    status && status.weeklyGoalMinutes > 0
      ? Math.min(100, Math.round((100 * status.weeklyMinutes) / status.weeklyGoalMinutes))
      : 0

  return (
    <div className="min-h-full bg-off-white text-charcoal">
      <PageHeader eyebrow="WEEKLY GOAL" title="Training" backTo="/card" />
      <PageBody>
        {err ? (
          <SurfaceCard className="mb-4 border-sport-red/30 bg-red-500/[0.04]">
            <p className="text-sm text-sport-red">{err}</p>
          </SurfaceCard>
        ) : null}

        {!status ? (
          <SurfaceCard>
            <p className="text-sm text-charcoal/60">Loading…</p>
          </SurfaceCard>
        ) : (
          <div className="space-y-4">
            <SurfaceCard className="bg-ink-gradient text-white ring-white/10">
              <p className="font-stat text-[11px] tracking-widest text-white/60">THIS WEEK (INDIA)</p>
              <p className="mt-1 font-display text-3xl tracking-wide text-gold">
                {status.weeklyMinutes}
                <span className="text-lg text-white/70"> / {status.weeklyGoalMinutes} MIN</span>
              </p>
              <ProgressBar value={pct} tone="gold" className="mt-3" />
              <p className="mt-3 text-sm text-white/75">
                Streak: <span className="font-semibold text-gold">{status.streakDays}</span> day
                {status.streakDays === 1 ? '' : 's'} (10+ min / day in IST)
              </p>
            </SurfaceCard>

            <SurfaceCard>
              <p className="text-sm font-semibold text-ink">Weekly goal</p>
              <div className="mt-3 flex gap-2">
                <PitchInput
                  type="number"
                  min={30}
                  max={1440}
                  step={15}
                  value={goalInput}
                  onChange={(e) => setGoalInput(e.target.value)}
                  className="min-w-0 flex-1"
                />
                <PitchButton type="button" variant="gold" disabled={busy} onClick={() => void saveGoal()}>
                  Save
                </PitchButton>
              </div>
              <p className="mt-2 text-[10px] text-charcoal/45">
                Week runs Monday 00:00–Sunday 23:59 India time (Asia/Kolkata, UTC+05:30).
              </p>
            </SurfaceCard>

            <SurfaceCard>
              <p className="text-sm font-semibold text-ink">Session</p>
              <p className="mt-1 text-xs text-charcoal/55">
                {status.clockedIn
                  ? 'You have an open session — clock out when you finish.'
                  : 'Clock in when you start training.'}
              </p>
              <div className="mt-4">
                {status.clockedIn ? (
                  <PitchButton
                    type="button"
                    variant="royal"
                    fullWidth
                    disabled={busy}
                    onClick={() => void clockOut()}
                  >
                    Clock out
                  </PitchButton>
                ) : (
                  <PitchButton
                    type="button"
                    variant="gold"
                    fullWidth
                    disabled={busy}
                    onClick={() => void clockIn()}
                  >
                    Clock in
                  </PitchButton>
                )}
              </div>
              <p className="mt-3 text-[10px] leading-relaxed text-charcoal/45">
                GPS is optional today; future rules can require proximity to a turf or verified sessions.
              </p>
            </SurfaceCard>
          </div>
        )}
      </PageBody>
    </div>
  )
}

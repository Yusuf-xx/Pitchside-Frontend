import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { PageBody, PageHeader } from '@/components/layout/PageHeader'
import { PitchButton } from '@/components/ui/PitchButton'
import { SurfaceCard } from '@/components/ui/SurfaceCard'
import { apiGet } from '@/shared/api/http'
import { toFriendlyApiMessage } from '@/shared/lib/api-errors'
import { getAccessToken } from '@/shared/auth/token-storage'
import type { TurfSummary } from '@/shared/types/pitchside'

export function TurfDetailPage() {
  const { turfId } = useParams<{ turfId: string }>()
  const [turf, setTurf] = useState<TurfSummary | null>(null)
  const [err, setErr] = useState<string | null>(null)

  useEffect(() => {
    if (!turfId) return
    let cancelled = false
    setErr(null)
    apiGet<TurfSummary>(`/api/v1/turfs/${encodeURIComponent(turfId)}`)
      .then((t) => {
        if (!cancelled) setTurf(t)
      })
      .catch((e: unknown) => {
        if (!cancelled) {
          setTurf(null)
          setErr(toFriendlyApiMessage(e, 'Not found'))
        }
      })
    return () => {
      cancelled = true
    }
  }, [turfId])

  if (!turfId) {
    return (
      <>
        <PageHeader title="Turf" backTo="/book" />
        <PageBody>
          <p className="text-sm text-charcoal/60">Missing turf.</p>
        </PageBody>
      </>
    )
  }

  const authed = Boolean(getAccessToken())

  return (
    <>
      <PageHeader title={turf?.name ?? 'Turf'} backTo="/book" />
      <PageBody>
        {err ? <p className="mb-3 text-sm text-sport-red">{err}</p> : null}
        {turf ? (
          <SurfaceCard>
            <p className="font-stat text-[11px] tracking-widest text-charcoal/45">{turf.city.toUpperCase()}</p>
            <h1 className="mt-1 font-display text-xl tracking-wide text-ink">{turf.name.toUpperCase()}</h1>
            <p className="mt-2 text-sm text-charcoal/70">{turf.area}</p>
            <p className="mt-3 text-sm text-charcoal/80">
              ₹{turf.priceInrPerHour} / hour · {turf.modes.join(' · ')} · ★ {turf.rating.toFixed(1)} (
              {turf.reviewCount} reviews)
            </p>
            <p className="mt-2 text-sm text-charcoal/60">{turf.availabilityNote}</p>
            {authed ? (
              <Link to={`/book/turf/${encodeURIComponent(turf.id)}/reserve`} className="mt-6 block">
                <PitchButton variant="gold" fullWidth>
                  Reserve slots
                </PitchButton>
              </Link>
            ) : (
              <p className="mt-4 text-sm text-charcoal/55">
                <Link to="/login" className="font-semibold text-royal underline">
                  Log in
                </Link>{' '}
                to reserve this turf.
              </p>
            )}
          </SurfaceCard>
        ) : !err ? (
          <p className="text-sm text-charcoal/60">Loading…</p>
        ) : null}
        <p className="mt-6 text-center text-xs text-charcoal/45">
          <Link to="/partners/turf?source=TURF_DETAIL" className="text-royal underline">
            List your turf on Pitchside
          </Link>
        </p>
      </PageBody>
    </>
  )
}

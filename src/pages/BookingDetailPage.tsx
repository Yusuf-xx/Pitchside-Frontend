import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { PageBody, PageHeader } from '@/components/layout/PageHeader'
import { SurfaceCard } from '@/components/ui/SurfaceCard'
import { apiGet } from '@/shared/api/http'
import { toFriendlyApiMessage } from '@/shared/lib/api-errors'
import type { TurfBooking } from '@/shared/types/pitchside'

export function BookingDetailPage() {
  const { bookingId } = useParams<{ bookingId: string }>()
  const [b, setB] = useState<TurfBooking | null>(null)
  const [err, setErr] = useState<string | null>(null)

  useEffect(() => {
    if (!bookingId) return
    let cancelled = false
    setErr(null)
    apiGet<TurfBooking>(`/api/v1/bookings/${encodeURIComponent(bookingId)}`)
      .then((row) => {
        if (!cancelled) setB(row)
      })
      .catch((e: unknown) => {
        if (!cancelled) {
          setB(null)
          setErr(toFriendlyApiMessage(e, 'Not found'))
        }
      })
    return () => {
      cancelled = true
    }
  }, [bookingId])

  if (!bookingId) {
    return (
      <>
        <PageHeader title="Booking" backTo="/book/mine" />
        <PageBody>
          <p className="text-sm text-charcoal/60">Missing booking.</p>
        </PageBody>
      </>
    )
  }

  return (
    <>
      <PageHeader title="Booking" backTo="/book/mine" />
      <PageBody>
        {err ? <p className="mb-3 text-sm text-sport-red">{err}</p> : null}
        {b ? (
          <SurfaceCard>
            <h1 className="font-display text-xl tracking-wide text-ink">{b.turfName.toUpperCase()}</h1>
            <p className="mt-2 text-sm text-charcoal/70">
              {b.date} · {b.gameMode}
            </p>
            <p className="mt-2 text-sm text-charcoal/75">Slots: {b.slots.join(', ')}</p>
            <p className="mt-3 text-sm text-charcoal/80">
              Total <span className="font-semibold text-ink">₹{b.totalInr}</span>
            </p>
            <p className="mt-2 text-sm text-charcoal/70">
              Status: <span className="font-medium text-ink">{b.status}</span>
              {b.splitPayment ? ' · split payment' : ''}
            </p>
            {b.createdAt ? (
              <p className="mt-3 font-stat text-xs tracking-wide text-charcoal/45">
                Booked {new Date(b.createdAt).toLocaleString()}
              </p>
            ) : null}
          </SurfaceCard>
        ) : !err ? (
          <p className="text-sm text-charcoal/60">Loading…</p>
        ) : null}
      </PageBody>
    </>
  )
}

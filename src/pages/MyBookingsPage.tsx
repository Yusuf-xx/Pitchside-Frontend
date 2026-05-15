import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { PageBody, PageHeader } from '@/components/layout/PageHeader'
import { EmptyState } from '@/components/ui/SurfaceCard'
import { apiGet } from '@/shared/api/http'
import { toFriendlyApiMessage } from '@/shared/lib/api-errors'
import type { TurfBooking } from '@/shared/types/pitchside'

export function MyBookingsPage() {
  const [rows, setRows] = useState<TurfBooking[]>([])
  const [err, setErr] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    setErr(null)
    apiGet<TurfBooking[]>('/api/v1/bookings')
      .then((list) => {
        if (!cancelled) setRows(list)
      })
      .catch((e: unknown) => {
        if (!cancelled) setErr(toFriendlyApiMessage(e, 'Failed to load'))
      })
    return () => {
      cancelled = true
    }
  }, [])

  return (
    <>
      <PageHeader title="My bookings" backTo="/book" />
      <PageBody>
        {err ? <p className="mb-3 text-sm text-sport-red">{err}</p> : null}
        <ul className="space-y-3">
          {rows.map((b) => (
            <li key={b.id}>
              <Link
                to={`/book/mine/${encodeURIComponent(b.id)}`}
                className="block rounded-3xl bg-white p-4 ring-1 ring-[color:var(--border)] shadow-sm transition hover:ring-royal/30"
              >
                <p className="font-semibold text-ink">{b.turfName}</p>
                <p className="mt-1 text-xs text-charcoal/60">
                  {b.date} · {b.gameMode} · {b.slots.join(', ')}
                </p>
                <p className="mt-1 text-xs text-charcoal/55">
                  ₹{b.totalInr} · {b.status}
                  {b.splitPayment ? ' · split' : ''}
                </p>
              </Link>
            </li>
          ))}
        </ul>
        {rows.length === 0 && !err ? (
          <EmptyState title="No bookings" body="Reserve a turf from the Book tab." />
        ) : null}
      </PageBody>
    </>
  )
}

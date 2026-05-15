import { type FormEvent, useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { IST_BOOKING_SLOTS } from '@/features/booking/booking-slots'
import { PageBody, PageHeader } from '@/components/layout/PageHeader'
import { PitchButton } from '@/components/ui/PitchButton'
import { PitchInput, PitchLabel, PitchSelect } from '@/components/ui/PitchInput'
import { SurfaceCard } from '@/components/ui/SurfaceCard'
import { FilterChip } from '@/components/ui/FilterChip'
import { apiGet, apiPost } from '@/shared/api/http'
import { toFriendlyApiMessage } from '@/shared/lib/api-errors'
import type { GameMode, TurfBooking, TurfSummary } from '@/shared/types/pitchside'

function todayIsoDate(): string {
  return new Date().toISOString().slice(0, 10)
}

export function CreateBookingPage() {
  const { turfId } = useParams<{ turfId: string }>()
  const navigate = useNavigate()
  const [turf, setTurf] = useState<TurfSummary | null>(null)
  const [loadErr, setLoadErr] = useState<string | null>(null)
  const [gameMode, setGameMode] = useState<GameMode>('FOOTBALL')
  const [bookingDate, setBookingDate] = useState(todayIsoDate)
  const [selectedSlots, setSelectedSlots] = useState<string[]>([])
  const [expectedPlayers, setExpectedPlayers] = useState(10)
  const [splitPayment, setSplitPayment] = useState(false)
  const [submitErr, setSubmitErr] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (!turfId) return
    let cancelled = false
    setLoadErr(null)
    apiGet<TurfSummary>(`/api/v1/turfs/${encodeURIComponent(turfId)}`)
      .then((t) => {
        if (!cancelled) {
          setTurf(t)
          setGameMode(t.modes[0] ?? 'FOOTBALL')
        }
      })
      .catch((e: unknown) => {
        if (!cancelled) {
          setTurf(null)
          setLoadErr(toFriendlyApiMessage(e, 'Not found'))
        }
      })
    return () => {
      cancelled = true
    }
  }, [turfId])

  const toggleSlot = (slot: string) => {
    setSelectedSlots((prev) =>
      prev.includes(slot) ? prev.filter((s) => s !== slot) : [...prev, slot].sort(),
    )
  }

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (!turfId || !turf) return
    if (selectedSlots.length === 0) {
      setSubmitErr('Pick at least one hour slot.')
      return
    }
    setSubmitErr(null)
    setLoading(true)
    try {
      const created = await apiPost<TurfBooking, Record<string, unknown>>('/api/v1/bookings', {
        turfId,
        date: bookingDate,
        slotStarts: selectedSlots,
        gameMode,
        expectedPlayers,
        splitPayment,
      })
      navigate(`/book/mine/${created.id}`, { replace: true })
    } catch (err: unknown) {
      setSubmitErr(toFriendlyApiMessage(err, 'Could not book'))
    } finally {
      setLoading(false)
    }
  }

  const estimatedTotal = turf ? selectedSlots.length * turf.priceInrPerHour : 0

  if (!turfId) {
    return (
      <>
        <PageHeader title="Reserve" backTo="/book" />
        <PageBody>
          <p className="text-sm text-charcoal/70">Missing turf.</p>
        </PageBody>
      </>
    )
  }

  return (
    <>
      <PageHeader title="Reserve slots" backTo={`/book/turf/${encodeURIComponent(turfId)}`} />
      <PageBody>
        {loadErr ? <p className="mb-3 text-sm text-sport-red">{loadErr}</p> : null}

        {turf ? (
          <SurfaceCard>
            <form onSubmit={(e) => void onSubmit(e)} className="space-y-4">
              <p className="text-sm text-charcoal/75">
                {turf.name} · ₹{turf.priceInrPerHour}/hr
              </p>

              <div>
                <PitchLabel>Mode</PitchLabel>
                <PitchSelect
                  value={gameMode}
                  onChange={(e) => setGameMode(e.target.value as GameMode)}
                  className="mt-1"
                >
                  {turf.modes.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </PitchSelect>
              </div>

              <div>
                <PitchLabel>Date</PitchLabel>
                <PitchInput
                  type="date"
                  required
                  min={todayIsoDate()}
                  value={bookingDate}
                  onChange={(e) => setBookingDate(e.target.value)}
                  className="mt-1"
                />
              </div>

              <div>
                <p className="font-stat text-[11px] font-bold tracking-widest text-charcoal/55">Hour slots (IST)</p>
                <div className="mt-2 flex max-h-48 flex-wrap gap-2 overflow-y-auto">
                  {IST_BOOKING_SLOTS.map((slot) => (
                    <FilterChip
                      key={slot}
                      active={selectedSlots.includes(slot)}
                      onClick={() => toggleSlot(slot)}
                      className="font-stat tracking-normal"
                    >
                      {slot}
                    </FilterChip>
                  ))}
                </div>
              </div>

              <div>
                <PitchLabel>Expected players</PitchLabel>
                <PitchInput
                  type="number"
                  min={2}
                  required
                  value={expectedPlayers}
                  onChange={(e) => setExpectedPlayers(Number(e.target.value))}
                  className="mt-1"
                />
              </div>

              <label className="flex items-center gap-2 text-sm text-charcoal/80">
                <input
                  type="checkbox"
                  checked={splitPayment}
                  onChange={(e) => setSplitPayment(e.target.checked)}
                  className="rounded accent-royal"
                />
                Split payment with squad (holds as pending until paid)
              </label>

              <p className="text-sm text-charcoal/70">
                Estimated total: <span className="font-semibold text-ink">₹{estimatedTotal}</span>
              </p>

              {submitErr ? <p className="text-sm text-sport-red">{submitErr}</p> : null}

              <PitchButton type="submit" variant="royal" fullWidth disabled={loading}>
                {loading ? 'Booking…' : 'Confirm booking'}
              </PitchButton>
            </form>
          </SurfaceCard>
        ) : !loadErr ? (
          <p className="text-sm text-charcoal/60">Loading…</p>
        ) : null}
      </PageBody>
    </>
  )
}

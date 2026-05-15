import { type FormEvent, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { AuthPageLayout } from '@/components/layout/AuthPageLayout'
import { PitchButton } from '@/components/ui/PitchButton'
import { PitchInput, PitchLabel, PitchTextarea } from '@/components/ui/PitchInput'
import { SurfaceCard } from '@/components/ui/SurfaceCard'
import { isPartnerInterestSource } from '@/shared/lib/partner-interest'
import { apiPost } from '@/shared/api/http'
import { toFriendlyApiMessage } from '@/shared/lib/api-errors'
import type { PartnerTurfInterestResponse } from '@/shared/types/pitchside'

export function PartnerTurfInterestPage() {
  const [params] = useSearchParams()
  const sourceFromQuery = params.get('source')
  const initialSource = isPartnerInterestSource(sourceFromQuery) ? sourceFromQuery : 'WEB_FORM'

  const [turfName, setTurfName] = useState('')
  const [city, setCity] = useState('')
  const [contactNumber, setContactNumber] = useState('')
  const [email, setEmail] = useState('')
  const [notes, setNotes] = useState('')
  const [source] = useState(initialSource)
  const [err, setErr] = useState<string | null>(null)
  const [done, setDone] = useState<PartnerTurfInterestResponse | null>(null)
  const [loading, setLoading] = useState(false)

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setErr(null)
    setLoading(true)
    try {
      const body: {
        turfName: string
        city: string
        contactNumber: string
        email: string
        notes?: string
        source: string
      } = {
        turfName: turfName.trim(),
        city: city.trim(),
        contactNumber: contactNumber.trim(),
        email: email.trim(),
        source,
      }
      const nt = notes.trim()
      if (nt) body.notes = nt.slice(0, 2000)
      const res = await apiPost<PartnerTurfInterestResponse, typeof body>(
        '/api/v1/partners/turf-interest',
        body,
      )
      setDone(res)
    } catch (e: unknown) {
      setErr(toFriendlyApiMessage(e, 'Something went wrong'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthPageLayout
      title="Partner your turf"
      subtitle="List your venue for bookings and discovery"
      footer={
        <p className="text-center text-xs text-charcoal/55">
          Players looking to book?{' '}
          <Link to="/book" className="font-semibold text-royal underline">
            Find turfs
          </Link>
        </p>
      }
    >
      <p className="text-sm leading-relaxed text-charcoal/70">
        We will follow up on this email about listings, split-pay slots, and player discovery in your city.
      </p>
      {done ? (
        <SurfaceCard className="mt-6 border-confirm/30 bg-confirm/5">
          <p className="text-sm font-medium text-ink">Thanks — we received your details.</p>
          <p className="mt-2 text-xs text-charcoal/60">Ref {done.id.slice(0, 8)}…</p>
          <div className="mt-4 flex flex-wrap gap-4">
            <Link to="/book" className="text-sm font-semibold text-royal underline">
              Browse turfs
            </Link>
            <Link to="/" className="text-sm font-semibold text-royal underline">
              Home
            </Link>
          </div>
        </SurfaceCard>
      ) : (
        <form onSubmit={(e) => void onSubmit(e)} className="mt-6 space-y-4">
          <div>
            <PitchLabel>Venue / turf name</PitchLabel>
            <PitchInput
              type="text"
              required
              autoComplete="organization"
              value={turfName}
              onChange={(e) => setTurfName(e.target.value)}
              maxLength={120}
              placeholder="e.g. AstroKick Arena"
              className="mt-1"
            />
          </div>
          <div>
            <PitchLabel>City</PitchLabel>
            <PitchInput
              type="text"
              required
              value={city}
              onChange={(e) => setCity(e.target.value)}
              maxLength={80}
              placeholder="e.g. Bengaluru"
              className="mt-1"
            />
          </div>
          <div>
            <PitchLabel>WhatsApp / phone</PitchLabel>
            <PitchInput
              type="tel"
              required
              autoComplete="tel"
              value={contactNumber}
              onChange={(e) => setContactNumber(e.target.value)}
              placeholder="+91 …"
              className="mt-1"
            />
          </div>
          <div>
            <PitchLabel>Email</PitchLabel>
            <PitchInput
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="mt-1"
            />
          </div>
          <div>
            <PitchLabel>
              Notes <span className="font-normal text-charcoal/45">(optional)</span>
            </PitchLabel>
            <PitchTextarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              maxLength={2000}
              rows={3}
              placeholder="Pitch size, peak hours, partnership questions…"
              className="mt-1"
            />
          </div>
          {source !== 'WEB_FORM' ? (
            <p className="text-[10px] text-charcoal/45">
              Source tag: <span className="font-mono text-charcoal/60">{source}</span>
            </p>
          ) : null}
          {err ? <p className="text-sm text-sport-red">{err}</p> : null}
          <PitchButton type="submit" variant="royal" fullWidth disabled={loading}>
            {loading ? 'Sending…' : 'Submit interest'}
          </PitchButton>
        </form>
      )}
    </AuthPageLayout>
  )
}

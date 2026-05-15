import { type FormEvent, useState } from 'react'
import { Link } from 'react-router-dom'
import { AuthPageLayout } from '@/components/layout/AuthPageLayout'
import { PitchButton } from '@/components/ui/PitchButton'
import { PitchInput, PitchLabel } from '@/components/ui/PitchInput'
import { SurfaceCard } from '@/components/ui/SurfaceCard'
import { apiPost } from '@/shared/api/http'
import { toFriendlyApiMessage } from '@/shared/lib/api-errors'
import type { WaitlistProgram, WaitlistSignupResponse } from '@/shared/types/pitchside'

export function WaitlistPage() {
  const [email, setEmail] = useState('')
  const [city, setCity] = useState('')
  const [program] = useState<WaitlistProgram>('SCOUT_MODE')
  const [err, setErr] = useState<string | null>(null)
  const [done, setDone] = useState<WaitlistSignupResponse | null>(null)
  const [loading, setLoading] = useState(false)

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setErr(null)
    setLoading(true)
    try {
      const body: { program: WaitlistProgram; email: string; city?: string } = {
        program,
        email: email.trim(),
      }
      if (city.trim()) body.city = city.trim()
      const res = await apiPost<WaitlistSignupResponse, typeof body>('/api/v1/waitlist', body)
      setDone(res)
    } catch (e: unknown) {
      setErr(toFriendlyApiMessage(e, 'Something went wrong'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthPageLayout
      title="Scout mode waitlist"
      subtitle="Early access for organizers and power players"
      footer={
        <p className="text-center text-xs text-charcoal/55">
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-royal underline">
            Log in
          </Link>
        </p>
      }
    >
      <p className="text-sm leading-relaxed text-charcoal/70">
        Leave your email and we will reach out when slots open.
      </p>
      {done ? (
        <SurfaceCard className="mt-6 border-confirm/30 bg-confirm/5">
          <p className="text-sm font-medium text-ink">You are on the list.</p>
          <p className="mt-2 font-stat text-[11px] font-bold tracking-wider text-charcoal/55">REFERENCE ID</p>
          <p className="mt-1 break-all font-mono text-sm font-medium text-ink">{done.id}</p>
          <Link to="/" className="mt-4 inline-block text-sm font-semibold text-royal underline">
            Back to home
          </Link>
        </SurfaceCard>
      ) : (
        <form onSubmit={(e) => void onSubmit(e)} className="mt-6 space-y-4">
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
            <PitchLabel>City (optional)</PitchLabel>
            <PitchInput
              value={city}
              onChange={(e) => setCity(e.target.value)}
              maxLength={80}
              placeholder="Where you play most"
              className="mt-1"
            />
          </div>
          <input type="hidden" name="program" value={program} readOnly />
          {err ? <p className="text-sm text-sport-red">{err}</p> : null}
          <PitchButton type="submit" variant="royal" fullWidth disabled={loading}>
            {loading ? 'Joining…' : 'Join waitlist'}
          </PitchButton>
        </form>
      )}
    </AuthPageLayout>
  )
}

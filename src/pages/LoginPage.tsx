import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { AuthPageLayout } from '@/components/layout/AuthPageLayout'
import { PitchButton } from '@/components/ui/PitchButton'
import { PitchInput, PitchLabel } from '@/components/ui/PitchInput'
import { apiPost, apiGet } from '@/shared/api/http'
import { isApiError, toFriendlyApiMessage } from '@/shared/lib/api-errors'
import { setAuthTokens } from '@/shared/auth/token-storage'
import type { AuthTokens, UserProfile } from '@/shared/types/pitchside'

const schema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
})

type Form = z.infer<typeof schema>

const LOGIN_INVALID_PASSWORD = 'LOGIN_INVALID_PASSWORD'
const LOGIN_EMAIL_NOT_FOUND = 'LOGIN_EMAIL_NOT_FOUND'

export function LoginPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const sessionExpired = Boolean((location.state as { sessionExpired?: boolean } | null)?.sessionExpired)
  const [error, setError] = useState<string | null>(null)
  const wrongPasswordStreak = useRef(0)
  const lastEmailForStreak = useRef<string | null>(null)
  const { register, handleSubmit, formState, watch } = useForm<Form>({
    resolver: zodResolver(schema),
  })
  const emailWatched = watch('email')

  useEffect(() => {
    const normalized = (emailWatched ?? '').trim().toLowerCase()
    if (normalized !== lastEmailForStreak.current) {
      wrongPasswordStreak.current = 0
      lastEmailForStreak.current = normalized || null
    }
  }, [emailWatched])

  const onSubmit = handleSubmit(async (values) => {
    setError(null)
    try {
      const tokens = await apiPost<AuthTokens, Form>('/api/v1/auth/login', values)
      wrongPasswordStreak.current = 0
      setAuthTokens(tokens)
      const me = await apiGet<UserProfile>('/api/v1/users/me')
      const rawFrom = (location.state as { from?: string } | null)?.from
      const from = typeof rawFrom === 'string' && rawFrom.startsWith('/') ? rawFrom : '/'
      navigate(me.onboardingCompleted ? from : '/onboarding', { replace: true })
    } catch (e: unknown) {
      if (isApiError(e) && e.status === 401) {
        if (e.message === LOGIN_EMAIL_NOT_FOUND) {
          wrongPasswordStreak.current = 0
        } else if (e.message === LOGIN_INVALID_PASSWORD) {
          wrongPasswordStreak.current += 1
        }
      }
      let msg = toFriendlyApiMessage(e, 'Login failed')
      if (
        isApiError(e) &&
        e.status === 401 &&
        e.message === LOGIN_INVALID_PASSWORD &&
        wrongPasswordStreak.current >= 3
      ) {
        msg = `${msg} You can reset your password using Forgot password below.`
      }
      setError(msg)
    }
  })

  return (
    <AuthPageLayout
      title="Log in"
      subtitle="Welcome back to the pitch"
      footer={
        <>
          <p className="text-center text-sm text-charcoal/60">
            New here?{' '}
            <Link className="font-semibold text-royal" to="/register">
              Create an account
            </Link>
          </p>
          <p className="mt-3 text-center text-xs text-charcoal/50">
            <Link className="text-royal underline" to="/forgot-password">
              Forgot password?
            </Link>
          </p>
          <p className="mt-3 text-center text-xs text-charcoal/50">
            <Link className="text-royal underline" to="/waitlist">
              Scout mode waitlist
            </Link>
          </p>
        </>
      }
    >
      {sessionExpired ? (
        <div className="mb-4 rounded-2xl border border-gold/40 bg-gold/15 px-3 py-2 text-sm text-ink">
          Your session expired. Please sign in again to continue.
        </div>
      ) : null}
      {error ? (
        <div className="mb-4 rounded-2xl border border-sport-red/30 bg-sport-red/10 px-3 py-2 text-sm text-sport-red">
          {error}
        </div>
      ) : null}
      <form className="space-y-4" onSubmit={onSubmit}>
        <label className="block space-y-1.5">
          <PitchLabel>EMAIL</PitchLabel>
          <PitchInput type="email" autoComplete="email" {...register('email')} />
        </label>
        <label className="block space-y-1.5">
          <PitchLabel>PASSWORD</PitchLabel>
          <PitchInput type="password" autoComplete="current-password" {...register('password')} />
        </label>
        <PitchButton type="submit" variant="royal" fullWidth disabled={formState.isSubmitting}>
          {formState.isSubmitting ? 'Signing in…' : 'Sign in'}
        </PitchButton>
      </form>
    </AuthPageLayout>
  )
}

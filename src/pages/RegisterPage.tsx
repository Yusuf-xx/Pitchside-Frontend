import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { AuthPageLayout } from '@/components/layout/AuthPageLayout'
import { PitchButton } from '@/components/ui/PitchButton'
import { PitchInput, PitchLabel } from '@/components/ui/PitchInput'
import { apiPost } from '@/shared/api/http'
import { toFriendlyApiMessage } from '@/shared/lib/api-errors'
import { setAuthTokens } from '@/shared/auth/token-storage'
import type { AuthTokens } from '@/shared/types/pitchside'

const schema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  displayName: z.string().min(2),
})

type Form = z.infer<typeof schema>

export function RegisterPage() {
  const navigate = useNavigate()
  const [error, setError] = useState<string | null>(null)
  const { register, handleSubmit, formState } = useForm<Form>({
    resolver: zodResolver(schema),
  })

  const onSubmit = handleSubmit(async (values) => {
    setError(null)
    try {
      const tokens = await apiPost<AuthTokens, Form>('/api/v1/auth/register', values)
      setAuthTokens(tokens)
      navigate('/onboarding', { replace: true })
    } catch (e) {
      setError(toFriendlyApiMessage(e, 'Registration failed'))
    }
  })

  return (
    <AuthPageLayout
      title="Sign up"
      subtitle="Create your football identity"
      footer={
        <p className="text-center text-sm text-charcoal/60">
          Already have an account?{' '}
          <Link className="font-semibold text-royal" to="/login">
            Log in
          </Link>
        </p>
      }
    >
      <div className="mb-3 text-left">
        <Link to="/login" className="text-sm text-royal hover:underline">
          ← Back to log in
        </Link>
      </div>
      {error ? (
        <div className="mb-4 rounded-2xl border border-sport-red/30 bg-sport-red/10 px-3 py-2 text-sm text-sport-red">
          {error}
        </div>
      ) : null}
      <form className="space-y-4" onSubmit={onSubmit}>
        <label className="block space-y-1.5">
          <PitchLabel>DISPLAY NAME</PitchLabel>
          <PitchInput {...register('displayName')} />
        </label>
        <label className="block space-y-1.5">
          <PitchLabel>EMAIL</PitchLabel>
          <PitchInput type="email" autoComplete="email" {...register('email')} />
        </label>
        <label className="block space-y-1.5">
          <PitchLabel>PASSWORD (MIN 8)</PitchLabel>
          <PitchInput type="password" autoComplete="new-password" {...register('password')} />
        </label>
        <PitchButton type="submit" variant="royal" fullWidth disabled={formState.isSubmitting}>
          {formState.isSubmitting ? 'Creating…' : 'Create account'}
        </PitchButton>
      </form>
    </AuthPageLayout>
  )
}

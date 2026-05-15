import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { AuthPageLayout } from '@/components/layout/AuthPageLayout'
import { PitchButton } from '@/components/ui/PitchButton'
import { PitchInput, PitchLabel } from '@/components/ui/PitchInput'
import { apiPost } from '@/shared/api/http'
import { toFriendlyApiMessage } from '@/shared/lib/api-errors'

const schema = z.object({
  email: z.string().email(),
})

type Form = z.infer<typeof schema>
type ForgotPasswordResponse = { message: string }

export function ForgotPasswordPage() {
  const [message, setMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const { register, handleSubmit, formState } = useForm<Form>({
    resolver: zodResolver(schema),
  })

  const onSubmit = handleSubmit(async (values) => {
    setError(null)
    setMessage(null)
    try {
      const res = await apiPost<ForgotPasswordResponse, Form>('/api/v1/auth/forgot-password', values)
      setMessage(res.message)
    } catch (e) {
      setError(toFriendlyApiMessage(e, 'Could not request reset'))
    }
  })

  return (
    <AuthPageLayout
      title="Forgot password"
      subtitle="We will email you a reset link"
      footer={
        <p className="text-center text-sm text-charcoal/60">
          Back to{' '}
          <Link className="font-semibold text-royal" to="/login">
            Login
          </Link>
        </p>
      }
    >
      {message ? (
        <div className="mb-4 rounded-2xl border border-confirm/30 bg-confirm/10 px-3 py-2 text-sm text-confirm">
          {message}
        </div>
      ) : null}
      {error ? (
        <div className="mb-4 rounded-2xl border border-sport-red/30 bg-sport-red/10 px-3 py-2 text-sm text-sport-red">
          {error}
        </div>
      ) : null}
      <form className="space-y-4" onSubmit={onSubmit}>
        <label className="block space-y-1.5">
          <PitchLabel>ACCOUNT EMAIL</PitchLabel>
          <PitchInput type="email" autoComplete="email" {...register('email')} />
        </label>
        <PitchButton type="submit" variant="royal" fullWidth disabled={formState.isSubmitting}>
          {formState.isSubmitting ? 'Sending…' : 'Send reset link'}
        </PitchButton>
      </form>
    </AuthPageLayout>
  )
}

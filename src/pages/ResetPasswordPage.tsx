import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { AuthPageLayout } from '@/components/layout/AuthPageLayout'
import { PitchButton } from '@/components/ui/PitchButton'
import { PitchInput, PitchLabel } from '@/components/ui/PitchInput'
import { apiPost } from '@/shared/api/http'
import { toFriendlyApiMessage } from '@/shared/lib/api-errors'

const schema = z
  .object({
    token: z.string().min(10),
    newPassword: z.string().min(8),
    confirmPassword: z.string().min(8),
  })
  .refine((v) => v.newPassword === v.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords must match',
  })

type Form = z.infer<typeof schema>
type ResetPasswordResponse = { message: string }

export function ResetPasswordPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const presetToken = searchParams.get('token') ?? ''
  const [error, setError] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const { register, handleSubmit, formState } = useForm<Form>({
    resolver: zodResolver(schema),
    defaultValues: { token: presetToken },
  })

  const onSubmit = handleSubmit(async ({ token, newPassword }) => {
    setError(null)
    setMessage(null)
    try {
      const res = await apiPost<ResetPasswordResponse, { token: string; newPassword: string }>(
        '/api/v1/auth/reset-password',
        { token, newPassword },
      )
      setMessage(res.message)
      setTimeout(() => {
        navigate('/login', { replace: true })
      }, 1200)
    } catch (e) {
      setError(toFriendlyApiMessage(e, 'Reset failed'))
    }
  })

  return (
    <AuthPageLayout
      title="Reset password"
      subtitle="Enter your reset token and new password"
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
          <PitchLabel>RESET TOKEN</PitchLabel>
          <PitchInput {...register('token')} />
        </label>
        <label className="block space-y-1.5">
          <PitchLabel>NEW PASSWORD</PitchLabel>
          <PitchInput type="password" autoComplete="new-password" {...register('newPassword')} />
        </label>
        <label className="block space-y-1.5">
          <PitchLabel>CONFIRM PASSWORD</PitchLabel>
          <PitchInput type="password" autoComplete="new-password" {...register('confirmPassword')} />
        </label>
        <PitchButton type="submit" variant="royal" fullWidth disabled={formState.isSubmitting}>
          {formState.isSubmitting ? 'Resetting…' : 'Reset password'}
        </PitchButton>
      </form>
    </AuthPageLayout>
  )
}

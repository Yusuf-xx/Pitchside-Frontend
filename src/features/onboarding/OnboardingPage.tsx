import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { InkHeader } from '@/components/layout/InkHeader'
import { PageBody } from '@/components/layout/PageHeader'
import { FilterChip } from '@/components/ui/FilterChip'
import { PitchButton } from '@/components/ui/PitchButton'
import { PitchInput, PitchLabel, PitchSelect } from '@/components/ui/PitchInput'
import { SurfaceCard } from '@/components/ui/SurfaceCard'
import { apiGet, apiPost } from '@/shared/api/http'
import { clearAuthTokens } from '@/shared/auth/token-storage'
import { toFriendlyApiMessage } from '@/shared/lib/api-errors'
import { cn } from '@/shared/lib/cn'
import type { GameMode, OnboardingStatus, UserProfile } from '@/shared/types/pitchside'
import {
  AGE_GROUPS,
  FOOT_OPTIONS,
  formatOptionsForModes,
  POSITIONS,
  SKILL_LEVELS,
} from '@/features/onboarding/options'
import { PITCHSIDE_CITY_SET, pitchsideCitySelectOptions } from '@/shared/data/pitchside-cities'
import { profileDobInputBounds, profileDobErrorMessage, validateProfileDobYmd } from '@/shared/lib/profile-dob'

const GAME_MODES = ['FOOTBALL', 'FUTSAL', 'CRICKET'] as const

const personalSchema = z.object({
  displayName: z.string().min(2),
  photoUrl: z.string().max(2048).optional(),
  city: z
    .string()
    .min(1, 'Choose your city.')
    .refine((c) => PITCHSIDE_CITY_SET.has(c), { message: 'Pick your city from the list.' }),
  dateOfBirth: z
    .string()
    .min(1, 'Enter your date of birth.')
    .superRefine((val, ctx) => {
      const err = validateProfileDobYmd(val)
      if (err) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, message: profileDobErrorMessage(err) })
      }
    }),
  ageGroup: z.enum(AGE_GROUPS),
  primaryMode: z.enum(GAME_MODES),
  activeModes: z.array(z.enum(GAME_MODES)).min(1),
})

type PersonalForm = z.infer<typeof personalSchema>

function modeLabel(m: GameMode) {
  if (m === 'FOOTBALL') return 'Football ⚽'
  if (m === 'FUTSAL') return 'Futsal 🥅'
  return 'Cricket 🏏'
}

export function OnboardingPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const editMode = searchParams.get('edit') === '1'
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [step, setStep] = useState(0)
  const [activeModes, setActiveModes] = useState<GameMode[]>(['FOOTBALL'])
  const [formats, setFormats] = useState<string[]>([])
  const [identity, setIdentity] = useState<
    Partial<
      Record<
        GameMode,
        {
          position: string
          preferredFoot?: string
          skillLevel: (typeof SKILL_LEVELS)[number]
        }
      >
    >
  >({})

  const personalForm = useForm<PersonalForm>({
    resolver: zodResolver(personalSchema),
    defaultValues: {
      displayName: '',
      photoUrl: '',
      city: '',
      dateOfBirth: '',
      ageGroup: 'OPEN',
      primaryMode: 'FOOTBALL',
      activeModes: ['FOOTBALL'],
    },
  })

  const watchedCity = personalForm.watch('city')
  const cityOptions = useMemo(() => pitchsideCitySelectOptions(watchedCity ?? ''), [watchedCity])
  const dobBounds = useMemo(() => profileDobInputBounds(), [])

  const goBack = () => {
    setError(null)
    setStep((prev) => Math.max(0, prev - 1))
  }

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        const s = await apiGet<OnboardingStatus>('/api/v1/onboarding/status')
        if (cancelled) return
        if (s.onboardingCompleted && !editMode) {
          navigate('/card', { replace: true })
          return
        }
        if (s.displayName) {
          try {
            const u = await apiGet<UserProfile>('/api/v1/users/me')
            if (!cancelled) {
              personalForm.reset({
                displayName: u.displayName,
                photoUrl: u.photoUrl ?? '',
                city: u.city === 'TBD' ? '' : u.city,
                dateOfBirth: u.dateOfBirth ?? '',
                ageGroup: u.ageGroup as PersonalForm['ageGroup'],
                primaryMode: u.primaryMode,
                activeModes: u.activeModes.length ? u.activeModes : ['FOOTBALL'],
              })
            }
          } catch {
            personalForm.reset({
              displayName: s.displayName,
              photoUrl: '',
              city: s.city ?? '',
              dateOfBirth: '',
              ageGroup: 'OPEN',
              primaryMode: (s.primaryMode ?? 'FOOTBALL') as GameMode,
              activeModes: (s.activeModes?.length ? s.activeModes : ['FOOTBALL']) as GameMode[],
            })
          }
        }
        if (s.savedFormats?.length) {
          setFormats(s.savedFormats)
        } else {
          setFormats([])
        }
        if (s.savedGameIdentities?.length) {
          const next: Partial<
            Record<
              GameMode,
              {
                position: string
                preferredFoot?: string
                skillLevel: (typeof SKILL_LEVELS)[number]
              }
            >
          > = {}
          for (const row of s.savedGameIdentities) {
            const mode = row.mode
            next[mode] = {
              position: row.position,
              preferredFoot: row.preferredFoot,
              skillLevel: row.skillLevel as (typeof SKILL_LEVELS)[number],
            }
          }
          setIdentity(next)
        } else {
          setIdentity({})
        }
        const uiStep =
          s.onboardingStep >= 3 ? 3 : s.onboardingStep >= 2 ? 2 : s.onboardingStep >= 1 ? 1 : 0
        setStep(uiStep)
        if (s.activeModes?.length) setActiveModes(s.activeModes)
      } catch (e) {
        if (!cancelled) setError(toFriendlyApiMessage(e, 'Failed to load status'))
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [navigate, editMode])

  const formatChoices = useMemo(() => formatOptionsForModes(activeModes), [activeModes])

  const toggleMode = (m: GameMode, checked: boolean) => {
    const cur = new Set(personalForm.getValues('activeModes'))
    if (checked) cur.add(m)
    else cur.delete(m)
    if (cur.size === 0) return
    const next = [...cur] as GameMode[]
    personalForm.setValue('activeModes', next)
    if (!next.includes(personalForm.getValues('primaryMode'))) {
      personalForm.setValue('primaryMode', next[0])
    }
  }

  const submitPersonal = personalForm.handleSubmit(async (values) => {
    setError(null)
    try {
      await apiPost('/api/v1/onboarding/steps/personal', {
        displayName: values.displayName,
        photoUrl: values.photoUrl?.trim() || undefined,
        city: values.city,
        dateOfBirth: values.dateOfBirth,
        ageGroup: values.ageGroup,
        activeModes: values.activeModes,
        primaryMode: values.primaryMode,
      })
      setActiveModes(values.activeModes)
      setStep(1)
    } catch (e) {
      setError(toFriendlyApiMessage(e, 'Save failed'))
    }
  })

  const submitIdentity = async () => {
    setError(null)
    const identities = activeModes.map((mode) => {
      const row = identity[mode]
      if (!row?.position || !row.skillLevel) {
        throw new Error(`Complete all fields for ${modeLabel(mode)}`)
      }
      if (mode === 'FOOTBALL' || mode === 'FUTSAL') {
        if (!row.preferredFoot) throw new Error(`Select preferred foot for ${modeLabel(mode)}`)
      }
      return {
        mode,
        position: row.position,
        preferredFoot: mode === 'CRICKET' ? undefined : row.preferredFoot,
        skillLevel: row.skillLevel,
      }
    })
    try {
      await apiPost('/api/v1/onboarding/steps/game-identity', { identities })
      setStep(2)
    } catch (e) {
      setError(toFriendlyApiMessage(e, 'Save failed'))
    }
  }

  const submitFormats = async () => {
    setError(null)
    if (formats.length === 0) {
      setError('Pick at least one format')
      return
    }
    try {
      await apiPost('/api/v1/onboarding/steps/formats', { formats })
      setStep(3)
    } catch (e) {
      setError(toFriendlyApiMessage(e, 'Save failed'))
    }
  }

  const finish = async () => {
    setError(null)
    try {
      await apiPost('/api/v1/onboarding/complete', {})
      navigate(editMode ? '/profile' : '/card', { replace: true })
    } catch (e) {
      setError(toFriendlyApiMessage(e, 'Could not finish'))
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-off-white lg:bg-surface-2">
        <div className="mx-auto w-full max-w-md lg:max-w-2xl">
          <InkHeader pb="pb-7">
            <div className="font-stat text-[11px] tracking-[0.3em] text-white/60">SETUP</div>
            <h1 className="font-display text-2xl tracking-wide">ONBOARDING</h1>
          </InkHeader>
          <PageBody>
            <SurfaceCard>
              <p className="text-sm text-charcoal/60">Loading…</p>
            </SurfaceCard>
          </PageBody>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-off-white lg:bg-surface-2">
      <div className="mx-auto w-full max-w-md lg:max-w-2xl">
      <InkHeader pb="pb-7">
        <div className="font-stat text-[11px] tracking-[0.3em] text-white/60">SETUP</div>
        <h1 className="font-display text-2xl tracking-wide">BUILD YOUR PROFILE</h1>
      </InkHeader>
      <PageBody>
        <div className="mb-4 flex gap-1">
          {[0, 1, 2, 3].map((i) => (
            <div
              key={i}
              className={cn('h-1 flex-1 rounded-full', i <= step ? 'bg-gold' : 'bg-sky-tint')}
            />
          ))}
        </div>

        {error ? (
          <SurfaceCard className="mb-4 border-sport-red/35 bg-red-500/[0.06]">
            <p className="text-sm text-sport-red">{error}</p>
          </SurfaceCard>
        ) : null}

      {step === 0 ? (
        <SurfaceCard>
          <form className="space-y-4" onSubmit={submitPersonal}>
            <Field label="Display name">
              <PitchInput {...personalForm.register('displayName')} />
            </Field>
            <Field label="Profile photo URL (optional)">
              <PitchInput {...personalForm.register('photoUrl')} />
            </Field>
            <Field label="City" error={personalForm.formState.errors.city?.message}>
              <PitchSelect {...personalForm.register('city')}>
                <option value="">Select city…</option>
                {cityOptions.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </PitchSelect>
            </Field>
            <Field label="Date of birth" error={personalForm.formState.errors.dateOfBirth?.message}>
              <PitchInput
                type="date"
                min={dobBounds.min}
                max={dobBounds.max}
                {...personalForm.register('dateOfBirth')}
              />
            </Field>
            <Field label="Age group">
              <PitchSelect {...personalForm.register('ageGroup')}>
                {AGE_GROUPS.map((a) => (
                  <option key={a} value={a}>
                    {a.replace(/_/g, ' ')}
                  </option>
                ))}
              </PitchSelect>
            </Field>
            <Field label="Game modes you play">
              <div className="flex flex-wrap gap-2">
                {(['FOOTBALL', 'FUTSAL', 'CRICKET'] as const).map((m) => (
                  <label
                    key={m}
                    className="flex cursor-pointer items-center gap-2 rounded-full border border-[color:var(--border)] bg-sky-tint/50 px-3 py-1.5 text-xs font-bold text-charcoal/90"
                  >
                    <input
                      type="checkbox"
                      className="accent-royal"
                      checked={personalForm.watch('activeModes').includes(m)}
                      onChange={(e) => toggleMode(m, e.target.checked)}
                    />
                    {modeLabel(m)}
                  </label>
                ))}
              </div>
            </Field>
            <Field label="Primary mode (default filter)">
              <div className="flex flex-wrap gap-2">
                {personalForm.watch('activeModes').map((m) => (
                  <FilterChip
                    key={m}
                    active={personalForm.watch('primaryMode') === m}
                    onClick={() => personalForm.setValue('primaryMode', m)}
                  >
                    {modeLabel(m)}
                  </FilterChip>
                ))}
              </div>
            </Field>
            <div className="flex gap-2 pt-1">
              <PitchButton
                type="button"
                variant="outline"
                className="flex-1"
                onClick={() => {
                  clearAuthTokens()
                  navigate('/login')
                }}
              >
                Log in
              </PitchButton>
              <PitchButton type="submit" variant="royal" className="flex-1">
                Continue
              </PitchButton>
            </div>
          </form>
        </SurfaceCard>
      ) : null}

      {step === 1 ? (
        <div className="space-y-6">
          <p className="text-sm text-charcoal/75">Set your on-pitch identity for each mode.</p>
          {activeModes.map((mode) => (
            <SurfaceCard key={mode}>
              <PitchLabel className="mb-3 block">{modeLabel(mode)}</PitchLabel>
              <Field label="Position">
                <PitchSelect
                  value={identity[mode]?.position ?? ''}
                  onChange={(e) =>
                    setIdentity((prev) => ({
                      ...prev,
                      [mode]: {
                        position: e.target.value,
                        preferredFoot: prev[mode]?.preferredFoot,
                        skillLevel: prev[mode]?.skillLevel ?? 'INTERMEDIATE',
                      },
                    }))
                  }
                >
                  <option value="">Select…</option>
                  {POSITIONS[mode].map((p) => (
                    <option key={p} value={p}>
                      {p.replace(/_/g, ' ')}
                    </option>
                  ))}
                </PitchSelect>
              </Field>
              {mode !== 'CRICKET' ? (
                <Field label="Preferred foot">
                  <PitchSelect
                    className="mt-3"
                    value={identity[mode]?.preferredFoot ?? ''}
                    onChange={(e) =>
                      setIdentity((prev) => ({
                        ...prev,
                        [mode]: {
                          position: prev[mode]?.position ?? '',
                          preferredFoot: e.target.value,
                          skillLevel: prev[mode]?.skillLevel ?? 'INTERMEDIATE',
                        },
                      }))
                    }
                  >
                    <option value="">Select…</option>
                    {FOOT_OPTIONS.map((f) => (
                      <option key={f} value={f}>
                        {f}
                      </option>
                    ))}
                  </PitchSelect>
                </Field>
              ) : null}
              <Field label="Skill level">
                <PitchSelect
                  className="mt-3"
                  value={identity[mode]?.skillLevel ?? 'INTERMEDIATE'}
                  onChange={(e) =>
                    setIdentity((prev) => ({
                      ...prev,
                      [mode]: {
                        position: prev[mode]?.position ?? '',
                        preferredFoot: prev[mode]?.preferredFoot,
                        skillLevel: e.target.value as (typeof SKILL_LEVELS)[number],
                      },
                    }))
                  }
                >
                  {SKILL_LEVELS.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </PitchSelect>
              </Field>
            </SurfaceCard>
          ))}
          <div className="flex gap-2 pt-1">
            <PitchButton type="button" variant="outline" className="flex-1" onClick={goBack}>
              Back
            </PitchButton>
            <PitchButton
              type="button"
              variant="royal"
              className="flex-1"
              onClick={() => {
                void submitIdentity().catch((e: unknown) =>
                  setError(toFriendlyApiMessage(e, 'Invalid form')),
                )
              }}
            >
              Continue
            </PitchButton>
          </div>
        </div>
      ) : null}

      {step === 2 ? (
        <SurfaceCard>
          <p className="text-sm text-charcoal/70">Pick the formats you want to see first in feeds.</p>
          <div className="mt-4 flex flex-wrap gap-2">
            {formatChoices.map((f) => {
              const on = formats.includes(f)
              return (
                <FilterChip
                  key={f}
                  active={on}
                  onClick={() => setFormats((prev) => (on ? prev.filter((x) => x !== f) : [...prev, f]))}
                >
                  {f}
                </FilterChip>
              )
            })}
          </div>
          <div className="mt-6 flex gap-2 pt-1">
            <PitchButton type="button" variant="outline" className="flex-1" onClick={goBack}>
              Back
            </PitchButton>
            <PitchButton type="button" variant="royal" className="flex-1" onClick={() => void submitFormats()}>
              Continue
            </PitchButton>
          </div>
        </SurfaceCard>
      ) : null}

      {step === 3 ? (
        <SurfaceCard className="text-center">
          <p className="text-sm text-charcoal/80">
            You&apos;re ready. We&apos;ll generate your PITCHSIDE player card from your profile — OVR, stat spread,
            rarity, and badges update as you play.
          </p>
          <div className="mt-6 flex gap-2 pt-2">
            <PitchButton type="button" variant="outline" className="flex-1" onClick={goBack}>
              Back
            </PitchButton>
            <PitchButton type="button" variant="royal" className="flex-1 !bg-confirm hover:brightness-105" onClick={() => void finish()}>
              Generate my card
            </PitchButton>
          </div>
        </SurfaceCard>
      ) : null}
      </PageBody>
      </div>
    </div>
  )
}

function Field({
  label,
  error,
  children,
}: {
  label: string
  error?: string
  children: React.ReactNode
}) {
  return (
    <label className="mt-4 block text-left first:mt-0">
      <PitchLabel className="mb-2 block">{label}</PitchLabel>
      {children}
      {error ? <span className="mt-1 block text-xs text-sport-red">{error}</span> : null}
    </label>
  )
}

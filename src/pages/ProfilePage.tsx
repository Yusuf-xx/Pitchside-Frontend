import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Award,
  Calendar,
  Flame,
  IdCard,
  Lock,
  MapPin,
  Pencil,
  Settings,
  Shield,
  User,
} from 'lucide-react'
import { InkHeader } from '@/components/layout/InkHeader'
import { InkIconLink } from '@/components/layout/InkIconButton'
import { InkTitle } from '@/components/layout/InkTitle'
import { PageBody } from '@/components/layout/PageHeader'
import { MenuRow } from '@/components/ui/MenuRow'
import { PitchButton } from '@/components/ui/PitchButton'
import { ProgressBar } from '@/components/ui/ProgressBar'
import { SurfaceCard } from '@/components/ui/SurfaceCard'
import { apiGet } from '@/shared/api/http'
import { useCurrentUser } from '@/shared/auth/CurrentUserContext'
import { modeEmoji, modeLabel } from '@/shared/context/GameModeContext'
import { toFriendlyApiMessage } from '@/shared/lib/api-errors'
import type { TrainingStatus } from '@/shared/types/pitchside'

function initials(name: string): string {
  const p = name.trim().split(/\s+/).filter(Boolean)
  if (p.length >= 2) return `${p[0][0]}${p[1][0]}`.toUpperCase()
  return (p[0]?.[0] ?? 'P').toUpperCase()
}

function formatGender(g?: string): string | null {
  if (!g || g === 'UNSPECIFIED') return null
  return g.replace(/_/g, ' ').toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase())
}

export function ProfilePage() {
  const { user, loading: profileLoading } = useCurrentUser()
  const [training, setTraining] = useState<TrainingStatus | null>(null)
  const [err, setErr] = useState<string | null>(null)

  useEffect(() => {
    if (!user?.onboardingCompleted) return
    let cancelled = false
    apiGet<TrainingStatus>('/api/v1/training/me')
      .then((t) => {
        if (!cancelled) {
          setTraining(t)
          setErr(null)
        }
      })
      .catch((e: unknown) => {
        if (!cancelled) setErr(toFriendlyApiMessage(e, 'Could not load profile data'))
      })
    return () => {
      cancelled = true
    }
  }, [user?.onboardingCompleted])

  if (profileLoading && !user) {
    return (
      <>
        <InkHeader pb="pb-10">
          <InkTitle eyebrow="PROFILE" title="YOUR ACCOUNT" />
        </InkHeader>
        <PageBody>
          <SurfaceCard>
            <p className="text-sm text-charcoal/60">Loading…</p>
          </SurfaceCard>
        </PageBody>
      </>
    )
  }

  if (!user) {
    return (
      <>
        <InkHeader pb="pb-10">
          <InkTitle eyebrow="PROFILE" title="SIGN IN" />
        </InkHeader>
        <PageBody>
          <SurfaceCard className="text-center">
            <p className="text-sm text-charcoal/70">Log in to view your account.</p>
            <Link to="/login" className="mt-4 block">
              <PitchButton variant="royal" fullWidth>
                LOG IN
              </PitchButton>
            </Link>
          </SurfaceCard>
        </PageBody>
      </>
    )
  }

  const modesLabel = user.activeModes.map((m) => `${modeEmoji(m)} ${modeLabel(m)}`).join(' · ')
  const genderLabel = formatGender(user.gender)

  return (
    <>
      <InkHeader pb="pb-10">
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            {user.photoUrl ? (
              <img
                src={user.photoUrl}
                alt=""
                className="h-14 w-14 shrink-0 rounded-full object-cover ring-2 ring-gold/80"
              />
            ) : (
              <div className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-gold-gradient font-display text-xl text-ink shadow ring-2 ring-white/20">
                {initials(user.displayName)}
              </div>
            )}
            <InkTitle
              className="min-w-0"
              eyebrow="PROFILE"
              title={user.displayName.toUpperCase()}
              subtitle={`${user.city.toUpperCase()} · ${modeEmoji(user.primaryMode)} ${modeLabel(user.primaryMode)}`}
              size="lg"
            />
          </div>
          <InkIconLink to="/settings/privacy" ariaLabel="Settings">
            <Settings className="h-5 w-5 text-white" />
          </InkIconLink>
        </div>
      </InkHeader>

      <PageBody>
        {err ? <p className="text-sm text-sport-red">{err}</p> : null}

        {!user.onboardingCompleted ? (
          <SurfaceCard className="border-royal/30 bg-royal/5">
            <p className="text-sm font-semibold text-ink">Finish setting up your profile</p>
            <p className="mt-1 text-sm text-charcoal/65">Complete onboarding to unlock games, your card, and leaderboards.</p>
            <Link to="/onboarding" className="mt-3 block">
              <PitchButton variant="royal" fullWidth>
                CONTINUE ONBOARDING
              </PitchButton>
            </Link>
          </SurfaceCard>
        ) : null}

        <SurfaceCard>
          <p className="font-stat text-[11px] font-bold tracking-widest text-charcoal/55">ACCOUNT</p>
          <dl className="mt-3 space-y-3 text-sm">
            <ProfileRow label="Display name" value={user.displayName} />
            {user.email ? <ProfileRow label="Email" value={user.email} /> : null}
            <ProfileRow label="City" value={user.city} />
            <ProfileRow label="Primary sport" value={`${modeEmoji(user.primaryMode)} ${modeLabel(user.primaryMode)}`} />
            <ProfileRow label="Active modes" value={modesLabel} />
            <ProfileRow label="Age group" value={user.ageGroup} />
            {genderLabel ? <ProfileRow label="Gender" value={genderLabel} /> : null}
            <ProfileRow label="Phone" value={user.phoneOnFile ? 'On file for friend lookup' : 'Not added'} />
            {user.verifiedHost ? (
              <ProfileRow label="Host status" value="Verified host ✓" highlight />
            ) : null}
          </dl>
          <Link
            to="/settings/privacy"
            className="mt-4 inline-flex items-center gap-1.5 font-stat text-xs font-bold tracking-wider text-royal underline"
          >
            <Pencil className="h-3.5 w-3.5" />
            EDIT PRIVACY & CONTACT
          </Link>
        </SurfaceCard>

        <SurfaceCard>
          <p className="font-stat text-[11px] font-bold tracking-widest text-charcoal/55">ACTIVITY</p>
          <dl className="mt-3 space-y-3 text-sm">
            <ProfileRow
              label="Training streak"
              value={training ? `${training.streakDays} week${training.streakDays === 1 ? '' : 's'}` : '—'}
            />
            <ProfileRow
              label="Weekly training"
              value={
                training
                  ? `${training.weeklyMinutes} / ${training.weeklyGoalMinutes} min`
                  : '—'
              }
            />
            <ProfileRow
              label="Attendance"
              value={user.reliabilityPct != null ? `${user.reliabilityPct}%` : 'Not enough games yet'}
              highlight={user.reliabilityPct != null && user.reliabilityPct >= 80}
            />
          </dl>
          {user.profileAttendanceWarning ? (
            <p className="mt-3 rounded-2xl bg-amber-500/10 px-3 py-2 text-xs text-amber-950">
              Your recent attendance could improve — show up to confirmed games to rebuild trust.
            </p>
          ) : null}
        </SurfaceCard>

        <SurfaceCard className="relative overflow-hidden bg-ink-gradient !p-0 text-white">
          <div className="absolute inset-0 bg-pitch-grid opacity-30" />
          <div className="relative p-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-stat text-[11px] font-bold tracking-widest text-gold">WEEKLY TRAINING</p>
                <p className="font-display text-2xl">
                  {training ? `${training.weeklyMinutes} / ${training.weeklyGoalMinutes}` : '—'} MIN
                </p>
                <p className="font-stat text-xs text-white/80">Clock in to build your weekly streak</p>
              </div>
              <Link to="/training">
                <PitchButton variant="gold">CLOCK IN</PitchButton>
              </Link>
            </div>
            <ProgressBar
              value={training?.weeklyMinutes ?? 0}
              max={training?.weeklyGoalMinutes ?? 300}
              tone="gold"
              className="mt-3"
            />
          </div>
        </SurfaceCard>

        <section className="space-y-2">
          <MenuRow to="/card" icon={<IdCard className="h-4 w-4" />} label="My player card" sub="Stats, progression & achievements" />
          <MenuRow to="/book/mine" icon={<Calendar className="h-4 w-4" />} label="My bookings" sub="Turfs & slots" />
          <MenuRow to="/matches" icon={<MapPin className="h-4 w-4" />} label="Match history" sub="Your completed games" />
          <MenuRow
            to={`/leaderboards?city=${encodeURIComponent(user.city)}&gameMode=${user.primaryMode}`}
            icon={<Award className="h-4 w-4" />}
            label="Leaderboards"
            sub={`Rank in ${user.city}`}
          />
          <MenuRow to="/recap" icon={<Flame className="h-4 w-4" />} label="Year recap" sub="Your season story" />
          <MenuRow to="/settings/privacy" icon={<Shield className="h-4 w-4" />} label="Privacy & contact" sub="Gender, phone, women-only games" />
          <MenuRow
            to="/onboarding?edit=1"
            icon={<User className="h-4 w-4" />}
            label="Edit profile & setup"
            sub="City, modes, positions & formats"
          />
        </section>

        <SurfaceCard className="relative overflow-hidden bg-ink p-4 text-white">
          <div className="absolute inset-0 bg-pitch-grid opacity-20" />
          <div className="relative flex items-start gap-3">
            <div className="grid h-10 w-10 place-items-center rounded-full bg-white/10 ring-1 ring-white/15">
              <Lock className="h-5 w-5 text-gold" />
            </div>
            <div className="flex-1">
              <p className="font-display text-base">SCOUT MODE</p>
              <p className="font-stat text-xs text-white/65">Get visible to academies and clubs across India.</p>
            </div>
            <Link to="/waitlist">
              <PitchButton variant="gold">EARLY ACCESS</PitchButton>
            </Link>
          </div>
        </SurfaceCard>

        <SurfaceCard className="border-2 border-dashed border-[color:var(--border)] bg-white/80 text-center">
          <p className="font-stat text-[11px] font-bold tracking-widest text-charcoal/55">FOR TURF OWNERS</p>
          <p className="mt-0.5 font-display text-base text-ink">Are you a turf owner?</p>
          <p className="font-stat text-xs text-charcoal/60">List your turf and reach players in your city</p>
          <Link to="/partners/turf" className="mt-3 inline-block">
            <PitchButton variant="ink">PARTNER WITH US</PitchButton>
          </Link>
        </SurfaceCard>
      </PageBody>
    </>
  )
}

function ProfileRow({
  label,
  value,
  highlight,
}: {
  label: string
  value: string
  highlight?: boolean
}) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="text-charcoal/55">{label}</dt>
      <dd className={highlight ? 'text-right font-semibold text-confirm' : 'text-right font-medium text-ink'}>
        {value}
      </dd>
    </div>
  )
}

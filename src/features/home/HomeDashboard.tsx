import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  Dumbbell,
  Flame,
  IdCard,
  MapPin,
  Plus,
  Search,
  Star,
  Trophy,
} from 'lucide-react'
import heroPlayer from '@/assets/marketing/hero-player.jpg'
import promoCricket from '@/assets/marketing/promo-cricket.jpg'
import promoFutsal from '@/assets/marketing/promo-futsal.jpg'
import promoTournament from '@/assets/marketing/promo-tournament.jpg'
import { MatchCard } from '@/components/games/MatchCard'
import { InkHeader } from '@/components/layout/InkHeader'
import { MiniStat } from '@/components/ui/MiniStat'
import { ModeToggle } from '@/components/ui/ModeToggle'
import { PitchButton } from '@/components/ui/PitchButton'
import { PitchInput } from '@/components/ui/PitchInput'
import { SectionHeader } from '@/components/ui/SectionHeader'
import { apiGet, apiPatch } from '@/shared/api/http'
import { useCurrentUser } from '@/shared/auth/CurrentUserContext'
import { useGameMode } from '@/shared/context/GameModeContext'
import { getAccessToken } from '@/shared/auth/token-storage'
import { signOutSession } from '@/shared/auth/sign-out-session'
import { useApiErrorFeedback } from '@/shared/hooks/useApiErrorFeedback'
import type {
  GameMode,
  HomeDashboard as HomeDashboardData,
  TrainingStatus,
  UserProfile,
} from '@/shared/types/pitchside'
import { PageContainer } from '@/components/layout/PageContainer'
import { cn } from '@/shared/lib/cn'

const GUEST_CITY_KEY = 'pitchside_guest_city'

function initials(name: string): string {
  const p = name.trim().split(/\s+/).filter(Boolean)
  if (p.length >= 2) return `${p[0][0]}${p[1][0]}`.toUpperCase()
  return (p[0]?.[0] ?? 'P').toUpperCase()
}

export function HomeDashboard() {
  const { notifyError } = useApiErrorFeedback()
  const authed = Boolean(getAccessToken())
  const { user, setUser, loading: profileLoading, error: profileError } = useCurrentUser()
  const { mode: selectedMode, setMode: setSelectedMode } = useGameMode()
  const [guestCityInput, setGuestCityInput] = useState('')
  const [guestCity, setGuestCity] = useState(() => {
    try {
      return localStorage.getItem(GUEST_CITY_KEY) ?? ''
    } catch {
      return ''
    }
  })
  const [dash, setDash] = useState<HomeDashboardData | null>(null)
  const [modeSaving, setModeSaving] = useState(false)
  const [training, setTraining] = useState<TrainingStatus | null>(null)

  useEffect(() => {
    if (profileError) notifyError(profileError, 'Could not load your profile')
  }, [profileError, notifyError])

  useEffect(() => {
    if (user?.primaryMode) setSelectedMode(user.primaryMode)
  }, [user?.primaryMode, setSelectedMode])

  useEffect(() => {
    if (!authed) {
      setTraining(null)
      return
    }
    let cancelled = false
    apiGet<TrainingStatus>('/api/v1/training/me')
      .then((t) => {
        if (!cancelled) setTraining(t)
      })
      .catch(() => {
        if (!cancelled) setTraining(null)
      })
    return () => {
      cancelled = true
    }
  }, [authed, user?.userId])

  const resolvedCity = useMemo(() => {
    if (authed) {
      if (profileLoading && !user) return ''
      if (user) {
        if (!user.city || user.city === 'TBD') return ''
        return user.city
      }
      return ''
    }
    return guestCity.trim()
  }, [authed, user, guestCity, profileLoading])

  const loadDashboard = useCallback(async () => {
    if (!resolvedCity) {
      setDash(null)
      return
    }
    try {
      const data = await apiGet<HomeDashboardData>('/api/v1/home/dashboard', {
        city: authed ? undefined : resolvedCity,
        gameMode: selectedMode,
      })
      setDash(data)
    } catch (e: unknown) {
      setDash(null)
      notifyError(e, 'Could not load your dashboard')
    }
  }, [resolvedCity, selectedMode, authed, notifyError])

  useEffect(() => {
    if (authed && profileLoading) return
    if (authed && !user) return
    void loadDashboard()
  }, [authed, user, profileLoading, loadDashboard])

  const persistGuestCity = () => {
    const v = guestCityInput.trim()
    if (!v) return
    try {
      localStorage.setItem(GUEST_CITY_KEY, v)
    } catch {
      /* ignore */
    }
    setGuestCity(v)
  }

  const onModeChange = async (mode: GameMode) => {
    setSelectedMode(mode)
    if (!authed) return
    setModeSaving(true)
    try {
      const p = await apiPatch<UserProfile, { mode: GameMode }>('/api/v1/users/me/home-mode', { mode })
      setUser(p)
    } catch (e: unknown) {
      notifyError(e, 'Could not save game mode')
    } finally {
      setModeSaving(false)
    }
  }

  const displayName = user?.displayName ?? dash?.greetingName ?? 'PLAYER'
  const promoImage =
    selectedMode === 'CRICKET' ? promoCricket : selectedMode === 'FUTSAL' ? promoFutsal : promoTournament

  return (
    <>
      <InkHeader pb="pb-12">
        <PageContainer>
        <div className="flex items-center justify-between lg:hidden">
          <div className="flex items-center gap-2">
            <div className="grid h-9 w-9 place-items-center rounded-xl bg-gold-gradient font-display text-lg text-ink shadow">
              P
            </div>
            <div>
              <div className="font-display text-lg leading-none tracking-wider">PITCHSIDE</div>
              <div className="font-stat text-[10px] tracking-widest text-white/60">BUILD YOUR IDENTITY</div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {authed ? <div className="w-[5.5rem] shrink-0" aria-hidden /> : null}
            {!authed ? (
              <Link
                to="/login"
                className="grid h-10 w-10 place-items-center rounded-full bg-gold-gradient font-display text-ink shadow"
              >
                {initials(displayName)}
              </Link>
            ) : null}
          </div>
        </div>

        <div className="mt-5">
          <div className="font-stat text-[11px] tracking-[0.3em] text-white/60">
            {authed ? 'WELCOME BACK' : 'DISCOVER PITCHSIDE'}
          </div>
          <h1 className="font-display text-3xl tracking-wide">{displayName.toUpperCase()}</h1>
          {resolvedCity ? (
            <p className="mt-1 font-stat text-xs font-bold tracking-wider text-white/70">
              {resolvedCity.toUpperCase()} · {selectedMode}
            </p>
          ) : null}
        </div>

        <div className="mt-5 flex items-center gap-2 rounded-2xl bg-white px-4 py-3 ring-1 ring-white/30">
          <Search className="h-4 w-4 shrink-0 text-charcoal/50" />
          <input
            placeholder="Search turfs, games, players…"
            className="min-w-0 flex-1 bg-transparent text-sm text-charcoal placeholder:text-charcoal/45 outline-none"
            readOnly
            onClick={() => {
              window.location.href = '/games'
            }}
          />
          <Link to="/games/new" className="rounded-lg bg-ink p-1.5" aria-label="Create game">
            <Plus className="h-3.5 w-3.5 text-white" />
          </Link>
        </div>
        <div className="mt-5 flex justify-center">
          <ModeToggle
            variant="dark"
            className="bg-ink/70 ring-white/10"
            onChange={(m) => void onModeChange(m)}
            disabled={modeSaving}
          />
        </div>
        </PageContainer>
      </InkHeader>

      {!authed ? (
        <PageContainer className="mt-8 space-y-4 max-lg:px-5">
          <div className="flex gap-2">
            <Link to="/login" className="flex-1">
              <PitchButton variant="outline" fullWidth>
                LOG IN
              </PitchButton>
            </Link>
            <Link to="/register" className="flex-1">
              <PitchButton variant="royal" fullWidth>
                SIGN UP
              </PitchButton>
            </Link>
          </div>
          <SurfaceGuestCity
            guestCity={guestCity}
            guestCityInput={guestCityInput}
            setGuestCityInput={setGuestCityInput}
            persistGuestCity={persistGuestCity}
          />
        </PageContainer>
      ) : null}

      {authed && user && !user.onboardingCompleted ? (
        <PageContainer className="mt-8 max-lg:px-5">
          <Link to="/onboarding">
            <PitchButton variant="royal" fullWidth>
              CONTINUE ONBOARDING
            </PitchButton>
          </Link>
        </PageContainer>
      ) : null}

      {authed && user && (!user.city || user.city === 'TBD') ? (
        <p className="mx-5 mt-5 rounded-2xl bg-red-tint p-3 text-sm text-sport-red lg:mx-auto lg:max-w-6xl lg:px-8">
          Add your city in{' '}
          <Link to="/onboarding" className="font-semibold text-royal underline">
            onboarding
          </Link>{' '}
          to load your dashboard.
        </p>
      ) : null}

      <section className="mt-8">
        <PageContainer className="flex snap-x snap-mandatory gap-4 overflow-x-auto pb-3 pr-5 scrollbar-none max-lg:px-5 lg:grid lg:grid-cols-2 lg:gap-6 lg:overflow-visible lg:snap-none">
          <PromoCard
            img={heroPlayer}
            tag="LIVE TONIGHT"
            title="Play with players in your city."
            cta="Find a Game"
            to="/games"
            tone="ink"
          />
          <PromoCard
            img={promoImage}
            tag="CHASE THE CUP"
            title="Register for tournaments near you."
            cta="See Tournaments"
            to="/tournaments"
            tone="royal"
          />
        </PageContainer>
      </section>

      <PageContainer className="mt-8 max-lg:px-5">
        <div className="grid grid-cols-5 gap-2.5 lg:flex lg:justify-center lg:gap-8">
          <QuickAction to="/games" icon={<MapPin className="h-5 w-5" />} label="Find" />
          <QuickAction to="/games/new" icon={<Plus className="h-5 w-5" />} label="Create" tone="gold" />
          <QuickAction to="/card" icon={<IdCard className="h-5 w-5" />} label="Card" />
          <QuickAction to="/tournaments" icon={<Trophy className="h-5 w-5" />} label="Cups" />
          <QuickAction to="/training" icon={<Dumbbell className="h-5 w-5" />} label="Train" />
        </div>
      </PageContainer>

      {dash && resolvedCity ? (
        <PageContainer className="mt-2 pb-8">
          <div className="lg:grid lg:grid-cols-[1fr_320px] lg:items-start lg:gap-8">
            <div className="min-w-0">
          {dash.nextMatch ? (
            <section className="mt-7">
              <SectionHeader
                title="Upcoming match"
                action={
                  <Link
                    to={`/games?city=${encodeURIComponent(dash.city)}&gameMode=${dash.gameMode}`}
                    className="flex items-center gap-1 font-stat text-xs font-bold tracking-wider text-royal"
                  >
                    SEE MORE <ArrowRight className="h-3 w-3" />
                  </Link>
                }
              />
              <div className="mt-3 space-y-3 px-5 lg:max-w-xl lg:px-0">
                <MatchCard game={dash.nextMatch} />
              </div>
            </section>
          ) : null}

          <section className="mt-6 grid grid-cols-3 gap-2 px-5 lg:hidden">
            <MiniStat value={dash.playerOvr != null ? String(dash.playerOvr) : '—'} label="Your OVR" tone="royal" />
            <MiniStat
              value={training ? `${training.streakDays}d` : '—'}
              label="Streak"
              tone="gold"
              icon={<Flame className="h-3.5 w-3.5" />}
            />
            <MiniStat value={String(dash.nearbyGames.length)} label="Matches" tone="white" />
          </section>

          {dash.needPlayersAlerts.length > 0 ? (
            <section className="mt-7">
              <SectionHeader
                title="Need players"
                action={
                  <Link
                    to={`/games?city=${encodeURIComponent(dash.city)}&gameMode=${dash.gameMode}&filter=need`}
                    className="flex items-center gap-1 font-stat text-xs font-bold tracking-wider text-royal"
                  >
                    SEE ALL <ArrowRight className="h-3 w-3" />
                  </Link>
                }
              />
              <div className="mt-3 space-y-3 px-5 lg:grid lg:grid-cols-2 lg:gap-4 lg:space-y-0 lg:px-0">
                {dash.needPlayersAlerts.slice(0, 2).map((g) => (
                  <MatchCard key={g.id} game={g} />
                ))}
              </div>
            </section>
          ) : null}

          <section className="mt-7">
            <SectionHeader
              title="Live tournaments"
              action={
                <Link
                  to={`/tournaments?city=${encodeURIComponent(dash.city)}&gameMode=${dash.gameMode}`}
                  className="flex items-center gap-1 font-stat text-xs font-bold tracking-wider text-royal"
                >
                  SEE MORE <ArrowRight className="h-3 w-3" />
                </Link>
              }
            />
            <div className="mt-3 flex gap-3 overflow-x-auto px-5 pb-3 scrollbar-none lg:grid lg:grid-cols-3 lg:gap-4 lg:overflow-visible lg:px-0">
              {dash.tournamentTeasers.length === 0 ? (
                <p className="text-sm text-charcoal/55">No tournaments listed yet.</p>
              ) : (
                dash.tournamentTeasers.map((t, i) => (
                  <Link
                    key={t.id}
                    to={`/tournaments/${t.id}`}
                    className="min-w-[78%] shrink-0 overflow-hidden rounded-3xl bg-white ring-1 ring-[color:var(--border)] lg:min-w-0"
                  >
                    <div className="relative h-28 overflow-hidden">
                      <img
                        src={i % 2 === 0 ? promoTournament : promoCricket}
                        alt=""
                        className="absolute inset-0 h-full w-full object-cover"
                        loading="lazy"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/40 to-transparent" />
                      <div className="absolute bottom-2 left-3 right-3 text-white">
                        <div className="font-display text-base leading-tight tracking-wide">
                          {t.name.toUpperCase()}
                        </div>
                        <div className="font-stat text-[10px] tracking-widest text-white/75">{t.format}</div>
                      </div>
                    </div>
                    <div className="flex items-center justify-between p-3">
                      <div>
                        <div className="font-stat text-[10px] tracking-widest text-charcoal/55">PRIZE POOL</div>
                        <div className="font-display text-lg text-ink">₹{t.prizeInr.toLocaleString('en-IN')}</div>
                      </div>
                      <div className="rounded-full bg-ink px-3 py-1.5 font-stat text-[10px] font-bold tracking-wider text-gold">
                        {t.teamsRegistered}/{t.teamsCap} TEAMS
                      </div>
                    </div>
                  </Link>
                ))
              )}
            </div>
          </section>

          <section className="mt-6">
            <SectionHeader
              title="Latest news"
              action={
                <span className="font-stat text-xs font-bold tracking-wider text-royal">FEED</span>
              }
            />
            <div className="mt-3 space-y-2 px-5 lg:grid lg:grid-cols-2 lg:gap-3 lg:space-y-0 lg:px-0">
              {dash.feed.length === 0 ? (
                <p className="text-sm text-charcoal/55">Nothing in the feed yet.</p>
              ) : (
                dash.feed.map((f, i) => (
                  <div
                    key={f.id}
                    className="flex items-center gap-3 rounded-2xl bg-white p-3 ring-1 ring-[color:var(--border)]"
                  >
                    <div className="h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-sky-tint">
                      <img
                        src={i % 3 === 0 ? heroPlayer : i % 3 === 1 ? promoFutsal : promoTournament}
                        alt=""
                        className="h-full w-full object-cover"
                        loading="lazy"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="font-stat text-[10px] tracking-widest text-charcoal/50">
                        {f.type.toUpperCase()}
                      </div>
                      <div className="text-sm font-semibold leading-snug text-ink">{f.title}</div>
                      <p className="mt-0.5 line-clamp-2 text-xs text-charcoal/60">{f.body}</p>
                    </div>
                    <ArrowRight className="h-4 w-4 shrink-0 text-charcoal/40" />
                  </div>
                ))
              )}
            </div>
          </section>
        </div>

        <aside className="mt-7 w-full min-w-0 space-y-6 lg:mt-0">
          <section className="hidden grid-cols-1 gap-3 lg:grid">
            <MiniStat value={dash.playerOvr != null ? String(dash.playerOvr) : '—'} label="Your OVR" tone="royal" />
            <MiniStat
              value={training ? `${training.streakDays}d` : '—'}
              label="Streak"
              tone="gold"
              icon={<Flame className="h-3.5 w-3.5" />}
            />
            <MiniStat value={String(dash.nearbyGames.length)} label="Matches" tone="white" />
          </section>

          <section className="w-full min-w-0 pb-4 lg:pb-0">
            <SectionHeader
              title="Turfs near you"
              inset
              className="gap-3"
              action={
                <Link
                  to="/book"
                  className="shrink-0 font-stat text-xs font-bold tracking-wider text-royal"
                >
                  BOOK
                </Link>
              }
            />
            <div className="mt-3 space-y-2 px-5 lg:px-0">
              {dash.nearbyTurfs.length === 0 ? (
                <p className="text-sm text-charcoal/55">No partner turfs in this city yet.</p>
              ) : (
                dash.nearbyTurfs.map((t) => (
                  <Link
                    key={t.id}
                    to={`/book/turf/${t.id}`}
                    className="flex items-center gap-3 rounded-2xl bg-white p-3 ring-1 ring-[color:var(--border)]"
                  >
                    <div
                      className="relative grid h-14 w-14 shrink-0 place-items-center overflow-hidden rounded-xl bg-sky-tint"
                      style={{
                        backgroundImage:
                          'linear-gradient(rgba(26,86,219,0.10) 1px, transparent 1px), linear-gradient(90deg, rgba(26,86,219,0.10) 1px, transparent 1px)',
                        backgroundSize: '14px 14px',
                      }}
                    >
                      <MapPin className="h-5 w-5 text-ink" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="font-stat text-[10px] font-bold tracking-widest text-charcoal/55">
                        {t.area.toUpperCase()} · TURF
                      </div>
                      <div className="truncate font-display text-base tracking-wide text-ink">{t.name.toUpperCase()}</div>
                      <p className="mt-0.5 flex items-center gap-2 font-stat text-[11px] text-charcoal/60">
                        <span className="flex items-center gap-0.5">
                          <Star className="h-3 w-3 fill-gold text-gold" />
                          {t.rating.toFixed(1)} ({t.reviewCount})
                        </span>
                        <span>₹{t.priceInrPerHour.toLocaleString('en-IN')}/hr</span>
                      </p>
                    </div>
                    <span className="rounded-full bg-ink px-3 py-1 font-stat text-[10px] font-bold tracking-wider text-gold">
                      BOOK
                    </span>
                  </Link>
                ))
              )}
            </div>
          </section>
        </aside>

          {authed ? (
            <section className="mt-6 px-5 pb-2 lg:col-span-2 lg:mt-8 lg:px-0">
              <button
                type="button"
                className="w-full text-center font-stat text-xs tracking-widest text-charcoal/65 underline"
                onClick={() => {
                  void signOutSession().finally(() => {
                    setUser(null)
                    window.location.reload()
                  })
                }}
              >
                SIGN OUT
              </button>
            </section>
          ) : null}
          </div>
        </PageContainer>
      ) : !resolvedCity ? (
        <p className="mt-8 px-5 text-center text-sm text-charcoal/55">
          {authed ? 'Complete your profile city to see nearby games.' : 'Set a city above to explore games and turfs.'}
        </p>
      ) : (
        <p className="mt-8 px-5 text-center text-sm text-charcoal/55">Loading your pitch…</p>
      )}
    </>
  )
}

function PromoCard({
  img,
  tag,
  title,
  cta,
  to,
  tone,
}: {
  img: string
  tag: string
  title: string
  cta: string
  to: string
  tone: 'ink' | 'royal'
}) {
  return (
    <Link
      to={to}
      className="relative min-w-[84%] shrink-0 snap-start overflow-hidden rounded-3xl ring-1 ring-[color:var(--border)] lg:min-w-0 lg:w-full"
    >
      <img src={img} alt="" className="absolute inset-0 h-full w-full object-cover" />
      <div
        className={cn(
          'absolute inset-0',
          tone === 'ink'
            ? 'bg-gradient-to-tr from-ink via-ink/70 to-ink/10'
            : 'bg-gradient-to-tr from-royal via-royal/60 to-transparent',
        )}
      />
      <div className="relative flex min-h-[180px] flex-col justify-between p-5 text-white">
        <div>
          <span className="rounded-full bg-gold px-2.5 py-0.5 font-stat text-[10px] font-bold tracking-widest text-ink">
            {tag}
          </span>
          <div className="mt-3 max-w-[14ch] font-display text-2xl leading-tight tracking-wide">{title}</div>
        </div>
        <span className="mt-4 inline-flex items-center gap-1.5 self-start rounded-full bg-white px-3.5 py-1.5 font-stat text-xs font-bold tracking-wider text-ink">
          {cta} <ArrowRight className="h-3.5 w-3.5" />
        </span>
      </div>
    </Link>
  )
}

function QuickAction({
  to,
  icon,
  label,
  tone = 'ink',
}: {
  to: string
  icon: React.ReactNode
  label: string
  tone?: 'ink' | 'gold'
}) {
  const bg =
    tone === 'gold'
      ? 'bg-gold-gradient text-ink'
      : 'bg-white text-ink ring-1 ring-[color:var(--border)]'
  return (
    <Link to={to} className="flex flex-col items-center gap-1.5">
      <div className={cn('grid h-12 w-12 place-items-center rounded-2xl', bg)}>{icon}</div>
      <span className="font-stat text-[10px] font-bold tracking-wider text-charcoal/70">{label.toUpperCase()}</span>
    </Link>
  )
}

function SurfaceGuestCity({
  guestCity,
  guestCityInput,
  setGuestCityInput,
  persistGuestCity,
}: {
  guestCity: string
  guestCityInput: string
  setGuestCityInput: (v: string) => void
  persistGuestCity: () => void
}) {
  return (
    <div className="rounded-3xl bg-white p-4 ring-1 ring-[color:var(--border)]">
      <p className="font-stat text-[11px] font-bold tracking-widest text-charcoal/55">BROWSE AS GUEST</p>
      <p className="mt-1 text-sm text-charcoal/70">Set a city to load nearby games (saved on this device).</p>
      <div className="mt-3 flex gap-2">
        <PitchInput
          value={guestCityInput}
          onChange={(e) => setGuestCityInput(e.target.value)}
          placeholder={guestCity || 'e.g. Bengaluru'}
          className="flex-1"
        />
        <PitchButton variant="royal" onClick={persistGuestCity}>
          SAVE
        </PitchButton>
      </div>
      <p className="mt-3 text-center text-xs text-charcoal/55">
        Scout early access?{' '}
        <Link to="/waitlist" className="font-semibold text-royal underline">
          Join waitlist
        </Link>
      </p>
    </div>
  )
}

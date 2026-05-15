import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import * as htmlToImage from 'html-to-image'
import { PitchButton } from '@/components/ui/PitchButton'
import { cn } from '@/shared/lib/cn'
import type { PlayerYearRecapResponse, YearRecapPayload } from '@/shared/types/pitchside'

function modeLabel(m: string | null): string {
  if (!m) return '—'
  if (m === 'FOOTBALL') return 'Football'
  if (m === 'FUTSAL') return 'Futsal'
  if (m === 'CRICKET') return 'Cricket'
  return m
}

function humanizeBadge(key: string | null): string {
  if (!key) return '—'
  return key.replace(/_/g, ' ').toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase())
}

type Props = {
  data: PlayerYearRecapResponse
  year: number
  periodKind: 'year' | 'h1' | 'h2'
}

export function YearRecapWrapped({ data, year, periodKind }: Props) {
  const p: YearRecapPayload = data.payload
  const exportRef = useRef<HTMLDivElement | null>(null)
  const touchStart = useRef<{ x: number; y: number } | null>(null)

  const steps = useMemo(() => {
    if (p.gamesPlayed <= 0) {
      return ['intro', 'empty'] as const
    }
    return [
      'intro',
      'personality',
      'volume',
      'scoring',
      'favourites',
      'momentum',
      'teammate',
      'rival',
      'arc',
      'card',
      'share',
      'outro',
    ] as const
  }, [p.gamesPlayed])

  const [idx, setIdx] = useState(0)
  const step = steps[Math.min(idx, steps.length - 1)]

  const next = () => setIdx((i) => Math.min(i + 1, steps.length - 1))
  const prev = () => setIdx((i) => Math.max(i - 1, 0))

  const shareLink = useCallback(async () => {
    const url = typeof window !== 'undefined' ? window.location.href : ''
    try {
      await navigator.clipboard.writeText(url)
    } catch {
      /* ignore */
    }
  }, [])

  const exportImage = useCallback(async () => {
    const node = exportRef.current
    if (!node) return
    try {
      const dataUrl = await htmlToImage.toPng(node, { pixelRatio: 2, cacheBust: true })
      const a = document.createElement('a')
      a.href = dataUrl
      a.download = `pitchside-recap-${year}-${periodKind}.png`
      a.click()
    } catch {
      /* ignore */
    }
  }, [year, periodKind])

  useEffect(() => {
    setIdx(0)
  }, [year, periodKind, p.gamesPlayed, p.personalityTag])

  const periodTitle = p.periodLabel ?? (periodKind === 'h1' ? `${year} H1` : periodKind === 'h2' ? `${year} H2` : `${year}`)

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2 font-stat text-[10px] font-bold tracking-wider text-white/45">
        <span>
          Story {idx + 1}/{steps.length}
        </span>
        <div className="flex gap-1">
          {steps.map((_, i) => (
            <button
              key={i}
              type="button"
              aria-label={`Go to slide ${i + 1}`}
              onClick={() => setIdx(i)}
              className={cn(
                'h-1.5 w-1.5 rounded-full transition-colors',
                i === idx ? 'bg-royal' : 'bg-white/25',
              )}
            />
          ))}
        </div>
      </div>

      <div
        className="relative min-h-[240px] overflow-hidden rounded-2xl border border-confirm/25 bg-wrapped"
        onTouchStart={(e) => {
          const t = e.changedTouches[0]
          if (t) touchStart.current = { x: t.clientX, y: t.clientY }
        }}
        onTouchEnd={(e) => {
          const start = touchStart.current
          touchStart.current = null
          const t = e.changedTouches[0]
          if (!start || !t) return
          const dx = t.clientX - start.x
          const dy = t.clientY - start.y
          if (Math.abs(dx) > 56 && Math.abs(dx) > Math.abs(dy)) {
            if (dx < 0) next()
            else prev()
          }
        }}
      >
        <AnimatePresence mode="wait">
          <motion.div
            key={`${year}-${periodKind}-${step}`}
            initial={{ opacity: 0, x: 28 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -28 }}
            transition={{ duration: 0.22 }}
            className="p-5"
          >
            {step === 'intro' ? (
              <>
                <p className="font-stat text-[10px] font-bold tracking-[0.25em] text-confirm">PITCHSIDE WRAPPED</p>
                <h2 className="mt-2 font-display text-2xl text-white">{periodTitle}</h2>
                <p className="mt-3 text-sm text-white/65">Your pickup story — swipe left/right on mobile between beats.</p>
              </>
            ) : null}
            {step === 'empty' ? (
              <p className="text-sm text-white/65">
                No completed games in this window yet. Finish games with a recorded result, then come back for the full
                story.
              </p>
            ) : null}
            {step === 'personality' ? (
              <>
                <p className="font-stat text-[10px] font-bold tracking-widest text-white/45">YOUR ARCHETYPE</p>
                <p className="mt-2 font-display text-3xl text-confirm">{p.personalityTag}</p>
                <p className="mt-3 text-sm text-white/60">How you showed up across the window.</p>
              </>
            ) : null}
            {step === 'volume' ? (
              <>
                <p className="font-stat text-[10px] font-bold tracking-widest text-white/45">VOLUME & EDGE</p>
                <p className="mt-2 text-4xl font-black text-white">{p.gamesPlayed}</p>
                <p className="text-sm text-white/55">games played</p>
                <p className="mt-4 text-2xl font-bold text-confirm">
                  {p.winRatePct != null ? `${p.winRatePct}%` : '—'}{' '}
                  <span className="text-sm font-normal text-white/45">win rate</span>
                </p>
              </>
            ) : null}
            {step === 'scoring' ? (
              <>
                <p className="font-stat text-[10px] font-bold tracking-widest text-white/45">PRODUCTION</p>
                <p className="mt-2 text-lg text-white">
                  {(p.goalsTotal ?? 0) > 0 || (p.assistsTotal ?? 0) > 0 || (p.wicketsTotal ?? 0) > 0 ? (
                    <>
                      <span className="font-black text-confirm">{p.goalsTotal ?? 0}</span> goals ·{' '}
                      <span className="font-black text-confirm">{p.assistsTotal ?? 0}</span> assists ·{' '}
                      <span className="font-black text-confirm">{p.wicketsTotal ?? 0}</span> wickets
                    </>
                  ) : (
                    <span className="text-white/55">Log match stats when you host completes — they roll up here.</span>
                  )}
                </p>
              </>
            ) : null}
            {step === 'favourites' ? (
              <>
                <p className="font-stat text-[10px] font-bold tracking-widest text-white/45">WHERE YOU LIVED</p>
                <p className="mt-2 text-lg font-semibold text-white">{modeLabel(p.favouriteMode)}</p>
                <p className="mt-4 text-sm text-white/55">Home turf</p>
                <p className="text-lg font-semibold text-white/90">{p.favouriteVenue ?? '—'}</p>
              </>
            ) : null}
            {step === 'momentum' ? (
              <>
                <p className="font-stat text-[10px] font-bold tracking-widest text-white/45">BEST MONTH</p>
                <p className="mt-2 text-3xl font-black text-white">{p.bestMonthLabel ?? '—'}</p>
                <p className="mt-3 text-sm text-white/55">Most completed games in a single calendar month (UTC).</p>
              </>
            ) : null}
            {step === 'teammate' ? (
              <>
                <p className="font-stat text-[10px] font-bold tracking-widest text-white/45">TOP TEAMMATE</p>
                <p className="mt-2 text-2xl font-bold text-white">{p.topTeammateDisplayName ?? '—'}</p>
                <p className="mt-2 text-sm text-white/55">
                  Shared the pitch with you on the same team{' '}
                  <span className="font-semibold text-confirm">{p.topTeammateGames ?? 0}</span> times.
                </p>
              </>
            ) : null}
            {step === 'rival' ? (
              <>
                <p className="font-stat text-[10px] font-bold tracking-widest text-white/45">BIGGEST RIVAL</p>
                <p className="mt-2 text-2xl font-bold text-sport-red">{p.biggestRivalDisplayName ?? '—'}</p>
                {p.biggestRivalDisplayName ? (
                  <p className="mt-2 text-sm text-white/55">
                    Head-to-head (you vs them): <span className="text-white">{p.biggestRivalMyWins ?? 0}</span>W ·{' '}
                    <span className="text-white">{p.biggestRivalMyLosses ?? 0}</span>L ·{' '}
                    <span className="text-white">{p.biggestRivalDraws ?? 0}</span>D
                  </p>
                ) : (
                  <p className="mt-2 text-sm text-white/55">Rivalries unlock after three shared deciders.</p>
                )}
              </>
            ) : null}
            {step === 'arc' ? (
              <>
                <p className="font-stat text-[10px] font-bold tracking-widest text-white/45">OVR ARC</p>
                <p className="mt-2 text-2xl font-black text-royal">
                  {p.ovrStartApprox != null ? p.ovrStartApprox : '—'} → {p.ovrNow != null ? p.ovrNow : '—'}
                </p>
                <p className="mt-3 text-xs text-white/50">
                  Start uses your last recap&apos;s ending OVR when available — best available proxy without a full stats
                  warehouse.
                </p>
              </>
            ) : null}
            {step === 'card' ? (
              <>
                <p className="font-stat text-[10px] font-bold tracking-widest text-white/45">CARD SNAPSHOT</p>
                <p className="mt-2 text-4xl font-black text-royal">{p.ovrNow != null ? p.ovrNow : '—'}</p>
                <p className="text-sm text-white/55">primary OVR now</p>
                <p className="mt-4 text-sm text-white/55">Featured badge</p>
                <p className="text-lg font-semibold text-gold">{humanizeBadge(p.rarestBadge)}</p>
              </>
            ) : null}
            {step === 'share' ? (
              <div className="space-y-4">
                <div
                  ref={exportRef}
                  className="rounded-xl border border-confirm/40 bg-wrapped-export p-6 text-center shadow-[0_0_40px_rgba(5,122,85,0.15)]"
                >
                  <p className="font-stat text-[10px] font-bold tracking-[0.3em] text-confirm">PITCHSIDE</p>
                  <p className="mt-3 font-display text-2xl text-white">{periodTitle}</p>
                  <p className="mt-4 text-4xl font-black text-confirm">{p.gamesPlayed}</p>
                  <p className="font-stat text-xs font-bold tracking-wide text-white/50">GAMES</p>
                  <p className="mt-4 text-lg font-semibold text-white">{p.personalityTag}</p>
                  <p className="mt-6 font-stat text-[10px] text-white/40">pitchside.app</p>
                </div>
                <PitchButton type="button" variant="wrapped-confirm" fullWidth onClick={() => void exportImage()}>
                  Download recap image
                </PitchButton>
              </div>
            ) : null}
            {step === 'outro' ? (
              <>
                <p className="font-stat text-[10px] font-bold tracking-widest text-white/45">OUTRO</p>
                <p className="mt-2 text-lg text-white/85">Thanks for filling pitches.</p>
                <p className="mt-3 text-xs text-white/50">{data.periodKey}</p>
                <PitchButton type="button" variant="wrapped-outline" fullWidth className="mt-5" onClick={() => void shareLink()}>
                  Copy link to this page
                </PitchButton>
              </>
            ) : null}
          </motion.div>
        </AnimatePresence>
      </div>

      <div className="flex gap-2">
        <PitchButton type="button" variant="wrapped-outline" className="flex-1" disabled={idx <= 0} onClick={prev}>
          Back
        </PitchButton>
        <PitchButton type="button" variant="wrapped-royal" className="flex-1" disabled={idx >= steps.length - 1} onClick={next}>
          Next
        </PitchButton>
      </div>

      <Link to="/matches" className="block">
        <PitchButton type="button" variant="wrapped-outline" fullWidth>
          Open match history
        </PitchButton>
      </Link>
    </div>
  )
}

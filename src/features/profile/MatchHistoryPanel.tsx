import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { FilterChip } from '@/components/ui/FilterChip'
import { PitchButton } from '@/components/ui/PitchButton'
import { PitchLabel, PitchSelect } from '@/components/ui/PitchInput'
import { SurfaceCard } from '@/components/ui/SurfaceCard'
import { apiGet } from '@/shared/api/http'
import { toFriendlyApiMessage } from '@/shared/lib/api-errors'
import { humanizeFeedbackTagKey } from '@/shared/lib/feedback-tags'
import { formatGameStart } from '@/shared/lib/datetime'
import type { GameMode, MatchHistoryResponse, MatchHistoryRow } from '@/shared/types/pitchside'
import { GAME_MODES } from '@/shared/types/pitchside'
import { modeLabel } from '@/shared/context/GameModeContext'

function resultLabel(r: string): string {
  if (r === 'WIN') return 'Win'
  if (r === 'LOSS') return 'Loss'
  if (r === 'DRAW') return 'Draw'
  return '—'
}

function attendanceLabel(a: string): string {
  if (a === 'ATTENDED') return 'Attended'
  if (a === 'NO_SHOW') return 'No-show'
  if (a === 'CANCELLED') return 'Cancelled'
  if (a === 'PENDING') return 'Pending'
  return a
}

const CAL_MONTHS: { value: string; label: string }[] = [
  { value: '01', label: 'January' },
  { value: '02', label: 'February' },
  { value: '03', label: 'March' },
  { value: '04', label: 'April' },
  { value: '05', label: 'May' },
  { value: '06', label: 'June' },
  { value: '07', label: 'July' },
  { value: '08', label: 'August' },
  { value: '09', label: 'September' },
  { value: '10', label: 'October' },
  { value: '11', label: 'November' },
  { value: '12', label: 'December' },
]

function formatCalendarMonth(ym: string): string {
  const [y, mo] = ym.split('-')
  const yi = Number(y)
  const mi = Number(mo)
  if (!Number.isFinite(yi) || !Number.isFinite(mi) || mi < 1 || mi > 12) return ym
  return new Date(yi, mi - 1, 1).toLocaleDateString(undefined, { month: 'long', year: 'numeric' })
}

function statLineLabel(row: MatchHistoryRow, mode: GameMode): string | null {
  const s = row.statLine
  if (!s) return null
  if (mode === 'CRICKET') {
    if (s.wickets != null) return `${s.wickets} wickets`
    return null
  }
  const bits: string[] = []
  if (s.goals != null) bits.push(`${s.goals} goals`)
  if (s.assists != null) bits.push(`${s.assists} assists`)
  return bits.length ? bits.join(' · ') : null
}

export type MatchHistoryPanelProps = {
  subjectUserId: string
  subjectName: string
  showRecapLink?: boolean
  embedded?: boolean
}

export function MatchHistoryPanel({ subjectUserId, subjectName, showRecapLink, embedded }: MatchHistoryPanelProps) {
  const [gameMode, setGameMode] = useState<GameMode | ''>('')
  const [filterMonth, setFilterMonth] = useState('')
  const [filterYear, setFilterYear] = useState('')
  const [data, setData] = useState<MatchHistoryResponse | null>(null)
  const [err, setErr] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  const yearOptions = useMemo(() => {
    const y = new Date().getFullYear()
    return Array.from({ length: 10 }, (_, i) => String(y - i))
  }, [])

  const month = useMemo(() => {
    if (!filterYear || !filterMonth) return ''
    return `${filterYear}-${filterMonth}`
  }, [filterYear, filterMonth])

  const setThisCalendarMonth = () => {
    const d = new Date()
    setFilterYear(String(d.getFullYear()))
    setFilterMonth(String(d.getMonth() + 1).padStart(2, '0'))
  }

  const setPreviousCalendarMonth = () => {
    const d = new Date()
    d.setDate(1)
    d.setMonth(d.getMonth() - 1)
    setFilterYear(String(d.getFullYear()))
    setFilterMonth(String(d.getMonth() + 1).padStart(2, '0'))
  }

  const clearMonthFilter = () => {
    setFilterMonth('')
    setFilterYear('')
  }

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setErr(null)
    apiGet<MatchHistoryResponse>(`/api/v1/games/match-history/${encodeURIComponent(subjectUserId)}`, {
      ...(gameMode ? { gameMode } : {}),
      ...(month ? { month } : {}),
    })
      .then((r) => {
        if (!cancelled) setData(r)
      })
      .catch((e: unknown) => {
        if (!cancelled) {
          setData(null)
          setErr(toFriendlyApiMessage(e, 'Could not load history'))
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [subjectUserId, gameMode, month])

  return (
    <div className="space-y-4">
      {!embedded ? (
        <>
          <p className="font-display text-lg tracking-wide text-ink">{subjectName.toUpperCase()}</p>
          <Link to={`/u/${encodeURIComponent(subjectUserId)}`} className="text-xs font-semibold text-royal underline">
            Player profile
          </Link>
        </>
      ) : (
        <p className="text-sm text-charcoal/65">
          Log for <span className="font-semibold text-ink">{subjectName}</span>
        </p>
      )}
      <p className="font-stat text-[11px] font-bold tracking-widest text-charcoal/50">
        COMPLETED & CANCELLED PICKUP GAMES (NEWEST FIRST)
      </p>

      <div className="flex flex-wrap gap-2">
        <FilterChip active={!gameMode} onClick={() => setGameMode('')}>
          ALL MODES
        </FilterChip>
        {GAME_MODES.map((m) => (
          <FilterChip key={m} active={gameMode === m} onClick={() => setGameMode(m)}>
            {modeLabel(m).toUpperCase()}
          </FilterChip>
        ))}
      </div>

      <SurfaceCard padding="sm">
        <p className="font-stat text-[11px] font-bold tracking-widest text-charcoal/55">CALENDAR MONTH (OPTIONAL)</p>
        <p className="mt-1 text-xs text-charcoal/60">
          Pick month and year to filter kickoff dates. Leave as Any to see everything.
        </p>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <label className="block">
            <PitchLabel className="mb-1">MONTH</PitchLabel>
            <PitchSelect value={filterMonth} onChange={(e) => setFilterMonth(e.target.value)}>
              <option value="">Any month</option>
              {CAL_MONTHS.map((m) => (
                <option key={m.value} value={m.value}>
                  {m.label}
                </option>
              ))}
            </PitchSelect>
          </label>
          <label className="block">
            <PitchLabel className="mb-1">YEAR</PitchLabel>
            <PitchSelect value={filterYear} onChange={(e) => setFilterYear(e.target.value)}>
              <option value="">Any year</option>
              {yearOptions.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </PitchSelect>
          </label>
        </div>
        <div className="mt-2 flex flex-wrap gap-2">
          <PitchButton type="button" variant="outline" onClick={setThisCalendarMonth}>
            THIS MONTH
          </PitchButton>
          <PitchButton type="button" variant="outline" onClick={setPreviousCalendarMonth}>
            LAST MONTH
          </PitchButton>
          {month ? (
            <PitchButton type="button" variant="ghost" onClick={clearMonthFilter}>
              CLEAR
            </PitchButton>
          ) : null}
        </div>
        {month ? (
          <p className="mt-2 text-xs text-charcoal/70">
            Active filter: <span className="font-semibold text-ink">{formatCalendarMonth(month)}</span>
          </p>
        ) : (filterMonth && !filterYear) || (!filterMonth && filterYear) ? (
          <p className="mt-2 text-xs text-amber-800/90">Select both month and year to apply the filter.</p>
        ) : null}
      </SurfaceCard>

      {showRecapLink ? (
        <Link to="/recap" className="block">
          <PitchButton variant="outline" fullWidth>
            OPEN YEAR IN REVIEW
          </PitchButton>
        </Link>
      ) : null}

      {err ? <p className="text-sm text-sport-red">{err}</p> : null}
      {loading ? <p className="text-sm text-charcoal/60">Loading…</p> : null}

      {!loading && data ? (
        <>
          <section className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            <MiniStatCard label="Played" value={String(data.summary.gamesPlayed)} />
            <MiniStatCard
              label="W / L / D"
              value={`${data.summary.wins}-${data.summary.losses}-${data.summary.draws}`}
            />
            <MiniStatCard label="Attendance" value={`${data.summary.attendanceRatePct}%`} tone="confirm" />
          </section>

          <ul className="space-y-2">
            {data.rows.map((row: MatchHistoryRow) => (
              <li key={row.gameId}>
                <Link
                  to={`/games/${encodeURIComponent(row.gameId)}`}
                  className="block rounded-2xl bg-white p-3 ring-1 ring-[color:var(--border)] shadow-sm transition hover:ring-royal/30"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-stat text-[10px] font-bold tracking-wider text-royal">{row.gameMode}</span>
                    <span className="rounded-full bg-sky-tint px-2 py-0.5 font-stat text-[10px] font-bold text-ink">
                      {resultLabel(row.result).toUpperCase()}
                    </span>
                    <span className="rounded-full bg-surface-2 px-2 py-0.5 font-stat text-[10px] font-bold text-charcoal/60">
                      {attendanceLabel(row.attendanceStatus).toUpperCase()}
                    </span>
                  </div>
                  <p className="mt-1 text-sm font-semibold text-ink">{row.venueName}</p>
                  <p className="mt-0.5 text-xs text-charcoal/60">
                    {row.city} · {formatGameStart(row.startsAt)}
                    {row.formatLabel ? ` · ${row.formatLabel}` : ''}
                  </p>
                  {statLineLabel(row, row.gameMode) ? (
                    <p className="mt-2 font-stat text-[10px] font-bold tracking-wider text-royal">
                      MATCH: {statLineLabel(row, row.gameMode)?.toUpperCase()}
                    </p>
                  ) : null}
                  {row.tagsReceived && row.tagsReceived.length > 0 ? (
                    <p className="mt-2 text-[10px] text-confirm">
                      Tags: {row.tagsReceived.map((k) => humanizeFeedbackTagKey(k)).join(', ')}
                    </p>
                  ) : null}
                </Link>
              </li>
            ))}
          </ul>

          {data.rows.length === 0 ? (
            <p className="mt-6 text-center text-sm text-charcoal/55">No rows for these filters.</p>
          ) : null}
        </>
      ) : null}
    </div>
  )
}

function MiniStatCard({
  label,
  value,
  tone,
}: {
  label: string
  value: string
  tone?: 'confirm'
}) {
  return (
    <div className="rounded-2xl bg-white p-3 text-center ring-1 ring-[color:var(--border)] shadow-sm">
      <p className="font-stat text-[10px] font-bold tracking-widest text-charcoal/50">{label.toUpperCase()}</p>
      <p className={`mt-1 font-display text-xl ${tone === 'confirm' ? 'text-confirm' : 'text-ink'}`}>{value}</p>
    </div>
  )
}


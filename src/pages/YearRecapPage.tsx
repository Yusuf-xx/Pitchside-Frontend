import { useEffect, useMemo, useState } from 'react'
import { YearRecapWrapped } from '@/features/recap/YearRecapWrapped'
import { PageBody, PageHeader } from '@/components/layout/PageHeader'
import { SurfaceCard } from '@/components/ui/SurfaceCard'
import { FilterChip } from '@/components/ui/FilterChip'
import { PitchSelect } from '@/components/ui/PitchInput'
import { apiGet } from '@/shared/api/http'
import { toFriendlyApiMessage } from '@/shared/lib/api-errors'
import type { PlayerYearRecapResponse } from '@/shared/types/pitchside'

const MIN_YEAR = 2020

export function YearRecapPage() {
  const currentUtcYear = new Date().getUTCFullYear()
  const yearOptions = useMemo(() => {
    const out: number[] = []
    for (let y = currentUtcYear; y >= MIN_YEAR; y -= 1) out.push(y)
    return out
  }, [currentUtcYear])

  const [year, setYear] = useState(currentUtcYear)
  const [periodKind, setPeriodKind] = useState<'year' | 'h1' | 'h2'>('year')
  const [data, setData] = useState<PlayerYearRecapResponse | null>(null)
  const [err, setErr] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setErr(null)
    const half = periodKind === 'h1' ? '1' : periodKind === 'h2' ? '2' : undefined
    apiGet<PlayerYearRecapResponse>('/api/v1/games/recap/me', {
      year: String(year),
      ...(half ? { half } : {}),
    })
      .then((r) => {
        if (!cancelled) {
          setData(r)
        }
      })
      .catch((e: unknown) => {
        if (!cancelled) {
          setData(null)
          setErr(toFriendlyApiMessage(e, 'Could not load recap'))
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [year, periodKind])

  return (
    <>
      <PageHeader eyebrow="YOU" title="Year in review" backTo="/card" />

      <PageBody>
        <p className="mb-4 text-sm text-charcoal/70">
          Wrapped-style recap from completed pickup games (UTC window). Runs once per calendar year or each half-year;
          stats cache after first open.
        </p>

        <SurfaceCard className="mb-4">
          <label className="block font-stat text-[11px] font-bold tracking-widest text-charcoal/55">Season year</label>
          <PitchSelect
            value={String(year)}
            onChange={(e) => setYear(Number.parseInt(e.target.value, 10))}
            className="mt-2"
          >
            {yearOptions.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </PitchSelect>
        </SurfaceCard>

        <div className="mb-6 flex flex-wrap gap-2">
          {(
            [
              ['year', 'Full year'],
              ['h1', 'Jan–Jun'],
              ['h2', 'Jul–Dec'],
            ] as const
          ).map(([k, label]) => (
            <FilterChip key={k} active={periodKind === k} onClick={() => setPeriodKind(k)}>
              {label}
            </FilterChip>
          ))}
        </div>

        {err ? (
          <SurfaceCard className="mb-4 border-sport-red/30 bg-red-500/[0.04]">
            <p className="text-sm text-sport-red">{err}</p>
          </SurfaceCard>
        ) : null}
        {loading ? (
          <SurfaceCard>
            <p className="text-sm text-charcoal/60">Loading recap…</p>
          </SurfaceCard>
        ) : null}

        {!loading && data ? (
          <div className="rounded-3xl bg-wrapped p-3 ring-1 ring-white/10">
            <YearRecapWrapped data={data} year={year} periodKind={periodKind} />
          </div>
        ) : null}
      </PageBody>
    </>
  )
}

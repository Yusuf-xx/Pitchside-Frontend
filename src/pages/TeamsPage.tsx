import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { PageBody, PageHeader } from '@/components/layout/PageHeader'
import { EmptyState } from '@/components/ui/SurfaceCard'
import { apiGet } from '@/shared/api/http'
import { toFriendlyApiMessage } from '@/shared/lib/api-errors'
import type { TeamSummary } from '@/shared/types/pitchside'

export function TeamsPage() {
  const [teams, setTeams] = useState<TeamSummary[]>([])
  const [err, setErr] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    setErr(null)
    apiGet<TeamSummary[]>('/api/v1/teams/mine')
      .then((rows) => {
        if (!cancelled) setTeams(rows)
      })
      .catch((e: unknown) => {
        if (!cancelled) setErr(toFriendlyApiMessage(e, 'Failed to load'))
      })
    return () => {
      cancelled = true
    }
  }, [])

  return (
    <>
      <PageHeader title="My squads" backTo="/" />
      <PageBody>
        <Link
          to="/teams/new"
          className="mb-4 flex w-full justify-center rounded-full bg-royal-gradient px-4 py-2.5 font-stat text-sm font-bold tracking-wider text-white"
        >
          Create squad
        </Link>
        {err ? <p className="mb-3 text-sm text-sport-red">{err}</p> : null}
        <ul className="space-y-3">
          {teams.map((t) => (
            <li key={t.id}>
              <Link
                to={`/teams/${encodeURIComponent(t.id)}`}
                className="block rounded-3xl bg-white p-4 ring-1 ring-[color:var(--border)] shadow-sm transition hover:ring-royal/30"
              >
                <p className="font-semibold text-ink">{t.name}</p>
                <p className="mt-1 text-xs text-charcoal/60">
                  {t.city} · {t.gameMode} · OVR {t.teamOvr} · {t.memberCount} players
                </p>
                <p className="mt-1 font-stat text-[11px] font-bold tracking-wider text-charcoal/50">
                  W {t.wins} · L {t.losses} · D {t.draws}
                </p>
              </Link>
            </li>
          ))}
        </ul>
        {teams.length === 0 && !err ? (
          <EmptyState
            title="No squads"
            body="You are not in any squad yet. Create one or ask a captain for an invite link."
          />
        ) : null}
      </PageBody>
    </>
  )
}

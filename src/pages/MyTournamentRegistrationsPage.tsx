import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { PageBody, PageHeader } from '@/components/layout/PageHeader'
import { EmptyState } from '@/components/ui/SurfaceCard'
import { apiGet } from '@/shared/api/http'
import { toFriendlyApiMessage } from '@/shared/lib/api-errors'
import type { MyTournamentRegistration } from '@/shared/types/pitchside'
import { formatGameStart } from '@/shared/lib/datetime'

export function MyTournamentRegistrationsPage() {
  const [rows, setRows] = useState<MyTournamentRegistration[]>([])
  const [err, setErr] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    setErr(null)
    apiGet<MyTournamentRegistration[]>('/api/v1/tournaments/registrations/mine')
      .then((list) => {
        if (!cancelled) setRows(list)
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
      <PageHeader title="My tournaments" backTo="/tournaments" />
      <PageBody>
        {err ? <p className="mb-3 text-sm text-sport-red">{err}</p> : null}
        <ul className="space-y-3">
          {rows.map((r) => (
            <li key={r.id}>
              <Link
                to={`/tournaments/${encodeURIComponent(r.tournamentId)}`}
                className="block rounded-3xl bg-white p-4 ring-1 ring-[color:var(--border)] shadow-sm transition hover:ring-royal/30"
              >
                <p className="font-semibold text-ink">{r.tournament.name}</p>
                <p className="mt-1 text-xs text-charcoal/60">
                  {r.tournament.city} · {formatGameStart(r.tournament.startsAt)}
                </p>
                {r.teamName ? <p className="mt-1 text-xs text-charcoal/55">Squad: {r.teamName}</p> : null}
                <p className="mt-1 font-stat text-[10px] tracking-wide text-charcoal/45">
                  Registered {new Date(r.createdAt).toLocaleString()}
                </p>
              </Link>
            </li>
          ))}
        </ul>
        {rows.length === 0 && !err ? (
          <EmptyState title="No registrations" body="You have not joined any tournaments yet." />
        ) : null}
      </PageBody>
    </>
  )
}

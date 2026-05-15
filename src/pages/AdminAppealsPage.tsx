import { useEffect, useState } from 'react'
import { PageBody, PageHeader } from '@/components/layout/PageHeader'
import { PitchButton } from '@/components/ui/PitchButton'
import { FilterChip } from '@/components/ui/FilterChip'
import { PitchInput, PitchLabel, PitchTextarea } from '@/components/ui/PitchInput'
import { SurfaceCard } from '@/components/ui/SurfaceCard'
import { adminApiGet, adminApiPatch, getStoredAdminApiKey, setStoredAdminApiKey } from '@/shared/api/admin-request'
import { toFriendlyApiMessage } from '@/shared/lib/api-errors'
import type { AdminAppealItem } from '@/shared/types/pitchside'

export function AdminAppealsPage() {
  const [apiKeyInput, setApiKeyInput] = useState(() => getStoredAdminApiKey() ?? '')
  const [filter, setFilter] = useState<'OPEN' | 'ALL'>('OPEN')
  const [rows, setRows] = useState<AdminAppealItem[]>([])
  const [err, setErr] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [pick, setPick] = useState<AdminAppealItem | null>(null)
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)

  const persistKey = () => {
    setStoredAdminApiKey(apiKeyInput.trim() || null)
  }

  const load = () => {
    setLoading(true)
    setErr(null)
    return adminApiGet<AdminAppealItem[]>('/api/v1/admin/appeals', {
      status: filter === 'ALL' ? 'ALL' : 'OPEN',
    })
      .then(setRows)
      .catch((e: unknown) => {
        setRows([])
        setErr(toFriendlyApiMessage(e, 'Could not load appeals'))
      })
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    void load()
  }, [filter])

  const resolve = async (decision: 'APPROVE' | 'REJECT') => {
    if (!pick) return
    setBusy(true)
    setErr(null)
    try {
      await adminApiPatch<AdminAppealItem, { decision: 'APPROVE' | 'REJECT'; moderatorNote?: string }>(
        `/api/v1/admin/appeals/${encodeURIComponent(pick.id)}`,
        { decision, ...(note.trim() ? { moderatorNote: note.trim() } : {}) },
      )
      setPick(null)
      setNote('')
      await load()
    } catch (e: unknown) {
      setErr(toFriendlyApiMessage(e, 'Resolve failed'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <PageHeader eyebrow="ADMIN" title="Appeals" backTo="/" />

      <PageBody>
        <SurfaceCard className="mb-4">
          <p className="text-xs text-charcoal/65">
            Uses the same admin auth as feed tools: save <span className="font-mono text-charcoal">X-Admin-Key</span>{' '}
            here and/or sign in with a user whose email is listed in <span className="font-mono text-charcoal">ADMIN_EMAILS</span>{' '}
            on the API.
          </p>
        </SurfaceCard>

        <SurfaceCard className="mb-4">
          <PitchLabel>Admin API key (optional)</PitchLabel>
          <PitchInput
            type="password"
            autoComplete="off"
            value={apiKeyInput}
            onChange={(e) => setApiKeyInput(e.target.value)}
            placeholder="Stored only in this browser session"
            className="mt-2"
          />
          <div className="mt-3 flex flex-wrap gap-2">
            <PitchButton
              type="button"
              variant="royal"
              onClick={() => {
                persistKey()
                void load()
              }}
            >
              Save key & reload
            </PitchButton>
            <PitchButton
              type="button"
              variant="outline"
              onClick={() => {
                setApiKeyInput('')
                setStoredAdminApiKey(null)
              }}
            >
              Clear key
            </PitchButton>
          </div>
        </SurfaceCard>

        <div className="mb-4 flex flex-wrap gap-2">
          <FilterChip active={filter === 'OPEN'} onClick={() => setFilter('OPEN')}>
            Open
          </FilterChip>
          <FilterChip active={filter === 'ALL'} onClick={() => setFilter('ALL')}>
            All
          </FilterChip>
        </div>

        {err ? <p className="mb-3 text-sm text-sport-red">{err}</p> : null}
        {loading ? <p className="text-sm text-charcoal/55">Loading…</p> : null}

        <ul className="space-y-3">
          {rows.map((r) => (
            <li key={r.id}>
              <button
                type="button"
                onClick={() => {
                  setPick(r)
                  setNote('')
                }}
                className="w-full text-left transition hover:opacity-90"
              >
                <SurfaceCard className="ring-royal hover:ring-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold text-ink">{r.displayName}</span>
                    <span className="rounded-full bg-sky-tint px-2 py-0.5 font-stat text-[10px] font-bold tracking-wider uppercase text-charcoal/60">
                      {r.status}
                    </span>
                  </div>
                  <p className="mt-2 line-clamp-3 font-stat text-xs font-bold tracking-wider text-charcoal/60">
                    {r.message}
                  </p>
                  <p className="mt-2 font-stat text-[10px] font-bold tracking-wider text-charcoal/40">
                    {new Date(r.createdAt).toLocaleString()}
                  </p>
                </SurfaceCard>
              </button>
            </li>
          ))}
        </ul>

        {!loading && rows.length === 0 && !err ? (
          <p className="mt-6 text-center text-sm text-charcoal/50">No appeals in this view.</p>
        ) : null}

        {pick ? (
          <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/60 p-4 sm:items-center">
            <SurfaceCard className="max-h-[90vh] w-full max-w-md overflow-y-auto shadow-xl">
              <p className="font-stat text-[11px] font-bold tracking-wider text-charcoal/50">Appeal</p>
              <p className="mt-1 font-display text-lg tracking-wide text-ink">{pick.displayName}</p>
              <p className="mt-3 whitespace-pre-wrap text-sm text-charcoal/80">{pick.message}</p>
              <div className="mt-4">
                <PitchLabel>Moderator note (optional)</PitchLabel>
                <PitchTextarea
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  rows={3}
                  maxLength={2000}
                  className="mt-2"
                />
              </div>
              <div className="mt-4 grid grid-cols-2 gap-2">
                <PitchButton
                  type="button"
                  variant="outline"
                  className="!border-sport-red/50 !text-sport-red"
                  disabled={busy || pick.status !== 'OPEN'}
                  onClick={() => void resolve('REJECT')}
                >
                  Reject
                </PitchButton>
                <PitchButton
                  type="button"
                  variant="royal"
                  className="!bg-confirm hover:brightness-105"
                  disabled={busy || pick.status !== 'OPEN'}
                  onClick={() => void resolve('APPROVE')}
                >
                  Approve
                </PitchButton>
              </div>
              <button
                type="button"
                className="mt-3 w-full py-2 font-stat text-xs font-bold tracking-wider text-charcoal/50 underline"
                onClick={() => setPick(null)}
              >
                Close
              </button>
            </SurfaceCard>
          </div>
        ) : null}
      </PageBody>
    </>
  )
}

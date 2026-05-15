import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { DndContext, PointerSensor, useSensor, useSensors, type DragEndEvent } from '@dnd-kit/core'
import { useDraggable, useDroppable } from '@dnd-kit/core'
import { PitchButton } from '@/components/ui/PitchButton'
import { SurfaceCard } from '@/components/ui/SurfaceCard'
import { apiPatch } from '@/shared/api/http'
import { toFriendlyApiMessage } from '@/shared/lib/api-errors'
import { cn } from '@/shared/lib/cn'
import type { GameSummary } from '@/shared/types/pitchside'

const ZONE_A = 'zone-A'
const ZONE_B = 'zone-B'

function initialPartition(
  participantIds: string[],
  bt: { A: string[]; B: string[] },
): { A: string[]; B: string[] } {
  const idSet = new Set(participantIds)
  let A = bt.A.filter((id) => idSet.has(id))
  let B = bt.B.filter((id) => idSet.has(id))
  A = [...new Set(A)]
  B = B.filter((id) => !A.includes(id))
  B = [...new Set(B)]
  const placed = new Set<string>([...A, ...B])
  const missing = participantIds.filter((id) => !placed.has(id))
  let flip = A.length <= B.length
  for (const m of missing) {
    if (flip) A.push(m)
    else B.push(m)
    flip = !flip
  }
  if (A.length === 0 && B.length > 0) A.push(B.shift()!)
  if (B.length === 0 && A.length > 0) B.push(A.pop()!)
  return { A, B }
}

function isValidTeams(teamA: string[], teamB: string[], participantIds: string[]): boolean {
  const all = new Set([...teamA, ...teamB])
  if (all.size !== teamA.length + teamB.length) return false
  if (teamA.length < 1 || teamB.length < 1) return false
  if (participantIds.length < 2) return false
  if (all.size !== participantIds.length) return false
  const idSet = new Set(participantIds)
  for (const id of all) if (!idSet.has(id)) return false
  for (const id of participantIds) if (!all.has(id)) return false
  return true
}

function DraggablePlayer({ userId, label, disabled }: { userId: string; label: string; disabled: boolean }) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: `p:${userId}`,
    disabled,
  })
  const style = transform
    ? { transform: `translate3d(${transform.x}px,${transform.y}px,0)`, zIndex: 40 }
    : undefined
  return (
    <li
      ref={setNodeRef}
      style={style}
      className={cn(
        'flex items-center gap-2 rounded-xl border border-[color:var(--border)] bg-sky-tint/50 px-2 py-2 text-sm text-charcoal/90',
        isDragging && 'opacity-70 ring-2 ring-royal/40',
      )}
    >
      <button
        type="button"
        className="cursor-grab touch-none px-1 text-charcoal/40 active:cursor-grabbing"
        {...listeners}
        {...attributes}
        aria-label="Drag player"
      >
        ⠿
      </button>
      <span className="min-w-0 flex-1 truncate font-medium">{label}</span>
    </li>
  )
}

function DroppableZone({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  const { setNodeRef, isOver } = useDroppable({ id })
  return (
    <div>
      <p className="font-stat text-[10px] font-bold tracking-widest text-charcoal/50">{title.toUpperCase()}</p>
      <ul
        ref={setNodeRef}
        className={cn(
          'mt-2 min-h-[120px] space-y-2 rounded-2xl border p-2 transition-colors',
          isOver ? 'border-royal/50 bg-royal/10' : 'border-[color:var(--border)] bg-white',
        )}
      >
        {children}
      </ul>
    </div>
  )
}

export type HostBalancedTeamsEditorProps = {
  gameId: string
  participantIds: string[]
  balancedTeams: { A: string[]; B: string[] }
  nameOf: (userId: string) => string
  disabled: boolean
  onSaved: (game: GameSummary) => void
  onError?: (message: string | null) => void
}

export function HostBalancedTeamsEditor({
  gameId,
  participantIds,
  balancedTeams,
  nameOf,
  disabled,
  onSaved,
  onError,
}: HostBalancedTeamsEditorProps) {
  const [teamA, setTeamA] = useState<string[]>(() => initialPartition(participantIds, balancedTeams).A)
  const [teamB, setTeamB] = useState<string[]>(() => initialPartition(participantIds, balancedTeams).B)
  const [saving, setSaving] = useState(false)

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }))

  const syncKey = useMemo(
    () =>
      `${gameId}|${participantIds.slice().sort().join(',')}|${balancedTeams.A.join(',')}|${balancedTeams.B.join(',')}`,
    [gameId, participantIds, balancedTeams.A, balancedTeams.B],
  )

  useEffect(() => {
    const { A, B } = initialPartition(participantIds, balancedTeams)
    setTeamA(A)
    setTeamB(B)
  }, [syncKey, participantIds, balancedTeams])

  const sortKey = (ids: string[]) => [...ids].sort().join('\u0001')
  const dirty = useMemo(() => {
    const a = new Set(teamA)
    const b = new Set(teamB)
    if (a.size !== teamA.length || b.size !== teamB.length) return true
    for (const id of teamA) if (b.has(id)) return true
    return sortKey(teamA) !== sortKey(balancedTeams.A) || sortKey(teamB) !== sortKey(balancedTeams.B)
  }, [teamA, teamB, balancedTeams])

  const validPartition = useMemo(
    () => isValidTeams(teamA, teamB, participantIds),
    [teamA, teamB, participantIds],
  )

  const resetFromServer = useCallback(() => {
    const { A, B } = initialPartition(participantIds, balancedTeams)
    setTeamA(A)
    setTeamB(B)
  }, [participantIds, balancedTeams])

  const save = async () => {
    if (!validPartition || saving || disabled) return
    setSaving(true)
    onError?.(null)
    try {
      const g = await apiPatch<GameSummary, { teamA: string[]; teamB: string[] }>(
        `/api/v1/games/${encodeURIComponent(gameId)}/teams/balanced`,
        { teamA, teamB },
      )
      onSaved(g)
    } catch (e: unknown) {
      onError?.(toFriendlyApiMessage(e, 'Could not save teams'))
    } finally {
      setSaving(false)
    }
  }

  const onDragEnd = (event: DragEndEvent) => {
    const { active, over } = event
    if (!over || disabled || saving) return
    const aid = String(active.id)
    if (!aid.startsWith('p:')) return
    const uid = aid.slice(2)
    const oid = String(over.id)
    let target: 'A' | 'B' | null = null
    if (oid === ZONE_A) target = 'A'
    else if (oid === ZONE_B) target = 'B'
    else if (oid.startsWith('p:')) {
      const other = oid.slice(2)
      if (teamA.includes(other)) target = 'A'
      else if (teamB.includes(other)) target = 'B'
    }
    if (!target) return

    let nextA = teamA.filter((x) => x !== uid)
    let nextB = teamB.filter((x) => x !== uid)
    if (target === 'A') nextA = [...nextA, uid]
    else nextB = [...nextB, uid]

    if (!isValidTeams(nextA, nextB, participantIds)) {
      onError?.('Each side needs at least one player.')
      return
    }
    setTeamA(nextA)
    setTeamB(nextB)
    onError?.(null)
  }

  return (
    <SurfaceCard className="mt-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-stat text-[11px] font-bold tracking-widest text-charcoal/55">ADJUST LINE-UPS</p>
        <button
          type="button"
          disabled={disabled || saving || !dirty}
          onClick={() => resetFromServer()}
          className="font-stat text-[11px] font-bold tracking-wider text-royal underline disabled:opacity-40"
        >
          RESET
        </button>
      </div>
      <p className="mt-1 text-xs text-charcoal/60">
        Drag the handle to move players between Team A and Team B. Everyone must appear once.
      </p>

      <DndContext sensors={sensors} onDragEnd={onDragEnd}>
        <div className="mt-3 grid gap-4 sm:grid-cols-2">
          <DroppableZone id={ZONE_A} title="Team A">
            {teamA.map((uid) => (
              <DraggablePlayer key={uid} userId={uid} label={nameOf(uid)} disabled={disabled || saving} />
            ))}
          </DroppableZone>
          <DroppableZone id={ZONE_B} title="Team B">
            {teamB.map((uid) => (
              <DraggablePlayer key={uid} userId={uid} label={nameOf(uid)} disabled={disabled || saving} />
            ))}
          </DroppableZone>
        </div>
      </DndContext>

      {!validPartition ? (
        <p className="mt-3 text-xs text-amber-800/90">
          Fix team sizes so each side has at least one player and every joiner is listed once.
        </p>
      ) : null}

      <PitchButton
        type="button"
        variant="royal"
        fullWidth
        className="mt-4"
        disabled={disabled || saving || !validPartition || !dirty}
        onClick={() => void save()}
      >
        {saving ? 'Saving…' : 'Save line-ups'}
      </PitchButton>
    </SurfaceCard>
  )
}

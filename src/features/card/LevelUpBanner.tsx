import { useEffect, useState } from 'react'
import { Share2, TrendingUp } from 'lucide-react'
import type { GameMode } from '@/shared/types/pitchside'

const OVR_STORAGE_PREFIX = 'pitchside_last_ovr'

function storageKey(userId: string, mode: GameMode): string {
  return `${OVR_STORAGE_PREFIX}_${userId}_${mode}`
}

export function LevelUpBanner({
  userId,
  mode,
  ovr,
}: {
  userId: string
  mode: GameMode
  ovr: number
}) {
  const [levelUp, setLevelUp] = useState<{ from: number; to: number } | null>(null)

  useEffect(() => {
    const key = storageKey(userId, mode)
    let prev: number | null = null
    try {
      const raw = localStorage.getItem(key)
      if (raw != null) prev = Number.parseInt(raw, 10)
    } catch {
      /* ignore */
    }
    if (prev != null && Number.isFinite(prev) && ovr > prev) {
      setLevelUp({ from: prev, to: ovr })
    }
    try {
      localStorage.setItem(key, String(ovr))
    } catch {
      /* ignore */
    }
  }, [userId, mode, ovr])

  if (!levelUp) return null

  const onShare = async () => {
    const text = `Level up on Pitchside - OVR ${levelUp.from} to ${levelUp.to}`
    try {
      if (navigator.share) {
        await navigator.share({ title: 'Pitchside', text, url: window.location.href })
        return
      }
      await navigator.clipboard.writeText(`${text}\n${window.location.href}`)
    } catch {
      /* ignore */
    }
  }

  return (
    <section className="mt-6 px-5">
      <div className="relative overflow-hidden rounded-2xl bg-gold-gradient p-4">
        <div className="flex items-center gap-3">
          <div className="grid h-10 w-10 place-items-center rounded-full bg-ink text-gold">
            <TrendingUp className="h-5 w-5" />
          </div>
          <div className="flex-1">
            <div className="font-display text-base text-ink">LEVEL UP UNLOCKED</div>
            <div className="font-stat text-xs text-ink/80">
              Your card improved - OVR {levelUp.from} to {levelUp.to}
            </div>
          </div>
          <button
            type="button"
            className="rounded-lg bg-ink/90 p-2"
            aria-label="Share level up"
            onClick={() => void onShare()}
          >
            <Share2 className="h-4 w-4 text-gold" />
          </button>
        </div>
      </div>
    </section>
  )
}

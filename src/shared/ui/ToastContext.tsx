import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'

export type ToastTone = 'error' | 'success' | 'info'

export type ToastItem = {
  id: string
  tone: ToastTone
  message: string
}

type ToastContextValue = {
  push: (tone: ToastTone, message: string) => void
  error: (message: string) => void
  success: (message: string) => void
  info: (message: string) => void
}

const ToastContext = createContext<ToastContextValue | null>(null)

function randomId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([])
  const timers = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map())

  const remove = useCallback((id: string) => {
    setItems((prev) => prev.filter((t) => t.id !== id))
    const t = timers.current.get(id)
    if (t) {
      clearTimeout(t)
      timers.current.delete(id)
    }
  }, [])

  const push = useCallback(
    (tone: ToastTone, message: string) => {
      const id = randomId()
      const text = message.trim() || 'Something went wrong.'
      setItems((prev) => [...prev, { id, tone, message: text }])
      const timer = setTimeout(() => remove(id), tone === 'error' ? 6500 : 4500)
      timers.current.set(id, timer)
    },
    [remove],
  )

  const value = useMemo<ToastContextValue>(
    () => ({
      push,
      error: (m) => push('error', m),
      success: (m) => push('success', m),
      info: (m) => push('info', m),
    }),
    [push],
  )

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        className="pointer-events-none fixed inset-x-0 bottom-0 z-[100] flex flex-col items-center gap-2 px-3 pb-[max(1rem,env(safe-area-inset-bottom))] sm:items-end sm:pr-4"
        aria-live="polite"
      >
        {items.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => remove(t.id)}
            className={`pointer-events-auto max-w-md rounded-2xl border px-4 py-3 text-left text-sm shadow-lg ring-1 transition hover:opacity-95 sm:max-w-sm ${
              t.tone === 'error'
                ? 'border-sport-red/30 bg-red-tint text-sport-red ring-sport-red/20'
                : t.tone === 'success'
                  ? 'border-confirm/30 bg-confirm/10 text-confirm ring-confirm/20'
                  : 'border-[color:var(--border)] bg-white text-charcoal ring-[color:var(--border)]'
            }`}
          >
            {t.message}
          </button>
        ))}
      </div>
    </ToastContext.Provider>
  )
}

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext)
  if (!ctx) {
    throw new Error('useToast must be used within ToastProvider')
  }
  return ctx
}

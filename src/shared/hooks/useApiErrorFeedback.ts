import { useCallback, useMemo } from 'react'
import { useToast } from '@/shared/ui/ToastContext'
import { toFriendlyApiMessage } from '@/shared/lib/api-errors'

/**
 * Consistent API error reporting for pages (toast + optional inline message).
 */
export function useApiErrorFeedback() {
  const toast = useToast()

  const notifyError = useCallback((error: unknown, fallback?: string) => {
    const msg = toFriendlyApiMessage(error, fallback)
    toast.error(msg)
    return msg
  }, [toast])

  const notifySuccess = useCallback((message: string) => {
    toast.success(message.trim())
  }, [toast])

  const notifyInfo = useCallback((message: string) => {
    toast.info(message.trim())
  }, [toast])

  return useMemo(
    () => ({ notifyError, notifySuccess, notifyInfo, toast }),
    [notifyError, notifySuccess, notifyInfo, toast],
  )
}

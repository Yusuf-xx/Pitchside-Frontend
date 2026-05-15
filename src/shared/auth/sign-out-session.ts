import { apiPost } from '@/shared/api/http'
import { clearAuthTokens, getAccessToken, getRefreshToken } from '@/shared/auth/token-storage'

/**
 * Ends the server session (invalidates all JWTs for the account) then clears local tokens.
 */
export async function signOutSession(): Promise<void> {
  if (!getAccessToken() && !getRefreshToken()) {
    return
  }
  try {
    await apiPost<Record<string, string>, Record<string, never>>('/api/v1/auth/logout', {})
  } catch {
    /* still clear local session */
  } finally {
    clearAuthTokens()
  }
}

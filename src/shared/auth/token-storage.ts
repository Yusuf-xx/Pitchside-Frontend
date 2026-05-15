import type { AuthTokens } from '@/shared/types/pitchside'

const ACCESS_KEY = 'pitchside_access_token'
const REFRESH_KEY = 'pitchside_refresh_token'

export function getAccessToken(): string | null {
  return localStorage.getItem(ACCESS_KEY)
}

export function setAccessToken(token: string): void {
  localStorage.setItem(ACCESS_KEY, token)
}

export function clearAccessToken(): void {
  localStorage.removeItem(ACCESS_KEY)
}

export function getRefreshToken(): string | null {
  return localStorage.getItem(REFRESH_KEY)
}

export function setRefreshToken(token: string): void {
  localStorage.setItem(REFRESH_KEY, token)
}

export function clearRefreshToken(): void {
  localStorage.removeItem(REFRESH_KEY)
}

export function setAuthTokens(tokens: AuthTokens): void {
  setAccessToken(tokens.accessToken)
  setRefreshToken(tokens.refreshToken)
}

export function clearAuthTokens(): void {
  clearAccessToken()
  clearRefreshToken()
}

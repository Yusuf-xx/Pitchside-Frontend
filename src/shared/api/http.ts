import type { AuthTokens } from '@/shared/types/pitchside'
import {
  clearAuthTokens,
  getAccessToken,
  getRefreshToken,
  setAuthTokens,
} from '@/shared/auth/token-storage'
import { ApiError } from '@/shared/api/api-error'
import { getApiBaseUrl } from '@/shared/lib/env'

let refreshInFlight: Promise<boolean> | null = null

/** POST bodies that must not trigger refresh-token exchange on 401 */
const AUTH_PUBLIC_POST_PATHS = new Set([
  '/api/v1/auth/login',
  '/api/v1/auth/register',
  '/api/v1/auth/forgot-password',
  '/api/v1/auth/reset-password',
])

function headers(json: boolean, authToken?: string | null): Headers {
  const h = new Headers()
  h.set('Accept', 'application/json')
  if (json) {
    h.set('Content-Type', 'application/json')
  }
  const token = authToken ?? getAccessToken()
  if (token) {
    h.set('Authorization', `Bearer ${token}`)
  }
  return h
}

async function parse<T>(res: Response): Promise<T> {
  if (res.status === 204 || res.status === 205) {
    return undefined as T
  }
  if (!res.ok) {
    let raw = res.statusText
    try {
      const body = (await res.json()) as { message?: string | string[] }
      if (typeof body.message === 'string') raw = body.message
      else if (Array.isArray(body.message)) raw = body.message.join(', ')
    } catch {
      try {
        raw = await res.text()
      } catch {
        /* ignore */
      }
    }
    const technical = raw || `HTTP ${res.status}`
    throw new ApiError(res.status, technical)
  }
  return (await res.json()) as T
}

async function refreshTokens(base: string): Promise<boolean> {
  if (refreshInFlight) {
    return refreshInFlight
  }
  refreshInFlight = (async () => {
    const refreshToken = getRefreshToken()
    if (!refreshToken) {
      clearAuthTokens()
      return false
    }
    try {
      const res = await fetch(`${base}/api/v1/auth/refresh`, {
        method: 'POST',
        headers: headers(true, null),
        body: JSON.stringify({ refreshToken }),
      })
      if (!res.ok) {
        clearAuthTokens()
        return false
      }
      const tokens = (await res.json()) as AuthTokens
      setAuthTokens(tokens)
      return true
    } catch {
      clearAuthTokens()
      return false
    } finally {
      refreshInFlight = null
    }
  })()
  return refreshInFlight
}

function notifySessionExpired(): void {
  window.dispatchEvent(new CustomEvent('pitchside:session-expired'))
}

async function requestWithRefresh<T>(input: {
  path: string
  method: 'GET' | 'POST' | 'PATCH' | 'DELETE'
  query?: Record<string, string | undefined | null>
  body?: unknown
  jsonBody?: boolean
}): Promise<T> {
  const base = getApiBaseUrl()
  const search = new URLSearchParams()
  if (input.query) {
    for (const [key, value] of Object.entries(input.query)) {
      if (value != null && value !== '') search.set(key, value)
    }
  }
  const qs = search.toString()
  const url = qs ? `${base}${input.path}?${qs}` : `${base}${input.path}`

  const hadSession = Boolean(getAccessToken() || getRefreshToken())

  const doFetch = async () =>
    fetch(url, {
      method: input.method,
      headers: headers(Boolean(input.jsonBody)),
      body: input.body === undefined ? undefined : JSON.stringify(input.body),
    })

  let res = await doFetch()

  const skipRefresh =
    res.status === 401 &&
    input.method === 'POST' &&
    AUTH_PUBLIC_POST_PATHS.has(input.path)

  if (res.status !== 401 || skipRefresh) {
    return parse<T>(res)
  }

  const isRefreshEndpoint = input.path === '/api/v1/auth/refresh'
  if (!isRefreshEndpoint) {
    const refreshed = await refreshTokens(base)
    if (refreshed) {
      res = await doFetch()
      return parse<T>(res)
    }
    if (hadSession) {
      notifySessionExpired()
    }
    return parse<T>(res)
  }

  return parse<T>(res)
}

export async function apiGet<T>(
  path: string,
  query?: Record<string, string | undefined | null>,
): Promise<T> {
  return requestWithRefresh<T>({
    path,
    method: 'GET',
    query,
  })
}

export async function apiPost<T, B = unknown>(path: string, body?: B): Promise<T> {
  return requestWithRefresh<T>({
    path,
    method: 'POST',
    body,
    jsonBody: true,
  })
}

export async function apiPatch<T, B = unknown>(path: string, body: B): Promise<T> {
  return requestWithRefresh<T>({
    path,
    method: 'PATCH',
    body,
    jsonBody: true,
  })
}

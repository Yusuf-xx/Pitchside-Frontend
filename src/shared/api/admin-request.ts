import { ApiError } from '@/shared/api/api-error'
import { getAccessToken } from '@/shared/auth/token-storage'
import { getApiBaseUrl } from '@/shared/lib/env'

const STORAGE_KEY = 'pitchside_admin_api_key'

export function setStoredAdminApiKey(key: string | null): void {
  try {
    if (!key) sessionStorage.removeItem(STORAGE_KEY)
    else sessionStorage.setItem(STORAGE_KEY, key.trim())
  } catch {
    /* ignore */
  }
}

export function getStoredAdminApiKey(): string | null {
  try {
    return sessionStorage.getItem(STORAGE_KEY)?.trim() || null
  } catch {
    return null
  }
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

function adminHeaders(json: boolean): Headers {
  const h = new Headers()
  h.set('Accept', 'application/json')
  if (json) h.set('Content-Type', 'application/json')
  const adminKey = getStoredAdminApiKey()
  if (adminKey) h.set('X-Admin-Key', adminKey)
  const token = getAccessToken()
  if (token) h.set('Authorization', `Bearer ${token}`)
  return h
}

function buildUrl(path: string, query?: Record<string, string | undefined | null>): string {
  const base = getApiBaseUrl()
  const search = new URLSearchParams()
  if (query) {
    for (const [key, value] of Object.entries(query)) {
      if (value != null && value !== '') search.set(key, value)
    }
  }
  const qs = search.toString()
  return qs ? `${base}${path}?${qs}` : `${base}${path}`
}

export async function adminApiGet<T>(
  path: string,
  query?: Record<string, string | undefined | null>,
): Promise<T> {
  const res = await fetch(buildUrl(path, query), {
    method: 'GET',
    headers: adminHeaders(false),
  })
  return parse<T>(res)
}

export async function adminApiPatch<T, B = unknown>(path: string, body: B): Promise<T> {
  const res = await fetch(buildUrl(path), {
    method: 'PATCH',
    headers: adminHeaders(true),
    body: JSON.stringify(body),
  })
  return parse<T>(res)
}

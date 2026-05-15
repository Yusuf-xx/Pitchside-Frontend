import { ApiError } from '@/shared/api/api-error'

/** Normalize any thrown value into a short, user-safe message. */
export function toFriendlyApiMessage(error: unknown, fallback = 'Something went wrong. Please try again.'): string {
  if (error instanceof ApiError) {
    return friendlyForApiError(error)
  }
  if (error instanceof Error && error.message.trim()) {
    return sanitizeTechnicalMessage(error.message)
  }
  return fallback
}

export function isApiError(error: unknown): error is ApiError {
  return error instanceof ApiError
}

function friendlyForApiError(err: ApiError): string {
  const raw = err.message.trim()
  const lower = raw.toLowerCase()

  switch (err.status) {
    case 400:
      if (looksLikeValidation(lower)) return raw.length < 120 ? raw : 'Please check your input and try again.'
      return raw.length < 160 ? raw : 'Please check your input and try again.'
    case 401:
      if (raw === 'LOGIN_EMAIL_NOT_FOUND') {
        return 'Email not found. Please create an account to continue.'
      }
      if (raw === 'LOGIN_INVALID_PASSWORD') {
        return 'Invalid credentials. Please try again.'
      }
      if (lower.includes('refresh') || lower.includes('invalid refresh')) {
        return 'Your session expired. Please sign in again.'
      }
      if (lower.includes('access token') || lower.includes('session expired')) {
        return 'Your session expired. Please sign in again.'
      }
      if (lower.includes('credential')) {
        return 'Invalid credentials. Please try again.'
      }
      if (lower.includes('incorrect') && lower.includes('password')) {
        return 'Invalid credentials. Please try again.'
      }
      if (lower.includes('reset token') || lower.includes('password reset')) {
        return raw.length < 160 ? raw : 'This reset link is invalid or has expired.'
      }
      return 'You need to be signed in to view this.'
    case 403:
      return "You don't have permission to do this."
    case 404:
      return "We couldn't find what you're looking for."
    case 409:
      return raw.length < 160 ? raw : 'This action conflicts with existing data. Try something different.'
    case 422:
      return raw.length < 160 ? raw : 'Please check your input and try again.'
    case 429:
      return 'Too many attempts. Please wait a moment and try again.'
    case 503:
      return 'Service is temporarily unavailable. Please try again shortly.'
    default:
      if (err.status >= 500) return 'Something went wrong on our side. Please try again later.'
      return raw.length < 160 ? raw : fallbackGeneric(err.status)
  }
}

function fallbackGeneric(status: number): string {
  return `Request failed (${status}). Please try again.`
}

function looksLikeValidation(lower: string): boolean {
  return (
    lower.includes('must') ||
    lower.includes('should') ||
    lower.includes('invalid') ||
    lower.includes('required') ||
    lower.includes('expected')
  )
}

/** Strip stack traces / noisy dev strings users shouldn't see. */
function sanitizeTechnicalMessage(msg: string): string {
  const m = msg.trim()
  if (m.startsWith('TypeError') || m.startsWith('ReferenceError')) return 'Something went wrong. Please refresh and try again.'
  if (m.includes('Failed to fetch') || m.includes('NetworkError') || m.includes('Load failed'))
    return "We couldn't reach the server. Check your connection and try again."
  return m.length > 200 ? `${m.slice(0, 197)}…` : m
}

const trimTrailingSlash = (value: string) => value.replace(/\/+$/, '')

function requiredEnv(name: string): string {
  const value = import.meta.env[name]
  if (typeof value !== 'string' || value.trim() === '') {
    throw new Error(`${name} is required`)
  }
  return value.trim()
}

export function getApiBaseUrl(): string {
  const raw = requiredEnv('VITE_API_BASE_URL')
  return trimTrailingSlash(raw)
}

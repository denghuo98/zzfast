export interface ApiResponse<T = unknown> {
  code: number
  message?: string
  data?: T
  error?: unknown
  timestamp?: number
  traceID?: string
}

export async function api<T>(path: string, params: Record<string, unknown> = {}): Promise<T> {
  const query = new URLSearchParams(
    Object.entries(params)
      .filter(([, value]) => value !== undefined && value !== '')
      .map(([key, value]) => [key, String(value)]),
  )
  const url = query.size ? `${path}?${query.toString()}` : path
  const response = await fetch(url)
  const payload = await response.json() as ApiResponse<T>
  if (!response.ok || payload.code !== 0) {
    throw new Error(payload.message || 'Mock request failed')
  }
  return payload.data as T
}

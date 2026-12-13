// API access for the client portal.
// On websitebuildingtool.com the worker serves this app, so calls are same-origin.
// Anywhere else (pages.dev previews, local dev) the calls go to the worker address below,
// or to VITE_API_BASE when it is set at build time.

const DEFAULT_WORKER = 'https://website-building-tool.webadmin-a18.workers.dev'

function pickBase(): string {
  const fromEnv = import.meta.env.VITE_API_BASE
  if (typeof fromEnv === 'string' && fromEnv.length > 0) return fromEnv.replace(/\/+$/, '')
  if (window.location.hostname.endsWith('websitebuildingtool.com')) return ''
  return DEFAULT_WORKER
}

export const API_BASE = pickBase()

export class ApiError extends Error {
  status: number
  constructor(message: string, status: number) {
    super(message)
    this.status = status
  }
}

interface RequestOptions {
  token?: string
  body?: unknown
}

export async function request<T>(method: string, path: string, opts: RequestOptions = {}): Promise<T> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' }
  if (opts.token) headers.Authorization = 'Bearer ' + opts.token
  const res = await fetch(API_BASE + path, {
    method,
    headers,
    body: opts.body === undefined ? undefined : JSON.stringify(opts.body),
  })
  let data: unknown = null
  try {
    data = await res.json()
  } catch {
    data = null
  }
  const obj = (data && typeof data === 'object' ? data : {}) as { ok?: boolean; error?: string }
  if (!res.ok || obj.ok === false) {
    throw new ApiError(obj.error ?? 'Request failed', res.status)
  }
  return data as T
}

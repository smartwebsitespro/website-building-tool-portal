// session.tsx (client portal, src/lib)
// v0.3.0 | 12/17/2026 12:59 AM PST -- sign-in by emailed code (requestCode, signInWithCode) next to the old invite-code sign-in; the sign-in is kept in localStorage so it lasts the full 30 days (it used to end when the tab closed). An old tab-only sign-in is moved over once.
// v0.2.0 | earlier -- invite-code sign-in, project and connection loading, call helper.
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { ApiError, request } from './api'
import type { Connection, PortalProject } from './types'

const STORAGE_KEY = 'wbt_client_token'

function readStored(): string {
  const now = localStorage.getItem(STORAGE_KEY)
  if (now) return now
  const old = sessionStorage.getItem(STORAGE_KEY)
  if (old) {
    localStorage.setItem(STORAGE_KEY, old)
    sessionStorage.removeItem(STORAGE_KEY)
    return old
  }
  return ''
}

interface SessionValue {
  token: string
  project: PortalProject | null
  connection: Connection | null
  ready: boolean
  signIn: (slug: string, email: string, code: string) => Promise<void>
  requestCode: (slug: string, email: string) => Promise<void>
  signInWithCode: (slug: string, email: string, code: string) => Promise<void>
  signOut: () => void
  reload: () => Promise<void>
  call: <T>(method: string, path: string, body?: unknown) => Promise<T>
}

const SessionContext = createContext<SessionValue | null>(null)

export function SessionProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string>(() => readStored())
  const [project, setProject] = useState<PortalProject | null>(null)
  const [connection, setConnection] = useState<Connection | null>(null)
  const [ready, setReady] = useState<boolean>(() => !readStored())

  const signOut = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY)
    sessionStorage.removeItem(STORAGE_KEY)
    setToken('')
    setProject(null)
    setConnection(null)
  }, [])

  const call = useCallback(
    async <T,>(method: string, path: string, body?: unknown): Promise<T> => {
      try {
        return await request<T>(method, path, { token, body })
      } catch (e) {
        if (e instanceof ApiError && e.status === 401) signOut()
        throw e
      }
    },
    [token, signOut],
  )

  const loadWith = useCallback(async (tk: string) => {
    const [p, c] = await Promise.all([
      request<{ project: PortalProject }>('GET', '/portal/project', { token: tk }),
      request<Connection>('GET', '/portal/connection', { token: tk }),
    ])
    setProject(p.project)
    setConnection(c)
  }, [])

  const reload = useCallback(async () => {
    if (token) await loadWith(token)
  }, [token, loadWith])

  const finish = useCallback(
    async (tk: string) => {
      localStorage.setItem(STORAGE_KEY, tk)
      await loadWith(tk)
      setToken(tk)
    },
    [loadWith],
  )

  const signIn = useCallback(
    async (slug: string, email: string, code: string) => {
      const r = await request<{ token: string }>('POST', '/auth/client', { body: { slug, email, code } })
      await finish(r.token)
    },
    [finish],
  )

  const requestCode = useCallback(async (slug: string, email: string) => {
    await request<{ ok: boolean }>('POST', '/auth/client/request-code', { body: { slug, email } })
  }, [])

  const signInWithCode = useCallback(
    async (slug: string, email: string, code: string) => {
      const r = await request<{ token: string }>('POST', '/auth/client/verify', { body: { slug, email, code } })
      await finish(r.token)
    },
    [finish],
  )

  // resume a saved session after a page refresh
  useEffect(() => {
    if (!token || project) {
      setReady(true)
      return
    }
    loadWith(token)
      .catch(() => signOut())
      .finally(() => setReady(true))
  }, [token, project, loadWith, signOut])

  const value = useMemo(
    () => ({ token, project, connection, ready, signIn, requestCode, signInWithCode, signOut, reload, call }),
    [token, project, connection, ready, signIn, requestCode, signInWithCode, signOut, reload, call],
  )
  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>
}

export function useSession(): SessionValue {
  const ctx = useContext(SessionContext)
  if (!ctx) throw new Error('SessionProvider is missing')
  return ctx
}

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { ApiError, request } from './api'
import type { Connection, PortalProject } from './types'

const STORAGE_KEY = 'wbt_client_token'

interface SessionValue {
  token: string
  project: PortalProject | null
  connection: Connection | null
  ready: boolean
  signIn: (slug: string, email: string, code: string) => Promise<void>
  signOut: () => void
  reload: () => Promise<void>
  call: <T>(method: string, path: string, body?: unknown) => Promise<T>
}

const SessionContext = createContext<SessionValue | null>(null)

export function SessionProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string>(() => sessionStorage.getItem(STORAGE_KEY) ?? '')
  const [project, setProject] = useState<PortalProject | null>(null)
  const [connection, setConnection] = useState<Connection | null>(null)
  const [ready, setReady] = useState<boolean>(() => !sessionStorage.getItem(STORAGE_KEY))

  const signOut = useCallback(() => {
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

  const loadWith = useCallback(
    async (tk: string) => {
      const [p, c] = await Promise.all([
        request<{ project: PortalProject }>('GET', '/portal/project', { token: tk }),
        request<Connection>('GET', '/portal/connection', { token: tk }),
      ])
      setProject(p.project)
      setConnection(c)
    },
    [],
  )

  const reload = useCallback(async () => {
    if (token) await loadWith(token)
  }, [token, loadWith])

  const signIn = useCallback(
    async (slug: string, email: string, code: string) => {
      const r = await request<{ token: string }>('POST', '/auth/client', { body: { slug, email, code } })
      sessionStorage.setItem(STORAGE_KEY, r.token)
      await loadWith(r.token)
      setToken(r.token)
    },
    [loadWith],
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
    () => ({ token, project, connection, ready, signIn, signOut, reload, call }),
    [token, project, connection, ready, signIn, signOut, reload, call],
  )
  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>
}

export function useSession(): SessionValue {
  const ctx = useContext(SessionContext)
  if (!ctx) throw new Error('SessionProvider is missing')
  return ctx
}

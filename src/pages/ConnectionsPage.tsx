// ConnectionsPage.tsx (client portal, src/pages)
// v0.1.0 | 12/17/2026 2:39 AM PST -- Connections (needs worker v0.13.0 and the Connections tool switched on for the project). Shows, read-only, which accounts are connected to this business: Google Business Profile, Facebook, Instagram and other social accounts, the payment processor, Google Calendar. Nothing here changes anything; Connect buttons come in a later version.
import { useCallback, useEffect, useState } from 'react'
import { RefreshCw } from 'lucide-react'
import { useSession } from '../lib/session'
import PageHeader from '../components/PageHeader'
import { Badge, Button, Card, Notice, Spinner } from '../components/ui'

interface Item {
  key: string
  label: string
  group: string
  state: 'connected' | 'not_connected' | 'broken' | 'blocked' | 'error'
  detail: string
  hint: string
}
interface Result {
  items: Item[]
  checked_at: number
  linked: boolean
}

const STATE_LABEL: Record<Item['state'], string> = {
  connected: 'Connected',
  not_connected: 'Not connected',
  broken: 'Needs reconnecting',
  blocked: 'Could not check',
  error: 'Could not check',
}

function tone(s: Item['state']): 'green' | 'slate' | 'amber' | 'red' {
  if (s === 'connected') return 'green'
  if (s === 'not_connected') return 'slate'
  if (s === 'blocked') return 'amber'
  if (s === 'broken') return 'amber'
  return 'red'
}

export default function ConnectionsPage() {
  const { call } = useSession()
  const [data, setData] = useState<Result | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      setData(await call<Result>('GET', '/portal/connections'))
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not check the connections')
    } finally {
      setLoading(false)
    }
  }, [call])

  useEffect(() => {
    void load()
  }, [load])

  const groups: string[] = []
  ;(data?.items ?? []).forEach(i => {
    if (groups.indexOf(i.group) < 0) groups.push(i.group)
  })

  return (
    <div>
      <PageHeader title="Connections" description="The accounts linked to your business: reviews, social media, payments and Google. This page only looks. It never changes anything." />
      {error && <Notice tone="error">{error}</Notice>}
      {data && !data.linked && <Notice tone="error">This account is not linked to its business account yet, so nothing can be checked.</Notice>}
      <div className="mb-3">
        <Button variant="secondary" busy={loading} onClick={() => void load()}>
          <RefreshCw size={14} /> Check again
        </Button>
        {data && <span className="ml-3 text-xs text-slate-400">Checked {new Date(data.checked_at * 1000).toLocaleTimeString()}</span>}
      </div>
      {loading && !data && <Spinner label="Checking your connections" />}
      {groups.map(g => (
        <Card key={g} title={g}>
          <div className="divide-y divide-slate-100 rounded-lg border border-slate-200">
            {(data?.items ?? []).filter(i => i.group === g).map(i => (
              <div key={i.key} className="flex flex-wrap items-center gap-3 p-3">
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-semibold text-slate-800">{i.label}</div>
                  {i.detail && <div className="truncate text-xs text-slate-600">{i.detail}</div>}
                  {i.hint && <div className="text-xs text-slate-400">{i.hint}</div>}
                </div>
                <Badge tone={tone(i.state)}>{STATE_LABEL[i.state]}</Badge>
              </div>
            ))}
          </div>
        </Card>
      ))}
    </div>
  )
}

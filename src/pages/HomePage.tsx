import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Mail, Puzzle } from 'lucide-react'
import { useSession } from '../lib/session'
import { Badge, Button, Card, Field, Notice, inputClass } from '../components/ui'

export default function HomePage() {
  const { project, connection, call, reload } = useSession()
  const [pit, setPit] = useState('')
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState<{ tone: 'ok' | 'error'; text: string } | null>(null)

  if (!project) return null

  const replace = async () => {
    setBusy(true)
    setNotice(null)
    try {
      await call('PUT', '/portal/connection/pit', { pit: pit.trim() })
      setPit('')
      await reload()
      setNotice({ tone: 'ok', text: 'Token saved.' })
    } catch (e) {
      setNotice({ tone: 'error', text: e instanceof Error ? e.message : 'Could not save the token' })
    } finally {
      setBusy(false)
    }
  }

  return (
    <div>
      {notice && <Notice tone={notice.tone}>{notice.text}</Notice>}
      <Card title="Your tools">
        {project.modules.length === 0 && <p className="text-sm text-slate-400">No tools are turned on yet.</p>}
        <div className="grid gap-3 sm:grid-cols-2">
          {project.modules.map(id => {
            const label = project.module_labels[id] ?? id
            if (id === 'newsletter') {
              return (
                <Link key={id} to="/newsletter" className="rounded-xl border border-slate-200 p-4 hover:border-indigo-300 hover:bg-indigo-50/40">
                  <div className="mb-1 flex items-center gap-2 text-sm font-bold">
                    <Mail size={16} className="text-indigo-600" /> {label}
                  </div>
                  <Badge tone={connection?.connected ? 'green' : 'amber'}>{connection?.connected ? 'Account connected' : 'Waiting for connection'}</Badge>
                </Link>
              )
            }
            return (
              <div key={id} className="rounded-xl border border-slate-200 p-4">
                <div className="mb-1 flex items-center gap-2 text-sm font-bold">
                  <Puzzle size={16} className="text-slate-400" /> {label}
                </div>
                <p className="text-xs text-slate-400">Coming soon.</p>
              </div>
            )
          })}
        </div>
      </Card>
      {connection?.can_replace && (
        <Card title="Account connection">
          <p className="mb-3 text-sm text-slate-600">
            Status: <b>{connection.connected ? 'connected' : 'not connected'}</b>. You can replace the connection token here. It is stored encrypted and never shown again.
          </p>
          <Field label="New token">
            <input className={inputClass} type="password" autoComplete="off" value={pit} onChange={e => setPit(e.target.value)} />
          </Field>
          <Button onClick={() => void replace()} busy={busy} disabled={pit.trim().length < 10}>
            Save token
          </Button>
        </Card>
      )}
    </div>
  )
}

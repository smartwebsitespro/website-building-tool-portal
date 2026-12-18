// DashboardPage.tsx (client portal, src/pages)
// v0.9.0 | 12/18/2026 1:13 AM PST -- the welcome line shows the client's tagline when they have set one.
// v0.8.1 | 12/17/2026 11:22 PM PST -- the Forms and Leads card shows 'Coming soon' again while that tool is paused (LEADS_ON in labels.ts).
// v0.8.0 | 12/17/2026 10:32 PM PST -- the Forms and Leads tool card opens the Leads page.
// v0.7.0 | 12/17/2026 6:02 PM PST -- tool cards use the new names (Email Manager, Shop Manager, Review Manager); the Email Manager card opens /email; the Connections card opens /settings/connections.
// v0.6.0 | 12/17/2026 2:35 AM PST -- the Connections tool card opens the Connections page.
// v0.5.0 | 12/17/2026 12:59 AM PST -- the tool cards and counts follow the signed-in person's ticks.
// v0.4.0 | 12/17/2026 12:30 AM PST -- the Reviews tool card opens the Reviews page.
// v0.3.0 | 12/16/2026 11:41 PM PST -- the Document library tool card opens the Documents page.
// v0.2.0 | 12/16/2026 9:16 PM PST -- the 'Write a newsletter' button at the top is removed (Newsletter stays in the sidebar and in the tool cards); the Store tool card now opens the Store page.
// v0.1.0 | 12/14/2026 9:50 PM PST -- replaces HomePage.tsx: page header, three status tiles (account, last newsletter, tools), the tool cards and the token card.
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { FolderOpen, Mail, Plug, Puzzle, ShoppingBag, Star, Users } from 'lucide-react'
import { canUse } from '../lib/types'
import { useSession } from '../lib/session'
import PageHeader from '../components/PageHeader'
import { LEADS_ON, toolLabel } from '../lib/labels'
import { Badge, Button, Card, Field, Notice, inputClass } from '../components/ui'

interface SendRow {
  id: string
  status: string
  subject: string
  total: number
  tagged: number
  failed: number
  next_run_at: number
  finished_at: number | null
}

function whenText(sec: number | null) {
  return sec ? new Date(sec * 1000).toLocaleString() : '-'
}

export default function DashboardPage() {
  const { project, connection, call, reload } = useSession()
  const [pit, setPit] = useState('')
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState<{ tone: 'ok' | 'error'; text: string } | null>(null)
  const [sends, setSends] = useState<SendRow[]>([])
  const hasNewsletter = !!project && project.modules.indexOf('newsletter') >= 0 && canUse(project, 'newsletter')

  useEffect(() => {
    if (!hasNewsletter) return
    call<{ sends: SendRow[] }>('GET', '/portal/newsletter/sends')
      .then(r => setSends(r.sends))
      .catch(() => setSends([]))
  }, [hasNewsletter, call])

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

  const last = sends.length > 0 ? sends[0] : null
  const lastText = !last
    ? 'No newsletters yet'
    : last.status === 'done'
      ? 'Sent to ' + last.tagged + ' contacts'
      : last.status === 'sending' || last.status === 'scheduled'
        ? last.tagged + ' of ' + last.total + ' sent, next batch ' + whenText(last.next_run_at)
        : last.status

  return (
    <div>
      <PageHeader
        title="Dashboard"
        description={project.brand && project.brand.tagline ? project.brand.tagline : 'Welcome to ' + project.name + '.'}
      />
      {notice && <Notice tone={notice.tone}>{notice.text}</Notice>}
      <div className="mb-5 grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="mb-2 text-xs font-semibold uppercase text-slate-400">Account</div>
          <Badge tone={connection?.connected ? 'green' : 'amber'}>{connection?.connected ? 'Connected' : 'Waiting for connection'}</Badge>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="mb-2 text-xs font-semibold uppercase text-slate-400">Last newsletter</div>
          <div className="text-sm font-medium text-slate-800">{last ? last.subject : '-'}</div>
          <div className="text-xs text-slate-500">{hasNewsletter ? lastText : 'Not switched on'}</div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="mb-2 text-xs font-semibold uppercase text-slate-400">Tools</div>
          <div className="text-2xl font-bold text-slate-800">{project.modules.filter(id => canUse(project, id)).length}</div>
        </div>
      </div>
      <Card title="Your tools">
        {project.modules.filter(id => canUse(project, id)).length === 0 && <p className="text-sm text-slate-400">No tools are turned on yet.</p>}
        <div className="grid gap-3 sm:grid-cols-2">
          {project.modules.filter(id => canUse(project, id)).map(id => {
            const label = toolLabel(id, project.module_labels[id] ?? id)
            if (id === 'newsletter') {
              return (
                <Link key={id} to="/email" className="rounded-xl border border-slate-200 p-4 hover:border-indigo-300 hover:bg-indigo-50/40">
                  <div className="mb-1 flex items-center gap-2 text-sm font-bold">
                    <Mail size={16} className="text-indigo-600" /> {label}
                  </div>
                  <p className="text-xs text-slate-500">Write an email and send it to one of your lists.</p>
                </Link>
              )
            }
            if (id === 'store') {
              return (
                <Link key={id} to="/store" className="rounded-xl border border-slate-200 p-4 hover:border-indigo-300 hover:bg-indigo-50/40">
                  <div className="mb-1 flex items-center gap-2 text-sm font-bold">
                    <ShoppingBag size={16} className="text-indigo-600" /> {label}
                  </div>
                  <p className="text-xs text-slate-500">Find a product fast, update price and stock, see recent orders.</p>
                </Link>
              )
            }
            if (id === 'documents') {
              return (
                <Link key={id} to="/documents" className="rounded-xl border border-slate-200 p-4 hover:border-indigo-300 hover:bg-indigo-50/40">
                  <div className="mb-1 flex items-center gap-2 text-sm font-bold">
                    <FolderOpen size={16} className="text-indigo-600" /> {label}
                  </div>
                  <p className="text-xs text-slate-500">Upload, find and share your files.</p>
                </Link>
              )
            }
            if (id === 'connections') {
              return (
                <Link key={id} to="/settings/connections" className="rounded-xl border border-slate-200 p-4 hover:border-indigo-300 hover:bg-indigo-50/40">
                  <div className="mb-1 flex items-center gap-2 text-sm font-bold">
                    <Plug size={16} className="text-indigo-600" /> {label}
                  </div>
                  <p className="text-xs text-slate-500">See which reviews, social and payment accounts are linked.</p>
                </Link>
              )
            }
            if (id === 'forms' && LEADS_ON) {
              return (
                <Link key={id} to="/leads" className="rounded-xl border border-slate-200 p-4 hover:border-indigo-300 hover:bg-indigo-50/40">
                  <div className="mb-1 flex items-center gap-2 text-sm font-bold">
                    <Users size={16} className="text-indigo-600" /> {label}
                  </div>
                  <p className="text-xs text-slate-500">See the people who signed up and when.</p>
                </Link>
              )
            }
            if (id === 'reviews') {
              return (
                <Link key={id} to="/reviews" className="rounded-xl border border-slate-200 p-4 hover:border-indigo-300 hover:bg-indigo-50/40">
                  <div className="mb-1 flex items-center gap-2 text-sm font-bold">
                    <Star size={16} className="text-indigo-600" /> {label}
                  </div>
                  <p className="text-xs text-slate-500">Your review link and automatic review requests.</p>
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

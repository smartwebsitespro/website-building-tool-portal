// UsersPage.tsx (client portal, src/pages)
// v0.1.0 | 12/17/2026 12:59 AM PST -- Users (account owner only): add a person by email, choose the tools they may use (tick boxes), make someone an owner, switch someone off, sign them out everywhere, or remove them. People sign in with an emailed 6-digit code. Needs worker v0.11.0.
import { useCallback, useEffect, useState } from 'react'
import { useSession } from '../lib/session'
import PageHeader from '../components/PageHeader'
import { Badge, Button, Card, Field, Notice, Spinner, inputClass } from '../components/ui'

interface PortalUser {
  id: number
  email: string
  name: string
  role: 'owner' | 'employee'
  perms: string[]
  active: boolean
  last_login: number | null
  created_at: number | null
  you: boolean
}
interface UserList {
  users: PortalUser[]
  perm_options: { key: string; label: string }[]
  max_users: number
}

function Ticks({ options, value, onChange }: { options: { key: string; label: string }[]; value: string[]; onChange: (v: string[]) => void }) {
  const toggle = (k: string) => onChange(value.indexOf(k) >= 0 ? value.filter(x => x !== k) : value.concat([k]))
  return (
    <div className="grid gap-2 sm:grid-cols-2">
      {options.map(o => (
        <label key={o.key} className="flex items-center gap-2 text-sm text-slate-700">
          <input type="checkbox" checked={value.indexOf(o.key) >= 0} onChange={() => toggle(o.key)} />
          {o.label}
        </label>
      ))}
    </div>
  )
}

export default function UsersPage() {
  const { call, project } = useSession()
  const [data, setData] = useState<UserList | null>(null)
  const [loading, setLoading] = useState(true)
  const [notice, setNotice] = useState<{ tone: 'ok' | 'error'; text: string } | null>(null)
  const [email, setEmail] = useState('')
  const [name, setName] = useState('')
  const [role, setRole] = useState<'employee' | 'owner'>('employee')
  const [perms, setPerms] = useState<string[]>([])
  const [adding, setAdding] = useState(false)
  const [editId, setEditId] = useState(0)
  const [eName, setEName] = useState('')
  const [eRole, setERole] = useState<'employee' | 'owner'>('employee')
  const [ePerms, setEPerms] = useState<string[]>([])
  const [eActive, setEActive] = useState(true)
  const [busy, setBusy] = useState(false)

  const load = useCallback(async () => {
    try {
      setData(await call<UserList>('GET', '/portal/users'))
    } catch (e) {
      setNotice({ tone: 'error', text: e instanceof Error ? e.message : 'Could not load the users' })
    } finally {
      setLoading(false)
    }
  }, [call])

  useEffect(() => {
    if (project?.role !== 'employee') void load()
    else setLoading(false)
  }, [load, project?.role])

  if (project?.role === 'employee') {
    return (
      <div>
        <PageHeader title="Users" />
        <Notice tone="error">Only the account owner can manage users.</Notice>
      </div>
    )
  }

  const add = async () => {
    setAdding(true)
    setNotice(null)
    try {
      await call('POST', '/portal/users', { email: email.trim(), name: name.trim(), role, perms })
      setEmail('')
      setName('')
      setRole('employee')
      setPerms([])
      await load()
      setNotice({ tone: 'ok', text: 'Added. They can sign in now: on the sign-in page they enter their email and get a code.' })
    } catch (e) {
      setNotice({ tone: 'error', text: e instanceof Error ? e.message : 'Could not add the person' })
    } finally {
      setAdding(false)
    }
  }

  const startEdit = (u: PortalUser) => {
    setEditId(u.id)
    setEName(u.name)
    setERole(u.role)
    setEPerms(u.perms)
    setEActive(u.active)
  }

  const save = async (u: PortalUser) => {
    setBusy(true)
    setNotice(null)
    try {
      const body: Record<string, unknown> = { name: eName.trim(), perms: ePerms }
      if (!u.you) {
        body.role = eRole
        body.active = eActive
      }
      await call('PUT', '/portal/users/' + u.id, body)
      setEditId(0)
      await load()
      setNotice({ tone: 'ok', text: 'Saved.' })
    } catch (e) {
      setNotice({ tone: 'error', text: e instanceof Error ? e.message : 'Could not save' })
    } finally {
      setBusy(false)
    }
  }

  const signOutEverywhere = async (u: PortalUser) => {
    if (!window.confirm('Sign ' + (u.name || u.email) + ' out of every device? They can sign in again with a new code.')) return
    setBusy(true)
    try {
      await call('POST', '/portal/users/' + u.id + '/sign-out')
      setNotice({ tone: 'ok', text: 'Signed out everywhere.' })
    } catch (e) {
      setNotice({ tone: 'error', text: e instanceof Error ? e.message : 'That did not work' })
    } finally {
      setBusy(false)
    }
  }

  const remove = async (u: PortalUser) => {
    if (!window.confirm('Remove ' + (u.name || u.email) + '? They will be signed out right away and will not be able to sign in.')) return
    setBusy(true)
    try {
      await call('DELETE', '/portal/users/' + u.id)
      setEditId(0)
      await load()
      setNotice({ tone: 'ok', text: 'Removed.' })
    } catch (e) {
      setNotice({ tone: 'error', text: e instanceof Error ? e.message : 'Could not remove' })
    } finally {
      setBusy(false)
    }
  }

  const options = data?.perm_options ?? []
  const labelOf = (k: string) => options.find(o => o.key === k)?.label ?? k

  if (loading) return <Spinner label="Loading users" />

  return (
    <div>
      <PageHeader title="Users" description="Add the people who work with you and choose which tools each one can use." />
      {notice && <Notice tone={notice.tone}>{notice.text}</Notice>}

      <Card title="Add a person">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Email">
            <input className={inputClass} type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="name@company.com" />
          </Field>
          <Field label="Name (optional)">
            <input className={inputClass} value={name} maxLength={120} onChange={e => setName(e.target.value)} />
          </Field>
        </div>
        <Field label="Role" hint="Owners can use every tool and manage users. Employees only get the tools you tick.">
          <select className={inputClass + ' max-w-xs'} value={role} onChange={e => setRole(e.target.value === 'owner' ? 'owner' : 'employee')}>
            <option value="employee">Employee</option>
            <option value="owner">Owner</option>
          </select>
        </Field>
        {role === 'employee' && (
          <div className="mb-3">
            <div className="mb-1 text-xs font-semibold text-slate-600">Tools this person can use</div>
            <Ticks options={options} value={perms} onChange={setPerms} />
          </div>
        )}
        <Button busy={adding} disabled={!email.trim()} onClick={() => void add()}>Add person</Button>
        <p className="mt-3 text-xs text-slate-400">They sign in with their email: the sign-in page emails them a 6-digit code, no password needed. Up to {data?.max_users ?? 20} people.</p>
      </Card>

      <Card title={'People (' + (data?.users.length ?? 0) + ')'}>
        <div className="divide-y divide-slate-100 rounded-lg border border-slate-200">
          {(data?.users ?? []).map(u => (
            <div key={u.id} className="p-3">
              <div className="flex flex-wrap items-center gap-3">
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-semibold text-slate-800">{u.name || u.email}</div>
                  {u.name && <div className="truncate text-xs text-slate-500">{u.email}</div>}
                  <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <Badge tone={u.role === 'owner' ? 'blue' : 'slate'}>{u.role === 'owner' ? 'Owner' : 'Employee'}</Badge>
                    {u.you && <Badge tone="green">You</Badge>}
                    {!u.active && <Badge tone="red">Switched off</Badge>}
                    <span>{u.last_login ? 'Last signed in ' + new Date(u.last_login * 1000).toLocaleDateString() : 'Has not signed in yet'}</span>
                  </div>
                  {u.role === 'employee' && <div className="mt-1 text-xs text-slate-500">{u.perms.length ? 'Can use: ' + u.perms.map(labelOf).join(', ') : 'No tools ticked yet'}</div>}
                </div>
                {editId !== u.id && <Button variant="secondary" onClick={() => startEdit(u)}>Edit</Button>}
              </div>
              {editId === u.id && (
                <div className="mt-3 rounded-lg bg-slate-50 p-3">
                  <Field label="Name">
                    <input className={inputClass + ' max-w-sm'} value={eName} maxLength={120} onChange={e => setEName(e.target.value)} />
                  </Field>
                  {!u.you && (
                    <Field label="Role">
                      <select className={inputClass + ' max-w-xs'} value={eRole} onChange={e => setERole(e.target.value === 'owner' ? 'owner' : 'employee')}>
                        <option value="employee">Employee</option>
                        <option value="owner">Owner</option>
                      </select>
                    </Field>
                  )}
                  {eRole === 'employee' && (
                    <div className="mb-3">
                      <div className="mb-1 text-xs font-semibold text-slate-600">Tools this person can use</div>
                      <Ticks options={options} value={ePerms} onChange={setEPerms} />
                    </div>
                  )}
                  {!u.you && (
                    <label className="mb-3 flex items-center gap-2 text-sm text-slate-700">
                      <input type="checkbox" checked={eActive} onChange={e => setEActive(e.target.checked)} /> Can sign in
                    </label>
                  )}
                  <div className="flex flex-wrap items-center gap-2">
                    <Button busy={busy} onClick={() => void save(u)}>Save</Button>
                    <Button variant="secondary" disabled={busy} onClick={() => setEditId(0)}>Cancel</Button>
                    {!u.you && <Button variant="secondary" disabled={busy} onClick={() => void signOutEverywhere(u)}>Sign out everywhere</Button>}
                    {!u.you && <Button variant="danger" disabled={busy} onClick={() => void remove(u)}>Remove</Button>}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      </Card>
    </div>
  )
}

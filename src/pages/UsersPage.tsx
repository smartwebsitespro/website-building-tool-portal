// UsersPage.tsx (client portal, src/pages)
// v0.2.0 | 12/17/2026 1:38 AM PST -- three roles (Owner, Admin, Employee), no invite step: adding a person creates their contact in the customer account at once and they can sign in with an emailed code straight away. Owners manage everyone; admins manage employees only. Optional phone number per person (for text-message codes later). Needs worker v0.12.0.
// v0.1.0 | 12/17/2026 12:59 AM PST -- Users page for owners: add a person, tick the tools, switch off, sign out everywhere, remove.
import { useCallback, useEffect, useState } from 'react'
import { useSession } from '../lib/session'
import PageHeader from '../components/PageHeader'
import { Badge, Button, Card, Field, Notice, Spinner, inputClass } from '../components/ui'

type Role = 'owner' | 'admin' | 'employee'

interface PortalUser {
  id: number
  email: string
  name: string
  phone: string
  role: Role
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

const ROLE_LABEL: Record<Role, string> = { owner: 'Owner', admin: 'Admin', employee: 'Employee' }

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

function RoleSelect({ value, onChange, canGrant }: { value: Role; onChange: (r: Role) => void; canGrant: boolean }) {
  return (
    <select className={inputClass + ' max-w-xs'} value={value} onChange={e => onChange(e.target.value === 'owner' ? 'owner' : e.target.value === 'admin' ? 'admin' : 'employee')}>
      <option value="employee">Employee (only the tools you tick)</option>
      {canGrant && <option value="admin">Admin (every tool, manages employees)</option>}
      {canGrant && <option value="owner">Owner (everything, manages everyone)</option>}
    </select>
  )
}

export default function UsersPage() {
  const { call, project } = useSession()
  const viewer: Role = project?.role === 'admin' ? 'admin' : project?.role === 'employee' ? 'employee' : 'owner'
  const [data, setData] = useState<UserList | null>(null)
  const [loading, setLoading] = useState(true)
  const [notice, setNotice] = useState<{ tone: 'ok' | 'error'; text: string } | null>(null)
  const [email, setEmail] = useState('')
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [role, setRole] = useState<Role>('employee')
  const [perms, setPerms] = useState<string[]>([])
  const [adding, setAdding] = useState(false)
  const [editId, setEditId] = useState(0)
  const [eName, setEName] = useState('')
  const [ePhone, setEPhone] = useState('')
  const [eRole, setERole] = useState<Role>('employee')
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
    if (viewer !== 'employee') void load()
    else setLoading(false)
  }, [load, viewer])

  if (viewer === 'employee') {
    return (
      <div>
        <PageHeader title="Users" />
        <Notice tone="error">Only owners and admins can manage users.</Notice>
      </div>
    )
  }

  const canGrant = viewer === 'owner'

  const add = async () => {
    setAdding(true)
    setNotice(null)
    try {
      const r = await call<{ contact: string | null; contact_error: string | null }>('POST', '/portal/users', { email: email.trim(), name: name.trim(), phone: phone.trim(), role, perms })
      setEmail('')
      setName('')
      setPhone('')
      setRole('employee')
      setPerms([])
      await load()
      if (r.contact_error) setNotice({ tone: 'error', text: 'Added, but the contact could not be created in the customer account yet: ' + r.contact_error + '. It will be created the first time they ask for a code.' })
      else setNotice({ tone: 'ok', text: 'Added. Their contact is created and they can sign in now: on the sign-in page they enter their email and get a code.' })
    } catch (e) {
      setNotice({ tone: 'error', text: e instanceof Error ? e.message : 'Could not add the person' })
    } finally {
      setAdding(false)
    }
  }

  const startEdit = (u: PortalUser) => {
    setEditId(u.id)
    setEName(u.name)
    setEPhone(u.phone)
    setERole(u.role)
    setEPerms(u.perms)
    setEActive(u.active)
  }

  const save = async (u: PortalUser) => {
    setBusy(true)
    setNotice(null)
    try {
      const body: Record<string, unknown> = { name: eName.trim(), phone: ePhone.trim() }
      if (!u.you) {
        body.role = eRole
        body.active = eActive
        if (eRole === 'employee') body.perms = ePerms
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
  const canEdit = (u: PortalUser) => viewer === 'owner' || u.role === 'employee' || u.you

  if (loading) return <Spinner label="Loading users" />

  return (
    <div>
      <PageHeader title="Users" description="Add the people who work with you and choose what each one can do." />
      {notice && <Notice tone={notice.tone}>{notice.text}</Notice>}

      <Card title="Add a person">
        <div className="grid gap-3 sm:grid-cols-3">
          <Field label="Email">
            <input className={inputClass} type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="name@company.com" />
          </Field>
          <Field label="Name">
            <input className={inputClass} value={name} maxLength={120} onChange={e => setName(e.target.value)} />
          </Field>
          <Field label="Mobile phone (optional)" hint="For text-message codes">
            <input className={inputClass} type="tel" value={phone} maxLength={20} onChange={e => setPhone(e.target.value)} placeholder="+1 555 123 4567" />
          </Field>
        </div>
        <Field label="Role">
          <RoleSelect value={role} onChange={setRole} canGrant={canGrant} />
        </Field>
        {role === 'employee' && (
          <div className="mb-3">
            <div className="mb-1 text-xs font-semibold text-slate-600">Tools this person can use</div>
            <Ticks options={options} value={perms} onChange={setPerms} />
          </div>
        )}
        <Button busy={adding} disabled={!email.trim()} onClick={() => void add()}>Add person</Button>
        <p className="mt-3 text-xs text-slate-400">There is nothing for them to accept. They go to the sign-in page, enter their email, and a 6-digit code is sent to them. Up to {data?.max_users ?? 20} people.</p>
      </Card>

      <Card title={'People (' + (data?.users.length ?? 0) + ')'}>
        <div className="divide-y divide-slate-100 rounded-lg border border-slate-200">
          {(data?.users ?? []).map(u => (
            <div key={u.id} className="p-3">
              <div className="flex flex-wrap items-center gap-3">
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-semibold text-slate-800">{u.name || u.email}</div>
                  {u.name && <div className="truncate text-xs text-slate-500">{u.email}{u.phone ? ' | ' + u.phone : ''}</div>}
                  {!u.name && u.phone && <div className="truncate text-xs text-slate-500">{u.phone}</div>}
                  <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <Badge tone={u.role === 'owner' ? 'blue' : u.role === 'admin' ? 'green' : 'slate'}>{ROLE_LABEL[u.role]}</Badge>
                    {u.you && <Badge tone="amber">You</Badge>}
                    {!u.active && <Badge tone="red">Switched off</Badge>}
                    <span>{u.last_login ? 'Last signed in ' + new Date(u.last_login * 1000).toLocaleDateString() : 'Has not signed in yet'}</span>
                  </div>
                  {u.role === 'employee' && <div className="mt-1 text-xs text-slate-500">{u.perms.length ? 'Can use: ' + u.perms.map(labelOf).join(', ') : 'No tools ticked yet'}</div>}
                </div>
                {editId !== u.id && canEdit(u) && <Button variant="secondary" onClick={() => startEdit(u)}>Edit</Button>}
              </div>
              {editId === u.id && (
                <div className="mt-3 rounded-lg bg-slate-50 p-3">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Field label="Name">
                      <input className={inputClass} value={eName} maxLength={120} onChange={e => setEName(e.target.value)} />
                    </Field>
                    <Field label="Mobile phone">
                      <input className={inputClass} type="tel" value={ePhone} maxLength={20} onChange={e => setEPhone(e.target.value)} />
                    </Field>
                  </div>
                  {!u.you && (
                    <Field label="Role">
                      <RoleSelect value={eRole} onChange={setERole} canGrant={canGrant} />
                    </Field>
                  )}
                  {!u.you && eRole === 'employee' && (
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

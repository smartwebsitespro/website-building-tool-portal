// LeadsPage.tsx (client portal, src/pages)
// v0.1.0 | 12/17/2026 10:32 PM PST -- Forms and Leads, first part (needs worker v0.14.0 and the Forms and leads tool switched on). A list of the shop's customer accounts: name, email, phone, source, when they signed up (Pacific Time), orders and total spent. Search, sortable columns (Name and Joined sort everyone in the store; the other columns sort the people on the page), page numbers, 10 to 100 rows per page.
import { useEffect, useState } from 'react'
import { useSession } from '../lib/session'
import PageHeader from '../components/PageHeader'
import { Badge, Card, Notice, Spinner, inputClass } from '../components/ui'
import { Pager, SortTh } from '../components/tableTools'
import type { SortDir } from '../components/tableTools'

interface Lead {
  id: number
  name: string
  email: string
  phone: string
  source: string
  date: string
  orders: number
  spent: number
}
interface LeadList {
  leads: Lead[]
  total: number | null
  total_pages: number | null
  error: string | null
}
type Key = 'name' | 'email' | 'phone' | 'source' | 'date' | 'orders' | 'spent'

const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })

export default function LeadsPage() {
  const { call } = useSession()
  const [typed, setTyped] = useState('')
  const [q, setQ] = useState('')
  const [page, setPage] = useState(1)
  const [per, setPer] = useState(25)
  const [sort, setSort] = useState<{ key: Key; dir: SortDir }>({ key: 'date', dir: 'desc' })
  const [data, setData] = useState<LeadList | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    const t = setTimeout(() => {
      setQ(typed.trim())
      setPage(1)
    }, 350)
    return () => clearTimeout(t)
  }, [typed])

  const serverSort = sort.key === 'name' || sort.key === 'date'
  const fetchKey = serverSort ? sort.key : 'date'
  const fetchDir: SortDir = serverSort ? sort.dir : 'desc'

  useEffect(() => {
    let stop = false
    setBusy(true)
    setError('')
    call<LeadList>('GET', `/portal/leads?page=${page}&per_page=${per}&orderby=${fetchKey}&order=${fetchDir}` + (q ? '&q=' + encodeURIComponent(q) : ''))
      .then(r => {
        if (!stop) setData(r)
      })
      .catch(e => {
        if (!stop) setError(e instanceof Error ? e.message : 'Could not load the leads')
      })
      .finally(() => {
        if (!stop) setBusy(false)
      })
    return () => {
      stop = true
    }
  }, [call, page, per, q, fetchKey, fetchDir])

  const sortBy = (key: Key, first: SortDir) => {
    setSort(s => (s.key === key ? { key, dir: s.dir === 'asc' ? 'desc' : 'asc' } : { key, dir: first }))
    setPage(1)
  }
  const rows = !data ? [] : serverSort ? data.leads : data.leads.slice().sort((a, b) => {
    const d = sort.dir === 'asc' ? 1 : -1
    if (sort.key === 'orders' || sort.key === 'spent') return d * (a[sort.key] - b[sort.key])
    const f = sort.key as 'email' | 'phone' | 'source'
    return d * a[f].localeCompare(b[f])
  })
  const th = (label: string, key: Key, first: SortDir, right?: boolean, last?: boolean) => (
    <SortTh label={label} right={right} last={last} active={sort.key === key} dir={sort.dir} onClick={() => sortBy(key, first)} />
  )
  const when = (iso: string) =>
    iso ? new Date(iso).toLocaleString('en-US', { timeZone: 'America/Los_Angeles', month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit', timeZoneName: 'short' }) : '-'

  return (
    <div>
      <PageHeader title="Forms and Leads" description="People who created an account in your shop. Newest first." />
      {error && <Notice tone="error">{error}</Notice>}
      {data && data.error && <Notice tone="error">{data.error}</Notice>}
      <Card
        title={`Leads${data && data.total !== null ? ' (' + data.total.toLocaleString() + (q ? ' match' : '') + ')' : ''}`}
        actions={<input className={inputClass} placeholder="Search name or email" value={typed} onChange={e => setTyped(e.target.value)} />}
      >
        {busy && !data && <Spinner label="Loading leads" />}
        {data && rows.length === 0 && !busy && <p className="text-sm text-slate-400">{q ? 'No one matches that search.' : 'No shop accounts found yet.'}</p>}
        {data && rows.length > 0 && (
          <div className={busy ? 'opacity-60' : ''}>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="text-xs text-slate-500">
                  <tr>
                    {th('Name', 'name', 'asc')}
                    {th('Email', 'email', 'asc')}
                    {th('Phone', 'phone', 'asc')}
                    {th('Source', 'source', 'asc')}
                    {th('Joined (PT)', 'date', 'desc')}
                    {th('Orders', 'orders', 'desc', true)}
                    {th('Total Spent', 'spent', 'desc', true, true)}
                  </tr>
                </thead>
                <tbody>
                  {rows.map(l => (
                    <tr key={l.id} className="border-t border-slate-100">
                      <td className="py-2 pr-3 font-medium text-slate-800">{l.name}</td>
                      <td className="py-2 pr-3">{l.email ? <a href={'mailto:' + l.email} className="text-indigo-600 hover:underline">{l.email}</a> : '-'}</td>
                      <td className="py-2 pr-3 whitespace-nowrap">{l.phone || '-'}</td>
                      <td className="py-2 pr-3"><Badge tone="blue">{l.source}</Badge></td>
                      <td className="py-2 pr-3 whitespace-nowrap text-slate-500">{when(l.date)}</td>
                      <td className="py-2 pr-3 text-right">{l.orders}</td>
                      <td className="py-2 text-right">{money.format(l.spent)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {!serverSort && <p className="mt-2 text-xs text-slate-400">This column sorts the people on this page. Name and Joined sort everyone in the shop.</p>}
            <Pager page={page} totalPages={data.total_pages} total={data.total} perPage={per} count={data.leads.length} onPage={setPage} onPerPage={n => { setPer(n); setPage(1) }} />
            <p className="mt-3 text-xs text-slate-400">Shows shop accounts only. Guests who checked out without making an account are not in this list.</p>
          </div>
        )}
      </Card>
    </div>
  )
}

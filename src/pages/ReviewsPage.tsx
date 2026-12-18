// ReviewsPage.tsx (client portal, src/pages)
// v0.1.0 | 12/17/2026 12:30 AM PST -- Reviews (needs worker v0.10.0 and the Reviews tool switched on for the project). Shows the Facebook review link (open, copy, edit), how the automatic review requests work (first one after 7 days, then 2 and 2 days later, then it stops), counts from the customer account (asked, reminded, final request, left a review, review rate), and the newest customers who were asked, with a Mark as reviewed button that stops their reminders. The requests themselves are sent by a workflow in the customer account.
import { useCallback, useEffect, useState } from 'react'
import { Copy, ExternalLink, Pencil } from 'lucide-react'
import { useSession } from '../lib/session'
import PageHeader from '../components/PageHeader'
import { Badge, Button, Card, Notice, Spinner, inputClass } from '../components/ui'

interface Summary {
  link: string
  plan: { n: number; day: number }[]
  counts: { r1: number; r2: number; r3: number; left: number } | null
  counts_error: string | null
  can_mark: boolean
}
interface Customer {
  id: string
  name: string
  email: string
  step: number
  reviewed: boolean
}
interface CustomerList {
  customers: Customer[]
  total: number
  error: string | null
}

const num = new Intl.NumberFormat()

function Stat({ title, value, hint }: { title: string; value: string; hint?: string }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4">
      <div className="text-xs font-semibold uppercase text-slate-500">{title}</div>
      <div className="mt-1 text-2xl font-bold text-slate-900">{value}</div>
      {hint && <div className="mt-0.5 text-xs text-slate-400">{hint}</div>}
    </div>
  )
}

export default function ReviewsPage() {
  const { call } = useSession()
  const [sum, setSum] = useState<Summary | null>(null)
  const [list, setList] = useState<CustomerList | null>(null)
  const [q, setQ] = useState('')
  const [loading, setLoading] = useState(true)
  const [notice, setNotice] = useState<{ tone: 'ok' | 'error'; text: string } | null>(null)
  const [editing, setEditing] = useState(false)
  const [linkText, setLinkText] = useState('')
  const [saving, setSaving] = useState(false)
  const [rowBusy, setRowBusy] = useState('')

  const loadSummary = useCallback(async () => {
    try {
      setSum(await call<Summary>('GET', '/portal/reviews'))
    } catch (e) {
      setNotice({ tone: 'error', text: e instanceof Error ? e.message : 'Could not load the reviews page' })
    } finally {
      setLoading(false)
    }
  }, [call])

  const loadList = useCallback(async () => {
    try {
      setList(await call<CustomerList>('GET', '/portal/reviews/customers?q=' + encodeURIComponent(q.trim())))
    } catch (e) {
      setList({ customers: [], total: 0, error: e instanceof Error ? e.message : 'Could not load the customers' })
    }
  }, [call, q])

  useEffect(() => {
    void loadSummary()
  }, [loadSummary])

  useEffect(() => {
    const t = window.setTimeout(() => void loadList(), q ? 300 : 0)
    return () => window.clearTimeout(t)
  }, [loadList, q])

  const saveLink = async () => {
    setSaving(true)
    setNotice(null)
    try {
      await call('PUT', '/portal/reviews/link', { url: linkText.trim() })
      setEditing(false)
      await loadSummary()
      setNotice({ tone: 'ok', text: linkText.trim() ? 'Review link saved.' : 'Review link removed.' })
    } catch (e) {
      setNotice({ tone: 'error', text: e instanceof Error ? e.message : 'Could not save the link' })
    } finally {
      setSaving(false)
    }
  }

  const copyLink = async () => {
    if (!sum?.link) return
    try {
      await navigator.clipboard.writeText(sum.link)
      setNotice({ tone: 'ok', text: 'Link copied.' })
    } catch {
      window.prompt('Copy this link', sum.link)
    }
  }

  const mark = async (c: Customer, reviewed: boolean) => {
    if (reviewed && !window.confirm('Mark ' + c.name + ' as having left a review? They will not get any more review requests.')) return
    setRowBusy(c.id)
    try {
      await call('POST', '/portal/reviews/mark', { contact_id: c.id, reviewed })
      await Promise.all([loadList(), loadSummary()])
    } catch (e) {
      setNotice({ tone: 'error', text: e instanceof Error ? e.message : 'That did not save' })
    } finally {
      setRowBusy('')
    }
  }

  const rate = sum?.counts && sum.counts.r1 > 0 ? Math.round((sum.counts.left / sum.counts.r1) * 100) + '%' : '-'
  const status = (c: Customer) => {
    if (c.reviewed) return <Badge tone="green">Left a review</Badge>
    if (c.step === 3) return <Badge tone="slate">Final request sent</Badge>
    if (c.step === 2) return <Badge tone="blue">Reminder sent</Badge>
    return <Badge tone="blue">Asked once</Badge>
  }

  if (loading) return <Spinner label="Loading reviews" />

  return (
    <div>
      <PageHeader title="Review Manager" description="Customers are asked for a Facebook review automatically after they buy." />
      {notice && <Notice tone={notice.tone}>{notice.text}</Notice>}

      <Card title="Your Facebook review link">
        {editing ? (
          <div>
            <input className={inputClass} value={linkText} maxLength={300} placeholder="https://www.facebook.com/yourpage/reviews" onChange={e => setLinkText(e.target.value)} />
            <p className="mt-1 text-xs text-slate-500">On Facebook, open your Page, choose Reviews, and copy the address from the top of your browser.</p>
            <div className="mt-3 flex gap-2">
              <Button busy={saving} onClick={() => void saveLink()}>Save</Button>
              <Button variant="secondary" disabled={saving} onClick={() => setEditing(false)}>Cancel</Button>
            </div>
          </div>
        ) : sum?.link ? (
          <div className="flex flex-wrap items-center gap-3">
            <span className="min-w-0 flex-1 truncate text-sm text-slate-700">{sum.link}</span>
            <a href={sum.link} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-sm font-medium text-indigo-600 hover:underline"><ExternalLink size={14} /> Open</a>
            <button className="inline-flex items-center gap-1 text-sm font-medium text-indigo-600 hover:underline" onClick={() => void copyLink()}><Copy size={14} /> Copy</button>
            <button className="inline-flex items-center gap-1 text-sm font-medium text-slate-600 hover:underline" onClick={() => { setLinkText(sum.link); setEditing(true) }}><Pencil size={14} /> Edit</button>
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-sm text-slate-500">No link saved yet.</span>
            <Button onClick={() => { setLinkText(''); setEditing(true) }}>Add your Facebook review link</Button>
          </div>
        )}
        <p className="mt-3 text-xs text-slate-400">You can also use this link anywhere else, for example on packing slips, your website or in a post.</p>
      </Card>

      <Card title="How review requests work">
        <ol className="space-y-2 text-sm text-slate-700">
          <li><b>1.</b> A customer buys from your store and is added automatically.</li>
          {(sum?.plan ?? []).map(s => (
            <li key={s.n}>
              <b>{s.n + 1}.</b> {s.n === 1 ? 'Day ' + s.day + ': the first review request is emailed.' : s.n === 2 ? 'Day ' + s.day + ': a reminder is emailed if they have not reviewed.' : 'Day ' + s.day + ': one last reminder, then it stops.'}
            </li>
          ))}
        </ol>
        <p className="mt-3 text-xs text-slate-500">If a customer leaves a review, their requests stop. Facebook does not tell us who reviewed, so when someone tells you they did, find them below and press Mark as reviewed.</p>
      </Card>

      {sum?.counts_error && <Notice tone="error">Numbers: {sum.counts_error}</Notice>}
      {sum?.counts && (
        <div className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <Stat title="Asked" value={num.format(sum.counts.r1)} hint="first request sent" />
          <Stat title="Reminded" value={num.format(sum.counts.r2)} hint="second request sent" />
          <Stat title="Final request" value={num.format(sum.counts.r3)} hint="third request sent" />
          <Stat title="Left a review" value={num.format(sum.counts.left)} />
          <Stat title="Review rate" value={rate} hint="reviews / asked" />
        </div>
      )}

      <Card title="Customers who were asked">
        <input className={inputClass + ' mb-3 max-w-xs'} placeholder="Search by name or email..." value={q} onChange={e => setQ(e.target.value)} />
        {list?.error && <Notice tone="error">{list.error}</Notice>}
        {list && !list.error && list.customers.length === 0 && <p className="text-sm text-slate-400">{q ? 'No customers match.' : 'No review requests have been sent yet. The first ones go out 7 days after a sale.'}</p>}
        {list && list.customers.length > 0 && (
          <>
            <div className="divide-y divide-slate-100 rounded-lg border border-slate-200">
              {list.customers.map(c => (
                <div key={c.id} className="flex flex-wrap items-center gap-3 p-3">
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-semibold text-slate-800">{c.name}</div>
                    {c.email && c.email !== c.name && <div className="truncate text-xs text-slate-500">{c.email}</div>}
                  </div>
                  {status(c)}
                  {c.reviewed ? (
                    <Button variant="secondary" disabled={!sum?.can_mark} busy={rowBusy === c.id} onClick={() => void mark(c, false)}>Undo</Button>
                  ) : (
                    <Button variant="secondary" disabled={!sum?.can_mark} busy={rowBusy === c.id} onClick={() => void mark(c, true)}>Mark as reviewed</Button>
                  )}
                </div>
              ))}
            </div>
            <p className="mt-2 text-xs text-slate-400">Showing the newest {list.customers.length} of {num.format(list.total)}. Search to find anyone else.</p>
          </>
        )}
      </Card>
    </div>
  )
}

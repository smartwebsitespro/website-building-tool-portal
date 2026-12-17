// ReportsPage.tsx (client portal, src/pages)
// v0.3.0 | 12/17/2026 12:05 AM PST -- Website traffic tab is calmer: it opens on real visitors only (admin pages and your own site's links are left out, needs worker v0.9.1); 'See all traffic' shows everything Cloudflare saw (requests, bots), 'See threats' shows what Cloudflare blocked (total, per day, where from, what blocked it). The big blocked-threats number is no longer on the main view.
// v0.2.0 | 12/16/2026 9:53 PM PST -- Website traffic tab is live (needs worker v0.8.3 and the Cloudflare details saved in the admin card): real visitors (Web Analytics, when set up) with top pages, referrers and countries, and all traffic including bots (requests, page views, daily visitors, blocked threats, countries). Up to 90 days at a time. The period box now shows on every tab.
// v0.1.0 | 12/16/2026 9:48 PM PST -- Reports and analytics (needs worker v0.8.2, shown with the Store tool). Tabs: Sales (per day, week, month or year, with a bar chart and totals), Products and Categories (top 50 by items sold), and Traffic (placeholder until the traffic source is chosen). Quick date ranges or a custom range, CSV download on every table.
import { useEffect, useRef, useState } from 'react'
import { Download } from 'lucide-react'
import { useSession } from '../lib/session'
import PageHeader from '../components/PageHeader'
import { Badge, Button, Card, Notice, Spinner, inputClass } from '../components/ui'

type Tab = 'sales' | 'products' | 'categories' | 'traffic'
type Interval = 'day' | 'week' | 'month' | 'year'

interface Row {
  key: string
  orders: number
  items: number
  total: number
  net: number
}
interface SalesData {
  source: string
  truncated?: boolean
  totals: { orders: number; items: number; total: number; net: number; avg: number }
  intervals: Row[]
}
interface RankRow {
  id: number
  name: string
  sku?: string
  items: number
  net: number
  orders: number | null
}
interface TrafficDay {
  date: string
  requests?: number
  pageViews: number
  uniques?: number
  threats?: number
  visits?: number
}
interface Named {
  name: string
  count: number
}
interface TrafficData {
  zone: { days: TrafficDay[]; totals: { requests: number; pageViews: number; uniques: number; threats: number }; countries: Named[] } | null
  zone_error: string | null
  people: { days: TrafficDay[]; totals: { pageViews: number; visits: number }; pages: Named[]; referrers: Named[]; countries: Named[]; admin_filtered?: boolean } | null
  people_error: string | null
  people_configured: boolean
}
interface ThreatData {
  total: number
  days: { date: string; threats: number }[]
  countries: Named[]
  reasons: Named[]
}
interface RankData {
  source: string
  truncated?: boolean
  rows: RankRow[]
}

const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })
const num = new Intl.NumberFormat('en-US')
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

function iso(d: Date): string {
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${m}-${day}`
}
function addDays(d: Date, n: number): Date {
  const x = new Date(d)
  x.setDate(x.getDate() + n)
  return x
}

const PRESETS: { id: string; label: string; interval: Interval; range: () => [string, string] }[] = [
  { id: 'last7', label: 'Last 7 days', interval: 'day', range: () => [iso(addDays(new Date(), -6)), iso(new Date())] },
  { id: 'last30', label: 'Last 30 days', interval: 'day', range: () => [iso(addDays(new Date(), -29)), iso(new Date())] },
  { id: 'thismonth', label: 'This month', interval: 'day', range: () => { const n = new Date(); return [iso(new Date(n.getFullYear(), n.getMonth(), 1)), iso(n)] } },
  { id: 'lastmonth', label: 'Last month', interval: 'day', range: () => { const n = new Date(); return [iso(new Date(n.getFullYear(), n.getMonth() - 1, 1)), iso(new Date(n.getFullYear(), n.getMonth(), 0))] } },
  { id: 'last12', label: 'Last 12 months', interval: 'month', range: () => [iso(addDays(new Date(), -364)), iso(new Date())] },
  { id: 'thisyear', label: 'This year', interval: 'month', range: () => [iso(new Date(new Date().getFullYear(), 0, 1)), iso(new Date())] },
]

function label(key: string, interval: Interval): string {
  if (interval === 'year') return key
  if (interval === 'month') {
    const [y, m] = key.split('-')
    return `${MONTHS[Number(m) - 1] ?? m} ${y}`
  }
  const [y, m, d] = key.split('-')
  const base = `${MONTHS[Number(m) - 1] ?? m} ${Number(d)}`
  return interval === 'week' ? 'Week of ' + base + ', ' + y : base + ', ' + y
}

function download(name: string, rows: (string | number)[][]) {
  const csv = rows.map(r => r.map(c => '"' + String(c).replace(/"/g, '""') + '"').join(',')).join('\n')
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }))
  const a = document.createElement('a')
  a.href = url
  a.download = name
  a.click()
  URL.revokeObjectURL(url)
}

function Bars({ items, color }: { items: { key: string; value: number; title: string }[]; color: string }) {
  const m = Math.max(1, ...items.map(i => i.value))
  return (
    <div className="flex h-36 items-end gap-px">
      {items.map(i => (
        <div key={i.key} className="flex h-full min-w-px flex-1 items-end" title={i.title}>
          <div className={'w-full rounded-t ' + color} style={{ height: Math.max(i.value > 0 ? 2 : 0, (i.value / m) * 100) + '%' }} />
        </div>
      ))}
    </div>
  )
}

function TopList({ title, rows }: { title: string; rows: Named[] }) {
  const m = Math.max(1, ...rows.map(r => r.count))
  return (
    <Card title={title}>
      {rows.length === 0 ? (
        <p className="text-sm text-slate-400">No data in this period.</p>
      ) : (
        <div className="space-y-2">
          {rows.map(r => (
            <div key={r.name}>
              <div className="flex justify-between text-sm"><span className="truncate pr-2">{r.name}</span><span className="text-slate-500">{num.format(r.count)}</span></div>
              <div className="h-1.5 rounded bg-slate-100"><div className="h-1.5 rounded bg-indigo-500" style={{ width: (r.count / m) * 100 + '%' }} /></div>
            </div>
          ))}
        </div>
      )}
    </Card>
  )
}

function Kpi({ title, value }: { title: string; value: string }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4">
      <div className="mb-1 text-xs font-semibold uppercase text-slate-400">{title}</div>
      <div className="text-xl font-bold text-slate-800">{value}</div>
    </div>
  )
}

export default function ReportsPage() {
  const { call } = useSession()
  const [tab, setTab] = useState<Tab>('sales')
  const [preset, setPreset] = useState('last30')
  const initial = PRESETS[1].range()
  const [from, setFrom] = useState(initial[0])
  const [to, setTo] = useState(initial[1])
  const [interval, setIntervalValue] = useState<Interval>('day')
  const [sales, setSales] = useState<SalesData | null>(null)
  const [rank, setRank] = useState<RankData | null>(null)
  const [traffic, setTraffic] = useState<TrafficData | null>(null)
  const [showAll, setShowAll] = useState(false)
  const [showThreats, setShowThreats] = useState(false)
  const [threats, setThreats] = useState<ThreatData | null>(null)
  const [threatsBusy, setThreatsBusy] = useState(false)
  const [threatsErr, setThreatsErr] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const seq = useRef(0)

  const choosePreset = (id: string) => {
    const p = PRESETS.find(x => x.id === id)
    if (!p) return
    const [f, t] = p.range()
    setPreset(id)
    setFrom(f)
    setTo(t)
    setIntervalValue(p.interval)
  }

  useEffect(() => {
    if (!from || !to || from > to) return
    const mine = ++seq.current
    setError('')
    if (tab === 'traffic') {
      if ((Date.parse(to) - Date.parse(from)) / 86400000 > 89) {
        setTraffic(null)
        setError('Traffic can show at most 90 days at a time. Choose a shorter period.')
        return
      }
      setBusy(true)
      call<TrafficData>('GET', `/portal/store/traffic?from=${from}&to=${to}`)
        .then(r => mine === seq.current && setTraffic(r))
        .catch(e => mine === seq.current && setError(e instanceof Error ? e.message : 'Could not load the traffic'))
        .finally(() => mine === seq.current && setBusy(false))
      return
    }
    setBusy(true)
    const qs = `?from=${from}&to=${to}&interval=${interval}`
    if (tab === 'sales') {
      call<SalesData>('GET', '/portal/store/reports/sales' + qs)
        .then(r => mine === seq.current && setSales(r))
        .catch(e => mine === seq.current && setError(e instanceof Error ? e.message : 'Could not load the report'))
        .finally(() => mine === seq.current && setBusy(false))
    } else {
      call<RankData>('GET', '/portal/store/reports/' + tab + qs)
        .then(r => mine === seq.current && setRank(r))
        .catch(e => mine === seq.current && setError(e instanceof Error ? e.message : 'Could not load the report'))
        .finally(() => mine === seq.current && setBusy(false))
    }
  }, [tab, from, to, interval, call])

  useEffect(() => {
    if (tab !== 'traffic' || !showThreats || !from || !to || from > to) return
    if ((Date.parse(to) - Date.parse(from)) / 86400000 > 89) return
    let stop = false
    setThreatsBusy(true)
    setThreatsErr('')
    call<{ threats: ThreatData | null; error: string | null }>('GET', `/portal/store/traffic/threats?from=${from}&to=${to}`)
      .then(r => {
        if (stop) return
        setThreats(r.threats)
        setThreatsErr(r.error ?? '')
      })
      .catch(e => {
        if (!stop) setThreatsErr(e instanceof Error ? e.message : 'Could not load the blocked traffic')
      })
      .finally(() => {
        if (!stop) setThreatsBusy(false)
      })
    return () => {
      stop = true
    }
  }, [tab, showThreats, from, to, call])

  const tabClass = (on: boolean) => `rounded-lg px-4 py-2 text-sm font-medium ${on ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}`
  const sourceBadge = (d: { source: string; truncated?: boolean } | null) =>
    d ? (
      <div className="mb-4 flex flex-wrap items-center gap-2 text-xs text-slate-500">
        <Badge tone={d.source === 'store analytics' ? 'green' : 'amber'}>{d.source === 'store analytics' ? "From the store's analytics" : 'Estimated from orders'}</Badge>
        {d.truncated && <span className="text-amber-700">Only the first 2,000 orders of this period were counted. Choose a shorter period for exact numbers.</span>}
        <span>Paid orders only (processing and completed).</span>
      </div>
    ) : null

  const max = sales ? Math.max(1, ...sales.intervals.map(r => r.total)) : 1
  const rankMax = rank ? Math.max(1, ...rank.rows.map(r => r.items)) : 1

  return (
    <div>
      <PageHeader title="Reports" description="Sales, products, categories and website traffic." />
      <div className="mb-4 flex flex-wrap gap-2">
        <button className={tabClass(tab === 'sales')} onClick={() => setTab('sales')}>Sales</button>
        <button className={tabClass(tab === 'products')} onClick={() => setTab('products')}>By product</button>
        <button className={tabClass(tab === 'categories')} onClick={() => setTab('categories')}>By category</button>
        <button className={tabClass(tab === 'traffic')} onClick={() => setTab('traffic')}>Website traffic</button>
      </div>

      {(
        <Card>
          <div className="flex flex-wrap items-end gap-3">
            <div>
              <div className="mb-1 text-xs font-semibold text-slate-600">Period</div>
              <select className={inputClass} value={preset} onChange={e => choosePreset(e.target.value)}>
                {PRESETS.map(p => <option key={p.id} value={p.id}>{p.label}</option>)}
                <option value="custom">Custom dates</option>
              </select>
            </div>
            <div>
              <div className="mb-1 text-xs font-semibold text-slate-600">From</div>
              <input className={inputClass} type="date" value={from} onChange={e => { setFrom(e.target.value); setPreset('custom') }} />
            </div>
            <div>
              <div className="mb-1 text-xs font-semibold text-slate-600">To</div>
              <input className={inputClass} type="date" value={to} onChange={e => { setTo(e.target.value); setPreset('custom') }} />
            </div>
            {tab === 'sales' && (
              <div>
                <div className="mb-1 text-xs font-semibold text-slate-600">Group by</div>
                <select className={inputClass} value={interval} onChange={e => setIntervalValue(e.target.value as Interval)}>
                  <option value="day">Day</option>
                  <option value="week">Week</option>
                  <option value="month">Month</option>
                  <option value="year">Year</option>
                </select>
              </div>
            )}
          </div>
          {from > to && <p className="mt-3 text-sm text-red-600">The start date is after the end date.</p>}
        </Card>
      )}

      {error && <Notice tone="error">{error}</Notice>}
      {busy && <Spinner label="Loading the report" />}

      {tab === 'sales' && !busy && sales && (
        <>
          {sourceBadge(sales)}
          <div className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <Kpi title="Total sales" value={money.format(sales.totals.total)} />
            <Kpi title="Net sales" value={money.format(sales.totals.net)} />
            <Kpi title="Orders" value={num.format(sales.totals.orders)} />
            <Kpi title="Items sold" value={num.format(sales.totals.items)} />
            <Kpi title="Average order" value={money.format(sales.totals.avg)} />
          </div>
          <Card title={'Total sales per ' + interval}>
            {sales.intervals.length === 0 ? (
              <p className="text-sm text-slate-400">No sales in this period.</p>
            ) : (
              <>
                <div className="flex h-44 items-end gap-px">
                  {sales.intervals.map(r => (
                    <div key={r.key} className="flex h-full min-w-px flex-1 items-end" title={`${label(r.key, interval)}: ${money.format(r.total)} (${r.orders} orders)`}>
                      <div className="w-full rounded-t bg-indigo-500 hover:bg-indigo-700" style={{ height: Math.max(r.total > 0 ? 2 : 0, (r.total / max) * 100) + '%' }} />
                    </div>
                  ))}
                </div>
                <div className="mt-2 flex justify-between text-xs text-slate-400">
                  <span>{label(sales.intervals[0].key, interval)}</span>
                  <span>{label(sales.intervals[sales.intervals.length - 1].key, interval)}</span>
                </div>
              </>
            )}
          </Card>
          <Card
            title="Details"
            actions={
              <button
                className="inline-flex items-center gap-1 text-sm text-indigo-600 hover:underline"
                onClick={() => download(`sales-${interval}-${from}-to-${to}.csv`, [['Period', 'Orders', 'Items', 'Total sales', 'Net sales'], ...sales.intervals.map(r => [label(r.key, interval), r.orders, r.items, r.total, r.net])])}
              >
                <Download size={14} /> Download CSV
              </button>
            }
          >
            <div className="max-h-96 overflow-auto">
              <table className="w-full text-left text-sm">
                <thead className="sticky top-0 bg-white text-xs text-slate-500">
                  <tr><th className="py-2 pr-3">Period</th><th className="py-2 pr-3 text-right">Orders</th><th className="py-2 pr-3 text-right">Items</th><th className="py-2 pr-3 text-right">Total sales</th><th className="py-2 text-right">Net sales</th></tr>
                </thead>
                <tbody>
                  {sales.intervals.map(r => (
                    <tr key={r.key} className="border-t border-slate-100">
                      <td className="py-2 pr-3">{label(r.key, interval)}</td>
                      <td className="py-2 pr-3 text-right">{num.format(r.orders)}</td>
                      <td className="py-2 pr-3 text-right">{num.format(r.items)}</td>
                      <td className="py-2 pr-3 text-right">{money.format(r.total)}</td>
                      <td className="py-2 text-right">{money.format(r.net)}</td>
                    </tr>
                  ))}
                  <tr className="border-t-2 border-slate-300 font-bold">
                    <td className="py-2 pr-3">Total</td>
                    <td className="py-2 pr-3 text-right">{num.format(sales.totals.orders)}</td>
                    <td className="py-2 pr-3 text-right">{num.format(sales.totals.items)}</td>
                    <td className="py-2 pr-3 text-right">{money.format(sales.totals.total)}</td>
                    <td className="py-2 text-right">{money.format(sales.totals.net)}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </Card>
        </>
      )}

      {(tab === 'products' || tab === 'categories') && !busy && rank && (
        <>
          {sourceBadge(rank)}
          <Card
            title={tab === 'products' ? 'Top products by items sold' : 'Top categories by items sold'}
            actions={
              <button
                className="inline-flex items-center gap-1 text-sm text-indigo-600 hover:underline"
                onClick={() => download(`${tab}-${from}-to-${to}.csv`, [['Rank', 'Name', 'SKU', 'Items sold', 'Net sales', 'Orders'], ...rank.rows.map((r, i) => [i + 1, r.name, r.sku ?? '', r.items, r.net, r.orders ?? ''])])}
              >
                <Download size={14} /> Download CSV
              </button>
            }
          >
            {rank.rows.length === 0 ? (
              <p className="text-sm text-slate-400">No sales in this period.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="text-xs text-slate-500">
                    <tr><th className="py-2 pr-3">#</th><th className="py-2 pr-3">{tab === 'products' ? 'Product' : 'Category'}</th><th className="py-2 pr-3">Items sold</th><th className="py-2 pr-3 text-right">Net sales</th><th className="py-2 text-right">Orders</th></tr>
                  </thead>
                  <tbody>
                    {rank.rows.map((r, i) => (
                      <tr key={r.id} className="border-t border-slate-100">
                        <td className="py-2 pr-3 text-slate-400">{i + 1}</td>
                        <td className="py-2 pr-3">
                          <div className="font-medium text-slate-800">{r.name}</div>
                          {r.sku && <div className="text-xs text-slate-400">SKU {r.sku}</div>}
                        </td>
                        <td className="py-2 pr-3">
                          <div className="flex items-center gap-2">
                            <div className="h-2 w-24 rounded bg-slate-100"><div className="h-2 rounded bg-indigo-500" style={{ width: (r.items / rankMax) * 100 + '%' }} /></div>
                            <span>{num.format(r.items)}</span>
                          </div>
                        </td>
                        <td className="py-2 pr-3 text-right">{money.format(r.net)}</td>
                        <td className="py-2 text-right">{r.orders === null ? '-' : num.format(r.orders)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </>
      )}

      {tab === 'traffic' && !busy && traffic && (
        <>
          <div className="mb-4 flex flex-wrap gap-2">
            {traffic.people && <Button variant="secondary" onClick={() => setShowAll(v => !v)}>{showAll ? 'Hide all traffic' : 'See all traffic'}</Button>}
            <Button variant="secondary" onClick={() => setShowThreats(v => !v)}>{showThreats ? 'Hide threats' : 'See threats'}</Button>
          </div>
          {traffic.people && (
            <>
              <div className="mb-1 text-xs font-semibold uppercase text-slate-500">Real visitors (people, not bots)</div>
              <p className="mb-3 text-xs text-slate-400">{traffic.people.admin_filtered === false ? 'WordPress admin pages and your own site are left out of the lists below. The totals may still include a few admin visits.' : 'WordPress admin pages and your own site are left out.'}</p>
              <div className="mb-4 grid gap-3 sm:grid-cols-2">
                <Kpi title="Visits" value={num.format(traffic.people.totals.visits)} />
                <Kpi title="Page views" value={num.format(traffic.people.totals.pageViews)} />
              </div>
              <Card title="Page views per day">
                <Bars color="bg-emerald-500" items={traffic.people.days.map(d => ({ key: d.date, value: d.pageViews, title: `${d.date}: ${d.pageViews} page views, ${d.visits ?? 0} visits` }))} />
              </Card>
              <div className="grid gap-4 md:grid-cols-3">
                <TopList title="Top pages" rows={traffic.people.pages} />
                <TopList title="Where visitors come from" rows={traffic.people.referrers} />
                <TopList title="Countries" rows={traffic.people.countries} />
              </div>
            </>
          )}
          {traffic.people_error && <Notice tone="error">Real-visitor numbers: {traffic.people_error}</Notice>}
          {!traffic.people_configured && <p className="mb-4 text-xs text-slate-500">Real-visitor numbers (people only, no bots) are not switched on yet. Ask your site manager to add the Web Analytics site tag.</p>}
          {traffic.zone && (showAll || !traffic.people) && (
            <>
              <div className="mb-2 mt-2 text-xs font-semibold uppercase text-slate-500">All traffic (includes bots and blocked requests)</div>
              <div className="mb-4 grid gap-3 sm:grid-cols-3">
                <Kpi title="Requests" value={num.format(traffic.zone.totals.requests)} />
                <Kpi title="Page views" value={num.format(traffic.zone.totals.pageViews)} />
                <Kpi title="Visitors (added up per day)" value={num.format(traffic.zone.totals.uniques)} />
              </div>
              <Card title="Requests per day">
                <Bars color="bg-indigo-500" items={traffic.zone.days.map(d => ({ key: d.date, value: d.requests ?? 0, title: `${d.date}: ${d.requests ?? 0} requests, ${d.pageViews} page views, ${d.threats ?? 0} threats` }))} />
              </Card>
              <TopList title="Countries (all traffic)" rows={traffic.zone.countries} />
            </>
          )}
          {showThreats && (
            <>
              <div className="mb-2 mt-2 text-xs font-semibold uppercase text-slate-500">Blocked threats</div>
              {threatsBusy && <Spinner label="Loading blocked traffic" />}
              {threatsErr && <Notice tone="error">Blocked traffic: {threatsErr}</Notice>}
              {!threatsBusy && threats && (
                <>
                  <div className="mb-4 grid gap-3 sm:grid-cols-2">
                    <Kpi title="Blocked requests" value={num.format(threats.total)} />
                  </div>
                  <Card title="Blocked requests per day">
                    <Bars color="bg-red-500" items={threats.days.map(d => ({ key: d.date, value: d.threats, title: `${d.date}: ${d.threats} blocked` }))} />
                  </Card>
                  <div className="grid gap-4 md:grid-cols-2">
                    <TopList title="Where blocked requests came from" rows={threats.countries} />
                    <TopList title="What blocked them" rows={threats.reasons} />
                  </div>
                  <p className="mb-4 text-xs text-slate-500">Cloudflare stopped these before they reached your store.</p>
                </>
              )}
            </>
          )}
          {traffic.zone_error && <Notice tone="error">All-traffic numbers: {traffic.zone_error}</Notice>}
        </>
      )}
    </div>
  )
}

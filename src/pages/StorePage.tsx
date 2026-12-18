// StorePage.tsx (client portal, src/pages)
// v0.5.2 | 12/17/2026 11:57 PM PST -- order number links are back on: they open the order in WordPress at the address WITHOUT www (the address James is signed in at), classic order screen (post.php), new tab. The earlier link used www, so WordPress did not see the sign-in.
// v0.5.1 | 12/17/2026 11:22 PM PST -- order numbers are plain text again while the WordPress order link is switched off (ORDER_LINKS_ON in labels.ts), because the link sent James to a login loop.
// v0.5.0 | 12/17/2026 9:28 PM PST -- Recent Orders: new Time column (Pacific Time, sortable, before Date); Date also shown in Pacific Time; the order number is a link that opens the order in WordPress in a new tab (needs worker v0.13.2).
// v0.4.0 | 12/17/2026 8:45 PM PST -- Recent Orders: sortable columns (Order and Date sort ALL orders in the store; Customer, Status, Total and Shipping app sort the orders on the page), page numbers with Previous and Next, 10 to 100 rows per page (needs worker v0.13.1); 'View Shop' link beside the tabs; tab renamed 'Recent Orders'.
// v0.5.0 | 12/16/2026 11:50 PM PST -- Cancel button next to Save changes in quick edit: closes the product panel (asks first if there are unsaved changes).
// v0.4.0 | 12/16/2026 11:15 PM PST -- 'Product description' box in quick edit (full visual editor, with a view-source switch) for simple products (needs worker v0.8.7). The description loads when you pick a product and is only sent to the store when you change it. Descriptions with videos, embeds or special layout are locked (edit those in WordPress).
// v0.3.0 | 12/16/2026 11:04 PM PST -- in the product panel (quick edit) the product name is a link to the public product page, opening in a new tab, so the owner can see it as a customer would (needs worker v0.8.6).
// v0.2.0 | 12/16/2026 11:05 PM PST -- faster, cleaner product search (needs worker v0.8.5): typing more of the same word refines the results you already have instantly (no wait) when the store's full answer was already loaded; repeated searches come from a 60 second cache; results are ranked (SKU, then names starting with the words, then names containing every word) and description-only matches are hidden; the old list is dimmed while a new search loads; the cache is cleared after a quick edit.
// v0.1.0 | 12/16/2026 9:15 PM PST -- Store tool (needs worker v0.8.1). Product search with a live dropdown (thumbnail, name, SKU, price, stock) while typing, quick edit of price and stock (simple products), and a Recent orders tab (last 25, filter by status).
import { useCallback, useEffect, useRef, useState } from 'react'
import { ExternalLink, Package, Search } from 'lucide-react'
import { useSession } from '../lib/session'
import PageHeader from '../components/PageHeader'
import RichEditor from '../components/RichEditor'
import { Pager, SortTh } from '../components/tableTools'
import { ORDER_LINKS_ON } from '../lib/labels'
import type { SortDir } from '../components/tableTools'

type OrderSortKey = 'number' | 'time' | 'date' | 'customer' | 'status' | 'total' | 'shipping'
import { Badge, Button, Card, Field, Notice, Spinner, inputClass } from '../components/ui'

interface Product {
  id: number
  name: string
  sku: string
  type: string
  status: string
  price: string
  regular_price: string
  sale_price: string
  stock_status: string
  stock_quantity: number | null
  manage_stock: boolean
  cats: string
  thumb: string
  url?: string
  edit_url: string
  can_edit: boolean
}
interface OrderRow {
  id: number
  number: string
  status: string
  total: string
  date: string
  customer: string
  sent_to_shipstation: boolean
}

function Highlight({ text, term }: { text: string; term: string }) {
  const words = term
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map(w => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
  if (words.length === 0) return <>{text}</>
  const parts = text.split(new RegExp('(' + words.join('|') + ')', 'gi'))
  return (
    <>
      {parts.map((p, i) =>
        i % 2 === 1 ? (
          <mark key={i} className="rounded bg-yellow-100 px-0.5">
            {p}
          </mark>
        ) : (
          <span key={i}>{p}</span>
        ),
      )}
    </>
  )
}

function StockBadge({ status }: { status: string }) {
  if (status === 'instock') return <Badge tone="green">In stock</Badge>
  if (status === 'outofstock') return <Badge tone="red">Out of stock</Badge>
  return <Badge tone="amber">On backorder</Badge>
}

function Thumb({ src }: { src: string }) {
  return src ? (
    <img src={src} alt="" className="h-12 w-12 shrink-0 rounded bg-slate-100 object-cover" />
  ) : (
    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded bg-slate-100 text-slate-300">
      <Package size={20} />
    </div>
  )
}

const STATUSES = ['', 'processing', 'completed', 'on-hold', 'refunded', 'cancelled', 'failed', 'pending']

interface CacheHit {
  products: Product[]
  total: number
  complete: boolean
  t: number
}

function localMatch(p: Product, term: string): number {
  const ql = term.toLowerCase().trim()
  const words = ql.split(/\s+/).filter(Boolean)
  const name = p.name.toLowerCase()
  const sku = (p.sku || '').toLowerCase().replace(/[^a-z0-9]/g, '')
  const cats = (p.cats || '').toLowerCase()
  const skuQ = ql.replace(/[^a-z0-9]/g, '')
  let score = 0
  let hit = 0
  let skuHit = false
  if (skuQ && sku) {
    if (sku === skuQ) { score += 1000; skuHit = true }
    else if (sku.indexOf(skuQ) === 0) { score += 600; skuHit = true }
    else if (skuQ.length >= 3 && sku.indexOf(skuQ) >= 0) { score += 300; skuHit = true }
  }
  if (name === ql) score += 500
  words.forEach(w => {
    const wc = w.replace(/[^a-z0-9]/g, '')
    if (name.indexOf(w) === 0) { score += 60; hit++ }
    else if ((' ' + name).indexOf(' ' + w) >= 0) { score += 50; hit++ }
    else if (name.indexOf(w) >= 0) { score += 20; hit++ }
    else if (cats.indexOf(w) >= 0) { score += 8; hit++ }
    else if (wc.length >= 2 && sku.indexOf(wc) >= 0) { score += 40; hit++ }
  })
  return skuHit || (words.length > 0 && hit === words.length) ? score : -1
}

export default function StorePage() {
  const { call, project } = useSession()
  const [tab, setTab] = useState<'products' | 'orders'>('products')
  const [term, setTerm] = useState('')
  const [results, setResults] = useState<Product[]>([])
  const [total, setTotal] = useState(0)
  const [searching, setSearching] = useState(false)
  const [complete, setComplete] = useState(true)
  const [open, setOpen] = useState(false)
  const [selected, setSelected] = useState<Product | null>(null)
  const [canEdit, setCanEdit] = useState(false)
  const [notice, setNotice] = useState<{ tone: 'ok' | 'error'; text: string } | null>(null)
  const seq = useRef(0)
  const cache = useRef(new Map<string, CacheHit>())
  const last = useRef<{ key: string; products: Product[]; complete: boolean } | null>(null)
  const box = useRef<HTMLDivElement | null>(null)

  const [reg, setReg] = useState('')
  const [sale, setSale] = useState('')
  const [stockStatus, setStockStatus] = useState('instock')
  const [qty, setQty] = useState('')
  const [saving, setSaving] = useState(false)
  const [desc, setDesc] = useState('')
  const [descState, setDescState] = useState<'idle' | 'loading' | 'ready' | 'locked' | 'error'>('idle')
  const [descReason, setDescReason] = useState('')
  const [descDirty, setDescDirty] = useState(false)
  const pickId = useRef(0)

  const [orders, setOrders] = useState<OrderRow[]>([])
  const [orderStatus, setOrderStatus] = useState('')
  const [ordersTotal, setOrdersTotal] = useState(0)
  const [ordersBusy, setOrdersBusy] = useState(false)
  const [orderPage, setOrderPage] = useState(1)
  const [orderPer, setOrderPer] = useState(25)
  const [orderPages, setOrderPages] = useState<number | null>(null)
  const [orderSort, setOrderSort] = useState<{ key: OrderSortKey; dir: SortDir }>({ key: 'date', dir: 'desc' })

  useEffect(() => {
    call<{ can_edit: boolean }>('GET', '/portal/store/status')
      .then(r => setCanEdit(r.can_edit))
      .catch(e => setNotice({ tone: 'error', text: e instanceof Error ? e.message : 'The store is not available' }))
  }, [call])

  useEffect(() => {
    const v = term.trim()
    if (v.length < 2) {
      setResults([])
      setTotal(0)
      setOpen(false)
      setSearching(false)
      return
    }
    const key = v.toLowerCase()
    const hit = cache.current.get(key)
    if (hit && Date.now() - hit.t < 60000) {
      ++seq.current
      last.current = { key, products: hit.products, complete: hit.complete }
      setResults(hit.products)
      setTotal(hit.total)
      setComplete(hit.complete)
      setOpen(true)
      setSearching(false)
      return
    }
    const prev = last.current
    if (prev && prev.complete && key.length > prev.key.length && key.indexOf(prev.key) === 0) {
      const scored = prev.products.map(p => ({ p, s: localMatch(p, v) })).filter(x => x.s >= 0).sort((a, b) => b.s - a.s)
      if (scored.length > 0) {
        ++seq.current
        const list = scored.map(x => x.p)
        last.current = { key, products: list, complete: true }
        setResults(list)
        setTotal(list.length)
        setComplete(true)
        setOpen(true)
        setSearching(false)
        return
      }
    }
    setSearching(true)
    const mine = ++seq.current
    const t = window.setTimeout(() => {
      call<{ products: Product[]; total: number; complete?: boolean }>('GET', '/portal/store/search?q=' + encodeURIComponent(v))
        .then(r => {
          if (mine !== seq.current) return
          const done = r.complete === true
          cache.current.set(key, { products: r.products, total: r.total, complete: done, t: Date.now() })
          last.current = { key, products: r.products, complete: done }
          setResults(r.products)
          setTotal(r.total)
          setComplete(done)
          setOpen(true)
        })
        .catch(e => {
          if (mine !== seq.current) return
          setNotice({ tone: 'error', text: e instanceof Error ? e.message : 'Search failed' })
        })
        .finally(() => {
          if (mine === seq.current) setSearching(false)
        })
    }, 250)
    return () => window.clearTimeout(t)
  }, [term, call])

  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (box.current && !box.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', onDown)
    return () => document.removeEventListener('mousedown', onDown)
  }, [])

  const pick = (p: Product) => {
    setSelected(p)
    setReg(p.regular_price || '')
    setSale(p.sale_price || '')
    setStockStatus(p.stock_status)
    setQty(p.stock_quantity === null ? '' : String(p.stock_quantity))
    setOpen(false)
    setNotice(null)
    setDesc('')
    setDescDirty(false)
    setDescReason('')
    const mine = ++pickId.current
    if (canEdit && p.can_edit) {
      setDescState('loading')
      call<{ editable: boolean; reason: string | null; description: string }>('GET', '/portal/store/product/' + p.id)
        .then(d => {
          if (mine !== pickId.current) return
          setDesc(d.description)
          setDescReason(d.reason || '')
          setDescState(d.editable ? 'ready' : 'locked')
        })
        .catch(() => {
          if (mine === pickId.current) setDescState('error')
        })
    } else {
      setDescState('idle')
    }
  }

  const cancelEdit = () => {
    if (!selected) return
    const changed = reg !== (selected.regular_price || '') || sale !== (selected.sale_price || '') || stockStatus !== selected.stock_status || qty !== (selected.stock_quantity === null ? '' : String(selected.stock_quantity)) || descDirty
    if (changed && !window.confirm('Discard your changes?')) return
    pickId.current++
    setSelected(null)
    setDesc('')
    setDescDirty(false)
    setDescState('idle')
    setNotice(null)
  }

  const save = async () => {
    if (!selected) return
    setSaving(true)
    setNotice(null)
    try {
      const body: Record<string, unknown> = { regular_price: reg, sale_price: sale, stock_status: stockStatus }
      if (selected.manage_stock && qty !== '') body.stock_quantity = Number(qty)
      if (descDirty && descState === 'ready') body.description = desc
      const r = await call<{ product: Product }>('PUT', '/portal/store/product/' + selected.id, body)
      pick(r.product)
      cache.current.clear()
      last.current = null
      setResults(list => list.map(x => (x.id === r.product.id ? r.product : x)))
      setNotice({ tone: 'ok', text: 'Saved. The change is live in the store.' })
    } catch (e) {
      setNotice({ tone: 'error', text: e instanceof Error ? e.message : 'Could not save' })
    } finally {
      setSaving(false)
    }
  }

  const loadOrders = useCallback(
    async (status: string, page: number, per: number, sortKey: string, sortDir: string) => {
      setOrdersBusy(true)
      try {
        const r = await call<{ orders: OrderRow[]; total: number; total_pages: number | null }>('GET', `/portal/store/orders?page=${page}&per_page=${per}&orderby=${sortKey === 'number' ? 'id' : 'date'}&order=${sortDir}` + (status ? '&status=' + status : ''))
        setOrders(r.orders)
        setOrdersTotal(r.total)
        setOrderPages(r.total_pages)
      } catch (e) {
        setNotice({ tone: 'error', text: e instanceof Error ? e.message : 'Could not load orders' })
      } finally {
        setOrdersBusy(false)
      }
    },
    [call],
  )

  const serverSort = orderSort.key === 'number' || orderSort.key === 'time' || orderSort.key === 'date'
  const fetchKey = serverSort ? orderSort.key : 'date'
  const fetchDir: SortDir = serverSort ? orderSort.dir : 'desc'
  useEffect(() => {
    if (tab === 'orders') void loadOrders(orderStatus, orderPage, orderPer, fetchKey, fetchDir)
  }, [tab, orderStatus, orderPage, orderPer, fetchKey, fetchDir, loadOrders])

  const sortOrders = (key: OrderSortKey, first: SortDir) => {
    setOrderSort(s => (s.key === key ? { key, dir: s.dir === 'asc' ? 'desc' : 'asc' } : { key, dir: first }))
    setOrderPage(1)
  }
  const orderRows = serverSort
    ? orders
    : orders.slice().sort((a, b) => {
        const d = orderSort.dir === 'asc' ? 1 : -1
        if (orderSort.key === 'customer') return d * (a.customer || '').localeCompare(b.customer || '')
        if (orderSort.key === 'status') return d * a.status.localeCompare(b.status)
        if (orderSort.key === 'total') return d * ((Number(a.total) || 0) - (Number(b.total) || 0))
        return d * (Number(a.sent_to_shipstation) - Number(b.sent_to_shipstation))
      })

  const tabClass = (on: boolean) => `rounded-lg px-4 py-2 text-sm font-medium ${on ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}`

  return (
    <div>
      <PageHeader title="Shop Manager" description="Find a product fast, update its price or stock, and check recent orders." />
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <button className={tabClass(tab === 'products')} onClick={() => setTab('products')}>Products</button>
        <button className={tabClass(tab === 'orders')} onClick={() => setTab('orders')}>Recent Orders</button>
        {project?.site_url && (
          <a href={project.site_url + '/shop/'} target="_blank" rel="noreferrer" className="ml-auto inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700">
            <ExternalLink size={14} /> View Shop
          </a>
        )}
      </div>
      {notice && <Notice tone={notice.tone}>{notice.text}</Notice>}

      {tab === 'products' && (
        <>
          <div ref={box} className="relative mb-5 max-w-2xl">
            <Search size={18} className="pointer-events-none absolute left-3 top-3 text-slate-400" />
            <input
              className={inputClass + ' py-3 pl-10 text-base'}
              placeholder="Type a model number, SKU, product name or category..."
              value={term}
              onChange={e => setTerm(e.target.value)}
              onFocus={() => results.length > 0 && setOpen(true)}
              autoComplete="off"
            />
            {searching && <div className="absolute right-3 top-3.5 h-4 w-4 animate-spin rounded-full border-2 border-slate-200 border-t-indigo-600" />}
            {open && (
              <div className={'absolute z-20 mt-1 max-h-[26rem] w-full overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-lg' + (searching ? ' opacity-60' : '')}>
                {results.length === 0 ? (
                  <div className="p-5 text-center text-sm text-slate-500">No products found for <b>{term}</b></div>
                ) : (
                  <>
                    {results.map(p => (
                      <button key={p.id} onClick={() => pick(p)} className="flex w-full items-center gap-3 border-b border-slate-100 px-3 py-2 text-left last:border-b-0 hover:bg-indigo-50/50">
                        <Thumb src={p.thumb} />
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-sm font-semibold text-slate-800"><Highlight text={p.name} term={term} /></div>
                          <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                            {p.sku && <span className="font-medium text-indigo-700">SKU: <Highlight text={p.sku} term={term} /></span>}
                            {p.price && <span>${p.price}</span>}
                            <StockBadge status={p.stock_status} />
                            {p.status !== 'publish' && <Badge tone="slate">{p.status}</Badge>}
                            {p.cats && <span className="truncate"><Highlight text={p.cats} term={term} /></span>}
                          </div>
                        </div>
                      </button>
                    ))}
                    {!complete && total > results.length && <div className="p-3 text-center text-xs text-slate-500">Showing {results.length} of about {total}. Type more to narrow it down.</div>}
                  </>
                )}
              </div>
            )}
          </div>
          <p className="mb-5 max-w-2xl text-xs text-slate-400">Tip: model numbers work with or without dashes. Several words narrow the results.</p>

          {selected && (
            <Card title="Product">
              <div className="mb-4 flex items-center gap-3">
                <Thumb src={selected.thumb} />
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-bold text-slate-900">
                    {selected.url ? (
                      <a href={selected.url} target="_blank" rel="noreferrer" title="See this product on the store, as a customer would" className="inline-flex items-center gap-1 hover:text-indigo-600 hover:underline">
                        {selected.name} <ExternalLink size={13} />
                      </a>
                    ) : (
                      selected.name
                    )}
                  </div>
                  <div className="text-xs text-slate-500">{selected.sku ? 'SKU ' + selected.sku : 'No SKU'}{selected.cats ? ' | ' + selected.cats : ''}</div>
                </div>
                <a href={selected.edit_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-sm text-indigo-600 hover:underline">
                  Edit in WordPress <ExternalLink size={14} />
                </a>
              </div>
              {!canEdit && <Notice tone="error">Quick edit is not switched on for this store yet. Ask your site manager to turn it on.</Notice>}
              {canEdit && !selected.can_edit && <p className="mb-3 text-sm text-slate-500">This product has options (variations), so edit it in WordPress.</p>}
              {canEdit && selected.can_edit && (
                <>
                  <div className="grid gap-x-4 sm:grid-cols-2">
                    <Field label="Regular price ($)">
                      <input className={inputClass} value={reg} onChange={e => setReg(e.target.value)} inputMode="decimal" />
                    </Field>
                    <Field label="Sale price ($)" hint="Leave empty for no sale">
                      <input className={inputClass} value={sale} onChange={e => setSale(e.target.value)} inputMode="decimal" />
                    </Field>
                    <Field label="Stock status">
                      <select className={inputClass} value={stockStatus} onChange={e => setStockStatus(e.target.value)}>
                        <option value="instock">In stock</option>
                        <option value="outofstock">Out of stock</option>
                        <option value="onbackorder">On backorder</option>
                      </select>
                    </Field>
                    <Field label="Stock number" hint={selected.manage_stock ? 'How many you have' : 'This product does not count stock'}>
                      <input className={inputClass} value={qty} onChange={e => setQty(e.target.value)} inputMode="numeric" disabled={!selected.manage_stock} />
                    </Field>
                  </div>
                  <div className="mb-4">
                    <div className="mb-1 text-xs font-semibold text-slate-600">Product description</div>
                    {descState === 'loading' && <Spinner label="Loading the description" />}
                    {descState === 'error' && <p className="text-sm text-red-600">The description could not be loaded. Edit it in WordPress for now.</p>}
                    {descState === 'locked' && <p className="rounded-lg bg-slate-50 p-3 text-sm text-slate-600">{descReason || 'This description can only be edited in WordPress.'}</p>}
                    {descState === 'ready' && (
                      <>
                        <RichEditor value={desc} onChange={h => { setDesc(h); setDescDirty(true) }} minHeight={220} />
                        <p className="mt-1 text-xs text-slate-400">This is the long description shown on the product page. It is only changed if you edit it here.</p>
                      </>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button busy={saving} onClick={() => void save()}>Save changes</Button>
                    <Button variant="secondary" disabled={saving} onClick={cancelEdit}>Cancel</Button>
                  </div>
                </>
              )}
            </Card>
          )}
        </>
      )}

      {tab === 'orders' && (
        <Card title={`Recent Orders${ordersTotal ? ' (' + ordersTotal.toLocaleString() + ' match)' : ''}`} actions={
          <select className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-sm" value={orderStatus} onChange={e => { setOrderStatus(e.target.value); setOrderPage(1) }}>
            {STATUSES.map(s => <option key={s} value={s}>{s === '' ? 'All statuses' : s}</option>)}
          </select>
        }>
          {ordersBusy && <Spinner label="Loading orders" />}
          {!ordersBusy && orders.length === 0 && <p className="text-sm text-slate-400">No orders found.</p>}
          {!ordersBusy && orders.length > 0 && (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="text-xs text-slate-500">
                  <tr>
                    <SortTh label="Order" active={orderSort.key === 'number'} dir={orderSort.dir} onClick={() => sortOrders('number', 'desc')} />
                    <SortTh label="Time (PT)" active={orderSort.key === 'time'} dir={orderSort.dir} onClick={() => sortOrders('time', 'desc')} />
                    <SortTh label="Date" active={orderSort.key === 'date'} dir={orderSort.dir} onClick={() => sortOrders('date', 'desc')} />
                    <SortTh label="Customer" active={orderSort.key === 'customer'} dir={orderSort.dir} onClick={() => sortOrders('customer', 'asc')} />
                    <SortTh label="Status" active={orderSort.key === 'status'} dir={orderSort.dir} onClick={() => sortOrders('status', 'asc')} />
                    <SortTh label="Total" active={orderSort.key === 'total'} dir={orderSort.dir} onClick={() => sortOrders('total', 'desc')} />
                    <SortTh label="Shipping App" last active={orderSort.key === 'shipping'} dir={orderSort.dir} onClick={() => sortOrders('shipping', 'desc')} />
                  </tr>
                </thead>
                <tbody>
                  {orderRows.map(o => (
                    <tr key={o.id} className="border-t border-slate-100">
                      <td className="py-2 pr-3 font-medium">
                        {ORDER_LINKS_ON && project?.site_url ? (
                          <a href={`${project.site_url.replace('://www.', '://')}/wp-admin/post.php?post=${o.id}&action=edit`} target="_blank" rel="noreferrer" className="text-indigo-600 hover:underline">#{o.number}</a>
                        ) : (
                          <>#{o.number}</>
                        )}
                      </td>
                      <td className="py-2 pr-3 whitespace-nowrap text-slate-500">{o.date ? new Date(o.date).toLocaleTimeString('en-US', { timeZone: 'America/Los_Angeles', hour: 'numeric', minute: '2-digit', timeZoneName: 'short' }) : '-'}</td>
                      <td className="py-2 pr-3 whitespace-nowrap text-slate-500">{o.date ? new Date(o.date).toLocaleDateString('en-US', { timeZone: 'America/Los_Angeles' }) : '-'}</td>
                      <td className="py-2 pr-3">{o.customer || '-'}</td>
                      <td className="py-2 pr-3"><Badge tone={o.status === 'completed' ? 'green' : o.status === 'processing' ? 'blue' : o.status === 'failed' || o.status === 'cancelled' ? 'red' : 'slate'}>{o.status}</Badge></td>
                      <td className="py-2 pr-3">${o.total}</td>
                      <td className="py-2 text-xs text-slate-500">{o.sent_to_shipstation ? 'Sent' : '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {!ordersBusy && orders.length > 0 && (
            <>
              {!serverSort && <p className="mt-2 text-xs text-slate-400">This column sorts the orders on this page. Order, Time and Date sort every order in the store.</p>}
              <Pager page={orderPage} totalPages={orderPages} total={ordersTotal || null} perPage={orderPer} count={orders.length} onPage={setOrderPage} onPerPage={n => { setOrderPer(n); setOrderPage(1) }} />
            </>
          )}
        </Card>
      )}
    </div>
  )
}

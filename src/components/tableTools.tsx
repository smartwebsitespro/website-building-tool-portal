// tableTools.tsx (client portal, src/components)
// v0.1.0 | 12/17/2026 8:45 PM PST -- two small helpers for tables: SortTh (a column heading you click to sort, with an arrow) and Pager (Previous, page numbers, Next, rows per page, 'Showing 26-50 of 230'). Used by Shop Manager orders and the Reports pages.
import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react'

export type SortDir = 'asc' | 'desc'

export function SortTh({ label, active, dir, onClick, right, last }: { label: string; active: boolean; dir: SortDir; onClick: () => void; right?: boolean; last?: boolean }) {
  return (
    <th className={'py-2 ' + (last ? '' : 'pr-3 ') + (right ? 'text-right' : '')} aria-sort={active ? (dir === 'asc' ? 'ascending' : 'descending') : 'none'}>
      <button type="button" onClick={onClick} className={'inline-flex items-center gap-1 font-semibold hover:text-indigo-700 ' + (active ? 'text-indigo-700' : '')}>
        {label}
        {active ? (dir === 'asc' ? <ArrowUp size={12} /> : <ArrowDown size={12} />) : <ArrowUpDown size={12} className="text-slate-300" />}
      </button>
    </th>
  )
}

function pageList(page: number, totalPages: number): (number | string)[] {
  const set: number[] = []
  for (const p of [1, page - 2, page - 1, page, page + 1, page + 2, totalPages]) {
    if (p >= 1 && p <= totalPages && set.indexOf(p) < 0) set.push(p)
  }
  set.sort((a, b) => a - b)
  const out: (number | string)[] = []
  set.forEach((p, i) => {
    if (i > 0 && p - set[i - 1] > 1) out.push('gap' + p)
    out.push(p)
  })
  return out
}

const btn = 'rounded-lg border px-3 py-1 text-sm font-medium disabled:opacity-40'

export function Pager({ page, totalPages, total, perPage, count, onPage, onPerPage }: { page: number; totalPages: number | null; total: number | null; perPage: number; count: number; onPage: (p: number) => void; onPerPage: (n: number) => void }) {
  const hasNext = totalPages !== null ? page < totalPages : count >= perPage
  const first = count === 0 ? 0 : (page - 1) * perPage + 1
  const last = (page - 1) * perPage + count
  const numberFormat = new Intl.NumberFormat('en-US')
  return (
    <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-sm text-slate-600">
      <div>{total !== null ? `Showing ${numberFormat.format(first)}-${numberFormat.format(last)} of ${numberFormat.format(total)}` : `Showing ${numberFormat.format(first)}-${numberFormat.format(last)}`}</div>
      <div className="flex flex-wrap items-center gap-1">
        <button type="button" className={btn + ' border-slate-300 bg-white hover:bg-indigo-50'} disabled={page <= 1} onClick={() => onPage(page - 1)}>Previous</button>
        {totalPages !== null
          ? pageList(page, totalPages).map(p =>
              typeof p === 'string' ? (
                <span key={p} className="px-1 text-slate-400">...</span>
              ) : (
                <button key={p} type="button" onClick={() => onPage(p)} className={btn + ' ' + (p === page ? 'border-indigo-600 bg-indigo-600 text-white' : 'border-slate-300 bg-white hover:bg-indigo-50')}>
                  {numberFormat.format(p)}
                </button>
              ),
            )
          : <span className="px-2">Page {page}</span>}
        <button type="button" className={btn + ' border-slate-300 bg-white hover:bg-indigo-50'} disabled={!hasNext} onClick={() => onPage(page + 1)}>Next</button>
      </div>
      <label className="flex items-center gap-2">
        Rows per page
        <select className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-sm" value={perPage} onChange={e => onPerPage(Number(e.target.value))}>
          {[10, 25, 50, 100].map(n => <option key={n} value={n}>{n}</option>)}
        </select>
      </label>
    </div>
  )
}
